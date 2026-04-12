"use strict";

function createDefaultState() {
  return {
    producerName: "",
    nameChangeCount: 0,
    currentStage: 1,
    money: 0,
    fame: 0,
    skill: 0,
    vibe: 0,
    fever: false,
    ownedItems: [],
    ownedUpgrades: [],
    ownedStudio: [],
    unlockedSystems: [],
    tracks: [],
    nextTrackId: 1,
    albums: [],
    nextAlbumId: 1,
    nextEnhanceLucky: false,
    slumpUntil: 0,
    ownedRelics: [],
    fameMultiplier: 1,
    ownedPets: [],          // [{ id, stage, level }]
    activePetId: null,
    feed: 0,
    feedPacksBought: 0,
    evolutionStones: 0,
    collabCooldowns: {},
    soundMuted: false,
    endingAchieved: false,
    tutorialStep: 0,     // 0=not started, 1-8=in progress, 9=done
    firstReleaseDone: false,
    notifiedUnlocks: [],  // ["album", "relic", "pet", "collab"]
    // Computed bonuses (recalculated via recalcBonuses)
    clickMoney: CONFIG.BASE_CLICK_MONEY,
    vibePerClick: CONFIG.VIBE_PER_CLICK,
    feverDuration: CONFIG.FEVER_DURATION,
    idleMoneyPerMin: CONFIG.BASE_IDLE_MONEY,
    trackQualityBonus: 0,
    skillPerTrack: 0,
    enhanceSuccessRate: CONFIG.ENHANCE_SUCCESS_RATE,
    allMultiplier: 1,
    trackCost: CONFIG.BASE_TRACK_COST,
    baseQuality: 0,
    enhanceCost: CONFIG.ENHANCE_SKILL_COST,
    releaseBonus: 0,
    trackSlots: 3,
    idleSkillPerMin: 0,
    // Timestamps
    lastSaveTime: Date.now(),
  };
}

let gs = createDefaultState();

function recalcBonuses() {
  let clickBonus = 0;
  let idleBonus = 0;
  let idleSkillBonus = 0;
  let clickMult = 1;
  let idleMult = 1;
  let allMult = 1;
  let vibeBonus = 0;
  let feverBonus = 0;
  let trackBonus = 0;
  let skillPerTrack = 0;
  let enhanceBonus = 0;

  // Walk owned shop items
  gs.ownedItems.forEach(function(itemId) {
    var item = SHOP_ITEMS.find(function(i) { return i.id === itemId; });
    if (!item) return;
    var e = item.effect;
    if (e.clickMult)     clickMult    *= e.clickMult;
    if (e.idleMult)      idleMult     *= e.idleMult;
    if (e.allMult)       allMult      *= e.allMult;
    if (e.trackBonus)    trackBonus   += e.trackBonus;
    if (e.skillPerTrack) skillPerTrack += e.skillPerTrack;
    if (e.enhanceBonus)  enhanceBonus += e.enhanceBonus;
  });

  // Walk owned upgrades
  gs.ownedUpgrades.forEach(function(upgId) {
    var upg = UPGRADES.find(function(u) { return u.id === upgId; });
    if (!upg) return;
    var e = upg.effect;
    if (e.clickBonus)    clickBonus     += e.clickBonus;
    if (e.idleBonus)     idleBonus      += e.idleBonus;
    if (e.idleSkill)     idleSkillBonus += e.idleSkill;
    if (e.vibeBonus)     vibeBonus      += e.vibeBonus;
    if (e.feverBonus)    feverBonus     += e.feverBonus;
  });

  // Walk owned studio upgrades
  var trackCostMult = 1;
  var trackSlotsBonus = 0;
  var baseQuality = 0;
  var enhanceCostReduce = 0;
  var releaseBonus = 0;
  gs.ownedStudio.forEach(function(itemId) {
    var item = STUDIO_UPGRADES.find(function(i) { return i.id === itemId; });
    if (!item) return;
    var e = item.effect;
    if (e.trackCostMult)      trackCostMult      *= e.trackCostMult;
    if (e.trackSlots)         trackSlotsBonus    += e.trackSlots;
    if (e.baseQuality)        baseQuality        += e.baseQuality;
    if (e.enhanceCostReduce)  enhanceCostReduce  += e.enhanceCostReduce;
    if (e.releaseBonus)       releaseBonus       += e.releaseBonus;
    if (e.allMult)            allMult            *= e.allMult;
  });

  // Walk owned relics — de-duped so duplicates don't stack.
  var fameMult = 1;
  var seenRelics = {};
  (gs.ownedRelics || []).forEach(function(owned) {
    if (seenRelics[owned.id]) return;
    seenRelics[owned.id] = true;
    var relic = RELICS.find(function(r) { return r.id === owned.id; });
    if (!relic) return;
    var e = relic.effect;
    if (e.clickMult)     clickMult    *= e.clickMult;
    if (e.idleMult)      idleMult     *= e.idleMult;
    if (e.allMult)       allMult      *= e.allMult;
    if (e.trackBonus)    trackBonus   += e.trackBonus;
    if (e.skillPerTrack) skillPerTrack += e.skillPerTrack;
    if (e.enhanceBonus)  enhanceBonus += e.enhanceBonus;
    if (e.releaseBonus)  releaseBonus += e.releaseBonus;
    if (e.vibeBonus)     vibeBonus    += e.vibeBonus;
    if (e.fameMult)      fameMult     *= e.fameMult;
  });

  // Apply active pet effect (only one pet active at a time).
  if (gs.activePetId) {
    var ownedPet = (gs.ownedPets || []).find(function(p) { return p.id === gs.activePetId; });
    var petDef = PETS.find(function(p) { return p.id === gs.activePetId; });
    if (ownedPet && petDef && petDef.stages[ownedPet.stage]) {
      var stageDef = petDef.stages[ownedPet.stage];
      var levelBonus = 1 + (ownedPet.level - 1) * 0.1; // 1.0 ~ 1.9
      if (stageDef.baseClickMult)    clickMult *= stageDef.baseClickMult * levelBonus;
      if (stageDef.baseIdleMult)     idleMult  *= stageDef.baseIdleMult  * levelBonus;
      if (stageDef.baseFameMult)     fameMult  *= stageDef.baseFameMult  * levelBonus;
      if (stageDef.baseAllMult)      allMult   *= stageDef.baseAllMult;  // Mu has no level
      if (stageDef.baseTrackBonus)   trackBonus   += Math.floor(stageDef.baseTrackBonus * levelBonus);
      if (stageDef.baseReleaseBonus) releaseBonus += stageDef.baseReleaseBonus * levelBonus;
    }
  }

  gs.clickMoney        = (CONFIG.BASE_CLICK_MONEY + clickBonus) * clickMult * allMult;
  gs.vibePerClick      = CONFIG.VIBE_PER_CLICK + vibeBonus;
  gs.feverDuration     = CONFIG.FEVER_DURATION + feverBonus;
  gs.idleMoneyPerMin   = (CONFIG.BASE_IDLE_MONEY + idleBonus) * idleMult * allMult;
  gs.trackQualityBonus = trackBonus;
  gs.skillPerTrack     = skillPerTrack;
  gs.enhanceSuccessRate = CONFIG.ENHANCE_SUCCESS_RATE + enhanceBonus;
  gs.allMultiplier     = allMult;
  // Track cost scales with total tracks ever made.
  // Base × 1.04^n — gentle early, steep late. Studio discount applies after.
  var tracksMade = (gs.nextTrackId || 1) - 1;
  gs.trackCost         = Math.floor(CONFIG.BASE_TRACK_COST * Math.pow(CONFIG.TRACK_COST_GROWTH, tracksMade) * trackCostMult);
  gs.baseQuality       = baseQuality;
  gs.enhanceCost       = Math.max(1, CONFIG.ENHANCE_SKILL_COST - enhanceCostReduce);
  gs.releaseBonus      = releaseBonus;
  gs.trackSlots        = 5 + trackSlotsBonus;
  gs.fameMultiplier    = fameMult;
  gs.idleSkillPerMin   = idleSkillBonus;
}

function saveGame() {
  try {
    gs.lastSaveTime = Date.now();
    localStorage.setItem(CONFIG.SAVE_KEY, JSON.stringify(gs));
  } catch (e) {
    console.warn("Save failed:", e);
  }
}

function loadGame() {
  try {
    var raw = localStorage.getItem(CONFIG.SAVE_KEY);
    if (!raw) return false;
    var saved = JSON.parse(raw);
    var defaults = createDefaultState();
    // Merge: use saved values, fall back to defaults for any missing keys
    Object.keys(defaults).forEach(function(key) {
      if (saved[key] !== undefined) {
        gs[key] = saved[key];
      }
    });
    // Migrate existing tracks to have `type` and `albumReleased` fields
    if (gs.tracks && gs.tracks.length > 0) {
      gs.tracks.forEach(function(t) {
        if (!t.type) {
          t.type = GENRE_TO_TYPE[t.genre] || "electronic";
        }
        if (t.albumReleased === undefined) {
          t.albumReleased = false;
        }
      });
    }
    recalcBonuses();
    return true;
  } catch (e) {
    console.warn("Load failed:", e);
    return false;
  }
}

function resetGame() {
  try {
    localStorage.removeItem(CONFIG.SAVE_KEY);
  } catch (e) {
    console.warn("Reset localStorage failed:", e);
  }
  gs = createDefaultState();
}

function calcOfflineEarnings() {
  var now = Date.now();
  var minutesAway = (now - gs.lastSaveTime) / 60000;
  // Cap offline earnings at 24 hours
  minutesAway = Math.min(minutesAway, 1440);
  return gs.idleMoneyPerMin * minutesAway;
}
