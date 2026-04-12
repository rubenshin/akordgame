"use strict";

var panelOpen = false;
var currentTab = "tracks";
var feverTimer = null;

// ── Name validation ─────────────────────────────────────────────────────────
function isValidName(name) {
  if (name.length < CONFIG.NAME_MIN_LENGTH || name.length > CONFIG.NAME_MAX_LENGTH) return false;
  return /^[가-힣a-zA-Z0-9]+$/.test(name);
}

// ── Init ────────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", function() {
  var wasLoaded = loadGame();

  if (wasLoaded) {
    var offline = calcOfflineEarnings();
    if (offline >= 1) {
      gs.money += offline;
      // Brief notification (use alert-style banner if desired; for now console log)
      console.info("오프라인 수익: " + formatMoney(offline));
    }
  }

  // Reset transient states that don't survive page reload
  gs.fever = false;
  gs.vibe = Math.min(gs.vibe, CONFIG.VIBE_MAX - 1);  // prevent instant re-fever
  gs.slumpUntil = 0;

  recalcBonuses();
  renderAll();
  renderStage();
  renderCurrentTab();

  // Restore saved sound mute state
  SOUND.setMuted(!!gs.soundMuted);

  // Show trophy if ending already achieved
  if (gs.endingAchieved) {
    document.getElementById("trophyBadge").classList.remove("hidden");
  }

  // Ending modal
  document.getElementById("endingOkBtn").addEventListener("click", closeEndingModal);

  // System unlock modal
  document.getElementById("unlockOkBtn").addEventListener("click", closeUnlockModal);

  // Resume tutorial if in progress
  if (gs.tutorialStep > 0 && gs.tutorialStep < 9) {
    showTutorialStep(gs.tutorialStep);
  }

  // Tutorial bubble click — dismiss (step advances by action, not by tap)
  document.getElementById("tutorialBubble").addEventListener("click", function(e) {
    e.stopPropagation();
  });

  // Show name screen for new players
  var nameScreen = document.getElementById("nameScreen");
  if (!gs.producerName) {
    nameScreen.classList.remove("hidden");
    initNameScreen();
  } else {
    nameScreen.classList.add("hidden");
  }

  // ── Event bindings ──
  document.getElementById("sceneContainer").addEventListener("click", onCharacterClick);
  document.getElementById("panelHandle").addEventListener("click", togglePanel);

  // Nav tabs
  var navTabs = document.querySelectorAll(".nav-tab");
  navTabs.forEach(function(tab) {
    tab.addEventListener("click", function() {
      switchTab(tab.dataset.tab, tab);
    });
  });

  // Delegated panel clicks
  document.getElementById("panelContent").addEventListener("click", onPanelClick);

  // Settings & name change
  document.getElementById("settingsBtn").addEventListener("click", openSettings);
  document.getElementById("settingsCloseBtn").addEventListener("click", closeSettings);
  document.getElementById("nameChangeBtn").addEventListener("click", openNameChange);
  document.getElementById("soundToggleBtn").addEventListener("click", toggleSound);
  document.getElementById("nameChangeCancelBtn").addEventListener("click", closeNameChange);
  document.getElementById("nameChangeConfirmBtn").addEventListener("click", confirmNameChange);
  document.getElementById("newNameInput").addEventListener("input", onNewNameInput);
  document.getElementById("newNameInput").addEventListener("keydown", function(e) {
    if (e.key === "Enter" && !document.getElementById("nameChangeConfirmBtn").disabled) {
      confirmNameChange();
    }
  });

  // Album modal
  document.getElementById("albumCancelBtn").addEventListener("click", closeAlbumModal);
  document.getElementById("albumConfirmBtn").addEventListener("click", confirmAlbumCreation);
  document.getElementById("albumTrackList").addEventListener("click", function(e) {
    var row = e.target.closest("[data-album-track]");
    if (row) {
      toggleAlbumTrackSelection(parseInt(row.dataset.albumTrack, 10));
    }
  });

  // Random event modal
  document.getElementById("eventDeclineBtn").addEventListener("click", function() {
    resolveChoiceEvent(false);
  });
  document.getElementById("eventAcceptBtn").addEventListener("click", function() {
    resolveChoiceEvent(true);
  });

  // Relic drop modal
  document.getElementById("relicDropOkBtn").addEventListener("click", closeRelicDropModal);

  // Collab type selection modal
  document.getElementById("collabTypeCancelBtn").addEventListener("click", closeCollabTypeModal);
  document.querySelectorAll("[data-collab-type]").forEach(function(btn) {
    btn.addEventListener("click", function() {
      pickCollabType(btn.dataset.collabType);
    });
  });

  // ── Intervals ──
  setInterval(idleTick, CONFIG.IDLE_INTERVAL);
  setInterval(saveGame, CONFIG.AUTO_SAVE_INTERVAL);
  setInterval(tickRandomEvent, CONFIG.EVENT_CHECK_INTERVAL);
  setInterval(tickFeedAuto, CONFIG.FEED_AUTO_INTERVAL);
  setInterval(tickCollabCooldowns, 1000);
});

// ── Character click ─────────────────────────────────────────────────────────
function onCharacterClick() {
  var earn = gs.fever
    ? gs.clickMoney * CONFIG.FEVER_MULTIPLIER
    : gs.clickMoney;

  // Slump debuff halves click earnings
  if (gs.slumpUntil && Date.now() < gs.slumpUntil) {
    earn *= 0.5;
  }

  gs.money += earn;

  if (!gs.fever) {
    gs.vibe += gs.vibePerClick;
    if (gs.vibe >= CONFIG.VIBE_MAX) {
      gs.vibe = CONFIG.VIBE_MAX;
      startFever();
    }
  }

  showClickPopup(earn, gs.fever);
  triggerCharacterClick();
  if (gs.fever) SOUND.clickFever(); else SOUND.click();
  renderMoney();
  renderVibe();

  // Tutorial: after 3 clicks
  if (gs.tutorialStep === 1 && gs.money >= 300) advanceTutorial();
}

// Brief character bounce on click
var characterClickTimer = null;
function triggerCharacterClick() {
  var group = document.querySelector(".character-group");
  if (!group) return;
  group.classList.remove("character-click");
  // Force reflow so the animation restarts on rapid clicks
  // eslint-disable-next-line no-unused-expressions
  group.offsetWidth;
  group.classList.add("character-click");
  if (characterClickTimer) clearTimeout(characterClickTimer);
  characterClickTimer = setTimeout(function() {
    group.classList.remove("character-click");
  }, 230);
}

// ── Fever ────────────────────────────────────────────────────────────────────
function startFever() {
  gs.fever = true;
  SOUND.feverStart();

  var vibeFill = document.getElementById("vibeFill");
  var feverBadge = document.getElementById("feverBadge");
  var game = document.getElementById("game");

  vibeFill.classList.add("fever");
  feverBadge.classList.add("active");
  game.classList.add("fever-mode");

  // Show fever countdown: bar drains from 100% to 0% over the duration.
  // Use double-rAF to guarantee browser has painted 100% before draining.
  vibeFill.style.transition = "none";
  vibeFill.style.width = "100%";
  requestAnimationFrame(function() {
    requestAnimationFrame(function() {
      vibeFill.style.transition = "width " + (gs.feverDuration / 1000) + "s linear";
      vibeFill.style.width = "0%";
    });
  });

  if (feverTimer) clearTimeout(feverTimer);
  feverTimer = setTimeout(function() {
    gs.fever = false;
    gs.vibe = 0;
    vibeFill.classList.remove("fever");
    feverBadge.classList.remove("active");
    game.classList.remove("fever-mode");
    vibeFill.style.transition = "";
    vibeFill.style.width = "0%";
    feverTimer = null;
    renderVibe();
  }, gs.feverDuration);
}

// ── Idle tick ────────────────────────────────────────────────────────────────
function idleTick() {
  gs.money += gs.idleMoneyPerMin / 60;
  // Auto SP from "자동 연습" upgrades
  if (gs.idleSkillPerMin) {
    gs.skill += gs.idleSkillPerMin / 60;
  }
  renderMoney();
  renderStats();
}

// ── Panel toggle ─────────────────────────────────────────────────────────────
function togglePanel() {
  panelOpen = !panelOpen;
  var panel = document.querySelector(".bottom-panel");
  var charArea = document.getElementById("charArea");
  if (panelOpen) {
    panel.classList.add("panel-open");
    charArea.classList.add("shrunk");
    if (gs.tutorialStep === 2) advanceTutorial();
  } else {
    panel.classList.remove("panel-open");
    charArea.classList.remove("shrunk");
  }
}

// ── Tab switching ─────────────────────────────────────────────────────────────
function switchTab(tabName, tabEl) {
  currentTab = tabName;

  // Update nav active state
  var navTabs = document.querySelectorAll(".nav-tab");
  navTabs.forEach(function(t) { t.classList.remove("active"); });
  if (tabEl) tabEl.classList.add("active");

  // Hide all tab content
  var tabIds = ["tab-studio", "tab-tracks", "tab-shop", "tab-upgrade"];
  tabIds.forEach(function(id) {
    document.getElementById(id).style.display = "none";
  });

  // Show selected tab
  var activeEl = document.getElementById("tab-" + tabName);
  if (activeEl) activeEl.style.display = "";

  renderCurrentTab();

  // Open panel if closed
  if (!panelOpen) {
    panelOpen = true;
    document.querySelector(".bottom-panel").classList.add("panel-open");
    document.getElementById("charArea").classList.add("shrunk");
  }
}

function renderCurrentTab() {
  switch (currentTab) {
    case "studio":  renderStudioTab();  break;
    case "tracks":  renderTracksTab();  break;
    case "shop":    renderShopTab();    break;
    case "upgrade": renderUpgradeTab(); break;
  }
}

// ── Delegated panel click handler ────────────────────────────────────────────
function onPanelClick(e) {
  // Relic cell (tap to view)
  var relicCell = e.target.closest("[data-relic-id]");
  if (relicCell) {
    var relic = RELICS.find(function(r) { return r.id === relicCell.dataset.relicId; });
    if (relic) openRelicDropModal(relic, "view");
    return;
  }

  // Pet buttons
  var petBuy = e.target.closest("[data-pet-buy]");
  if (petBuy) { buyPet(petBuy.dataset.petBuy); return; }

  var petEnh = e.target.closest("[data-pet-enhance]");
  if (petEnh) { enhancePet(petEnh.dataset.petEnhance); return; }

  var petEvo = e.target.closest("[data-pet-evolve]");
  if (petEvo) { evolvePet(petEvo.dataset.petEvolve); return; }

  var petSwap = e.target.closest("[data-pet-swap]");
  if (petSwap) { swapActivePet(petSwap.dataset.petSwap); return; }

  if (e.target.closest("#buyFeedPackBtn")) { buyFeedPack(); return; }

  // Collab card click
  var collabCard = e.target.closest("[data-collab-id]");
  if (collabCard) {
    var artistId = collabCard.dataset.collabId;
    var artist = COLLAB_ARTISTS.find(function(a) { return a.id === artistId; });
    if (!artist) return;
    if (artist.type === null) {
      // Icon tier — open type picker
      openCollabTypeModal(artistId);
    } else {
      doCollab(artistId);
    }
    return;
  }

  // Tracks/Albums sub-toggle
  var subBtn = e.target.closest("[data-tracks-sub]");
  if (subBtn) {
    if (subBtn.classList.contains("locked")) return;
    tracksSubView = subBtn.dataset.tracksSub;
    renderCurrentTab();
    return;
  }

  // New album button
  if (e.target.closest("#newAlbumBtn")) {
    openAlbumModal();
    return;
  }

  // Make track button
  if (e.target.closest("#makeTrackBtn")) {
    makeTrack();
    return;
  }

  // Track item actions
  var trackItem = e.target.closest("[data-track]");
  if (trackItem) {
    var trackId = parseInt(trackItem.dataset.track, 10);
    onTrackClick(trackId, e);
    return;
  }

  // Shop item purchase
  var shopItem = e.target.closest("[data-shop]");
  if (shopItem) {
    buyShopItem(shopItem.dataset.shop);
    return;
  }

  // Upgrade purchase
  var upgradeItem = e.target.closest("[data-upgrade]");
  if (upgradeItem) {
    buyUpgrade(upgradeItem.dataset.upgrade);
    return;
  }

  // Studio upgrade purchase
  var studioItem = e.target.closest("[data-studio]");
  if (studioItem) {
    buyStudioUpgrade(studioItem.dataset.studio);
    return;
  }

  // System unlock
  var unlockItem = e.target.closest("[data-unlock]");
  if (unlockItem) {
    unlockSystem(unlockItem.dataset.unlock);
    return;
  }
}

// ── Shop ──────────────────────────────────────────────────────────────────────
function buyShopItem(itemId) {
  if (gs.ownedItems.indexOf(itemId) !== -1) return; // already owned

  var item = SHOP_ITEMS.find(function(i) { return i.id === itemId; });
  if (!item) return;
  if (gs.money < item.price) return;

  gs.money -= item.price;
  gs.ownedItems.push(itemId);

  SOUND.purchase();
  recalcBonuses();
  renderAll();
  renderCurrentTab();
  saveGame();

  if (gs.tutorialStep === 6) advanceTutorial();
}

// ── Upgrades ──────────────────────────────────────────────────────────────────
function buyUpgrade(upgId) {
  if (gs.ownedUpgrades.indexOf(upgId) !== -1) return; // already owned

  var upg = UPGRADES.find(function(u) { return u.id === upgId; });
  if (!upg) return;
  if (gs.money < upg.price) return;

  gs.money -= upg.price;
  gs.ownedUpgrades.push(upgId);

  SOUND.purchase();
  recalcBonuses();
  renderAll();
  renderCurrentTab();
  saveGame();

  if (gs.tutorialStep === 7) advanceTutorial();
}

// ── Track creation ────────────────────────────────────────────────────────────
function makeTrack() {
  // Check track slot limit
  var activeTracks = gs.tracks.filter(function(t) { return !t.released && !t.albumReleased; });
  if (activeTracks.length >= gs.trackSlots) {
    showToast("트랙 슬롯이 가득 찼습니다! (" + gs.trackSlots + "/" + gs.trackSlots + ") 발매하거나 앨범에 넣으세요", true);
    return;
  }

  if (gs.money < gs.trackCost) {
    showToast("자금이 부족합니다! (" + formatMoney(gs.trackCost) + " 필요)");
    return;
  }

  // Pick a random type, then a random song from that type's pool
  var typeIds = Object.keys(SONG_POOL);
  var typeId  = typeIds[Math.floor(Math.random() * typeIds.length)];
  var pool    = SONG_POOL[typeId];
  var name    = pool[Math.floor(Math.random() * pool.length)];

  var quality = Math.floor(gs.skill * 0.5) + Math.floor(Math.random() * 10) + gs.baseQuality;

  var track = {
    id: gs.nextTrackId++,
    name: name,
    type: typeId,   // hidden from player until album release
    quality: quality,
    released: false,
    albumReleased: false,
  };

  // Deduct track cost
  gs.money -= gs.trackCost;

  // Making a track gives +2 skill (+ bonus from equipment)
  gs.skill += 2 + gs.skillPerTrack;

  gs.tracks.push(track);
  recalcBonuses();     // update trackCost for next purchase
  SOUND.trackCreate();
  renderAll();
  renderCurrentTab();

  if (gs.tutorialStep === 3) advanceTutorial();
}

// ── Track click dispatcher ────────────────────────────────────────────────────
function onTrackClick(trackId, e) {
  var track = gs.tracks.find(function(t) { return t.id === trackId; });
  if (!track || track.released) return;

  var target = e.target;

  if (target.classList.contains("enhance-btn") || (target.textContent && target.textContent.indexOf("강화") !== -1)) {
    enhanceTrack(track);
    return;
  }

  if (target.classList.contains("release-btn") || (target.textContent && target.textContent.indexOf("발매") !== -1)) {
    releaseTrack(track);
    return;
  }
}

// ── Enhance track ─────────────────────────────────────────────────────────────
function enhanceTrack(track) {
  if (gs.skill < gs.enhanceCost) {
    showToast("SP가 부족합니다! (" + gs.enhanceCost + "SP 필요)");
    return;
  }

  gs.skill -= gs.enhanceCost;

  // Lucky enhance flag guarantees next success
  var guaranteed = gs.nextEnhanceLucky === true;
  if (guaranteed) {
    gs.nextEnhanceLucky = false;
  }

  if (guaranteed || Math.random() < gs.enhanceSuccessRate) {
    track.quality += 15;
    showToast(guaranteed ? "🎯 완벽한 강화 성공! 퀄리티 +15" : "강화 성공! 퀄리티 +" + 15);
  } else {
    showToast("강화 실패... SP만 소모됐습니다");
  }

  renderStats();
  renderCurrentTab();

  if (gs.tutorialStep === 4) advanceTutorial();
}

// ── Release track ─────────────────────────────────────────────────────────────
function releaseTrack(track) {
  track.released = true;

  var effectiveQ = track.quality + gs.trackQualityBonus;
  var thresholds = CONFIG.RELEASE_QUALITY_THRESHOLDS;

  // Find highest matching tier
  var tier = thresholds[0];
  for (var i = 0; i < thresholds.length; i++) {
    if (effectiveQ >= thresholds[i].minSkill) {
      tier = thresholds[i];
    }
  }

  if (Math.random() < Math.min(1, tier.successRate + gs.releaseBonus)) {
    // Success
    var moneyGain = 50000 * tier.moneyMult * gs.allMultiplier;
    var fameGain  = tier.fameGain * (gs.fameMultiplier || 1);
    gs.money += moneyGain;
    gs.fame  += fameGain;
    var skillGain = { "F": 1, "D": 2, "C": 3, "B": 5, "A": 8, "S": 15 }[tier.label] || 1;
    gs.skill += skillGain;

    // First release bonus — starter capital
    if (!gs.firstReleaseDone) {
      gs.firstReleaseDone = true;
      var firstBonus = 30000;
      var firstFame = 5;
      gs.money += firstBonus;
      gs.fame += firstFame;
      SOUND.legendary();
      showToast("🎉 첫 발매 보너스! +" + formatMoney(moneyGain + firstBonus) + ", FAME +" + Math.floor(fameGain + firstFame) + ", SP +" + skillGain + " 🎁");
    } else {
      SOUND.releaseSuccess();
      showToast("🎉 " + track.name + " 발매 성공! +" + formatMoney(moneyGain) + ", FAME +" + Math.floor(fameGain) + ", SP +" + skillGain + " [" + tier.label + "]");
    }
  } else {
    // Fail
    gs.fame = Math.max(0, gs.fame - tier.fameLoss);
    SOUND.releaseFail();
    showToast("😞 리스너 반응 나쁨... FAME -" + tier.fameLoss, true);
  }

  renderAll();
  renderCurrentTab();
  checkStageAdvance();
  saveGame();

  if (gs.tutorialStep === 5) advanceTutorial();
}

// ── Stage advancement ───────────────────────────────────────────────────────
// Call this whenever gs.fame increases. Walks STAGES and promotes the
// player one step at a time with a staggered delay so successive
// advances can each play their own animation.
function checkStageAdvance() {
  // Highest stage the player qualifies for right now
  var target = gs.currentStage;
  for (var i = 0; i < STAGES.length; i++) {
    if (gs.fame >= STAGES[i].fameReq) {
      target = STAGES[i].id;
    }
  }

  // Check system unlock notifications alongside stage advance
  checkUnlockNotifications();

  if (target <= gs.currentStage) return;

  // Stagger promotions so each transition has time to animate
  var delay = 0;
  var stepDelay = 3200; // slightly longer than full animation cycle
  for (var next = gs.currentStage + 1; next <= target; next++) {
    (function(stageId, d) {
      setTimeout(function() {
        gs.currentStage = stageId;
        SOUND.stageAdvance();
        // Award evolution stones for the new stage
        var stoneGain = STAGE_STONE_REWARD[stageId] || 0;
        if (stoneGain > 0) {
          gs.evolutionStones += stoneGain;
          setTimeout(function() {
            showToast("💎 진화석 +" + stoneGain + " 획득");
          }, 1500);
        }
        playStageAdvanceAnimation(stageId);
        renderAll();
        saveGame();
      }, d);
    })(next, delay);
    delay += stepDelay;
  }

  // Check ending after all stage animations settle
  setTimeout(checkEnding, delay + 500);
}

// ── Studio upgrades ───────────────────────────────────────────────────────────
function buyStudioUpgrade(itemId) {
  if (gs.ownedStudio.indexOf(itemId) !== -1) return;
  var item = STUDIO_UPGRADES.find(function(i) { return i.id === itemId; });
  if (!item || gs.money < item.price) return;
  gs.money -= item.price;
  gs.ownedStudio.push(itemId);
  SOUND.purchase();
  recalcBonuses();
  renderAll();
  renderCurrentTab();
  saveGame();
}

// ── System unlocks ────────────────────────────────────────────────────────────
function unlockSystem(sysId) {
  if (gs.unlockedSystems.indexOf(sysId) !== -1) return;
  var sys = SYSTEM_UNLOCKS.find(function(s) { return s.id === sysId; });
  if (!sys || gs.fame < sys.condition.fame) return;
  gs.unlockedSystems.push(sysId);
  renderCurrentTab();
  saveGame();
}

// ── Name input screen ────────────────────────────────────────────────────────
function initNameScreen() {
  var input = document.getElementById("nameInput");
  var btn = document.getElementById("nameStartBtn");
  var hint = document.getElementById("nameHint");

  input.addEventListener("input", function() {
    var val = input.value.trim();
    // Strip invalid characters as they type
    input.value = input.value.replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9]/g, "");
    val = input.value.trim();

    if (val.length === 0) {
      hint.textContent = "";
      btn.disabled = true;
    } else if (val.length < CONFIG.NAME_MIN_LENGTH) {
      hint.textContent = "최소 " + CONFIG.NAME_MIN_LENGTH + "자 이상";
      btn.disabled = true;
    } else if (!isValidName(val)) {
      hint.textContent = "한글, 영문, 숫자만 가능";
      btn.disabled = true;
    } else {
      hint.textContent = "";
      btn.disabled = false;
    }
  });

  btn.addEventListener("click", submitName);
  input.addEventListener("keydown", function(e) {
    if (e.key === "Enter" && !btn.disabled) {
      submitName();
    }
  });

  input.focus();
}

function submitName() {
  var input = document.getElementById("nameInput");
  var name = input.value.trim();
  if (!isValidName(name)) return;

  gs.producerName = name;
  document.getElementById("nameScreen").classList.add("hidden");
  document.getElementById("producerName").textContent = name;
  saveGame();
  startTutorial();
}

// ── Settings modal ───────────────────────────────────────────────────────────
function openSettings() {
  updateNameChangeCostDisplay();
  updateSoundToggleDisplay();
  document.getElementById("settingsModal").classList.remove("hidden");
}

function updateSoundToggleDisplay() {
  var icon = document.getElementById("soundToggleIcon");
  var desc = document.getElementById("soundToggleDesc");
  if (gs.soundMuted) {
    icon.textContent = "🔇";
    desc.textContent = "꺼짐";
    desc.style.color = "#e898bf";
  } else {
    icon.textContent = "🔊";
    desc.textContent = "켜짐";
    desc.style.color = "#a8e88a";
  }
}

function toggleSound() {
  gs.soundMuted = !gs.soundMuted;
  SOUND.setMuted(gs.soundMuted);
  updateSoundToggleDisplay();
  if (!gs.soundMuted) SOUND.click();
  saveGame();
}

function closeSettings() {
  document.getElementById("settingsModal").classList.add("hidden");
}

function updateNameChangeCostDisplay() {
  var costEl = document.getElementById("nameChangeCost");
  if (gs.nameChangeCount < CONFIG.NAME_FREE_CHANGES) {
    costEl.textContent = "무료";
    costEl.style.color = "#a8e88a";
  } else {
    costEl.textContent = formatMoney(CONFIG.NAME_CHANGE_COST);
    costEl.style.color = "#e898bf";
  }
}

// ── Name change modal ────────────────────────────────────────────────────────
function openNameChange() {
  closeSettings();
  var modal = document.getElementById("nameChangeModal");
  var input = document.getElementById("newNameInput");
  var hint = document.getElementById("newNameHint");
  var costDisplay = document.getElementById("nameChangeCostDisplay");
  var confirmBtn = document.getElementById("nameChangeConfirmBtn");

  document.getElementById("currentNameDisplay").textContent = gs.producerName;
  input.value = "";
  hint.textContent = "";
  confirmBtn.disabled = true;

  if (gs.nameChangeCount < CONFIG.NAME_FREE_CHANGES) {
    costDisplay.textContent = "무료";
    costDisplay.style.color = "#a8e88a";
  } else {
    costDisplay.textContent = formatMoney(CONFIG.NAME_CHANGE_COST) + " 필요";
    costDisplay.style.color = "#e898bf";
  }

  modal.classList.remove("hidden");
  input.focus();
}

function closeNameChange() {
  document.getElementById("nameChangeModal").classList.add("hidden");
}

function onNewNameInput() {
  var input = document.getElementById("newNameInput");
  var hint = document.getElementById("newNameHint");
  var btn = document.getElementById("nameChangeConfirmBtn");

  input.value = input.value.replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9]/g, "");
  var val = input.value.trim();

  if (val.length === 0) {
    hint.textContent = "";
    btn.disabled = true;
  } else if (val.length < CONFIG.NAME_MIN_LENGTH) {
    hint.textContent = "최소 " + CONFIG.NAME_MIN_LENGTH + "자 이상";
    btn.disabled = true;
  } else if (!isValidName(val)) {
    hint.textContent = "한글, 영문, 숫자만 가능";
    btn.disabled = true;
  } else if (val === gs.producerName) {
    hint.textContent = "현재 이름과 동일합니다";
    btn.disabled = true;
  } else {
    hint.textContent = "";
    btn.disabled = false;
  }
}

function confirmNameChange() {
  var input = document.getElementById("newNameInput");
  var name = input.value.trim();
  if (!isValidName(name) || name === gs.producerName) return;

  var isFree = gs.nameChangeCount < CONFIG.NAME_FREE_CHANGES;
  if (!isFree) {
    if (gs.money < CONFIG.NAME_CHANGE_COST) {
      showToast("자금이 부족합니다! (" + formatMoney(CONFIG.NAME_CHANGE_COST) + " 필요)");
      return;
    }
    gs.money -= CONFIG.NAME_CHANGE_COST;
  }

  gs.producerName = name;
  gs.nameChangeCount++;
  document.getElementById("producerName").textContent = name;
  closeNameChange();
  renderMoney();
  saveGame();
  showToast("이름이 '" + name + "'(으)로 변경되었습니다!");
}

// ── Toast notification ────────────────────────────────────────────────────────
function showToast(msg, isError) {
  if (isError) SOUND.error();
  var existing = document.querySelector(".game-toast");
  if (existing) existing.parentNode.removeChild(existing);

  var toast = document.createElement("div");
  toast.className = "game-toast" + (isError ? " toast-error" : "");
  toast.textContent = msg;

  document.getElementById("game").appendChild(toast);

  // Trigger animation
  requestAnimationFrame(function() {
    toast.classList.add("toast-visible");
  });

  setTimeout(function() {
    toast.classList.remove("toast-visible");
    setTimeout(function() {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 400);
  }, 2500);
}

// ── Album grade computation ─────────────────────────────────────────────────
// Pure function — takes an array of track objects (must have `type`)
// and returns { grade, dom, distinct, n, typeCounts }.
// Grade rules are defined in the album system spec.
function computeAlbumGrade(tracks) {
  var n = tracks.length;
  if (n < CONFIG.ALBUM_MIN_TRACKS || n > CONFIG.ALBUM_MAX_TRACKS) {
    return { grade: null, dom: 0, distinct: 0, n: n, typeCounts: {} };
  }

  // Count tracks per type
  var counts = {};
  tracks.forEach(function(t) {
    counts[t.type] = (counts[t.type] || 0) + 1;
  });

  var types = Object.keys(counts);
  var distinct = types.length;
  var dom = 0;
  types.forEach(function(k) { if (counts[k] > dom) dom = counts[k]; });

  // 1) Cohesion grade from type composition
  var cohesionGrade;
  if (dom === n) {
    if (n === 10)      cohesionGrade = "SSS";
    else if (n === 9)  cohesionGrade = "S";
    else if (n === 8)  cohesionGrade = "A+";
    else if (n >= 6)   cohesionGrade = "A";
    else               cohesionGrade = "B+";
  } else if (n >= 6 && distinct >= 3) {
    cohesionGrade = "B";
  } else if (dom >= n - 1) {
    cohesionGrade = "B+";
  } else if (dom >= n - 2) {
    cohesionGrade = "B";
  } else if (dom >= Math.ceil(n / 2)) {
    cohesionGrade = "C";
  } else {
    cohesionGrade = "E";
  }

  // 2) Quality cap — low avg quality limits the album grade
  var totalQ = 0;
  tracks.forEach(function(t) { totalQ += (t.quality || 0) + (gs.trackQualityBonus || 0); });
  var avgQ = totalQ / n;

  var gradeOrder = ["E", "C", "B", "B+", "A", "A+", "S", "SSS"];
  var qualityCap;
  if (avgQ < 10)       qualityCap = "E";    // F-tier
  else if (avgQ < 25)  qualityCap = "C";    // D-tier
  else if (avgQ < 50)  qualityCap = "B";    // C-tier
  else if (avgQ < 80)  qualityCap = "B+";   // B-tier
  else                 qualityCap = "SSS";  // A+ = no cap

  var cohesionIdx = gradeOrder.indexOf(cohesionGrade);
  var capIdx = gradeOrder.indexOf(qualityCap);
  var finalGrade = (capIdx < cohesionIdx) ? qualityCap : cohesionGrade;

  return { grade: finalGrade, dom: dom, distinct: distinct, n: n, typeCounts: counts, avgQuality: Math.floor(avgQ) };
}

// ── Create and release an album ─────────────────────────────────────────────
// Given selected track IDs, bundles them into an album, marks them as
// albumReleased, computes the grade, grants rewards, and stores the album.
function createAlbum(trackIds) {
  var selected = gs.tracks.filter(function(t) {
    return trackIds.indexOf(t.id) !== -1 && !t.released && !t.albumReleased;
  });

  if (selected.length < CONFIG.ALBUM_MIN_TRACKS || selected.length > CONFIG.ALBUM_MAX_TRACKS) {
    showToast("앨범은 " + CONFIG.ALBUM_MIN_TRACKS + "~" + CONFIG.ALBUM_MAX_TRACKS + "곡이어야 합니다", true);
    return null;
  }

  var result = computeAlbumGrade(selected);
  var gradeInfo = ALBUM_GRADES[result.grade];
  if (!gradeInfo) return null;

  var moneyGain = CONFIG.ALBUM_BASE_MONEY * gradeInfo.moneyMult * result.n * gs.allMultiplier;
  var fameGain = gradeInfo.fameGain * (gs.fameMultiplier || 1);

  // Pick an album name from the aesthetic pool
  var albumName = ALBUM_NAMES[Math.floor(Math.random() * ALBUM_NAMES.length)];

  var album = {
    id: gs.nextAlbumId++,
    name: albumName,
    trackIds: selected.map(function(t) { return t.id; }),
    trackCount: result.n,
    dom: result.dom,
    distinct: result.distinct,
    typeCounts: result.typeCounts,
    grade: result.grade,
    moneyGain: moneyGain,
    fameGain: fameGain,
    createdAt: Date.now(),
  };

  // Mark selected tracks as album-released
  selected.forEach(function(t) { t.albumReleased = true; });

  // Apply rewards
  gs.money += moneyGain;
  gs.fame  += fameGain;
  gs.albums.push(album);

  // Feed bonus for the pet system (unlocked or not — banked for later)
  var feedBonus = ALBUM_FEED_BONUS[result.grade] || 0;
  if (feedBonus > 0) gs.feed += feedBonus;

  if (album.grade === "SSS" || album.grade === "S") {
    SOUND.legendary();
  } else {
    SOUND.releaseSuccess();
  }
  showToast("💿 [" + album.grade + "] " + album.name + " 발매! +" + formatMoney(moneyGain) + ", FAME +" + Math.floor(fameGain));

  renderAll();
  renderCurrentTab();
  checkStageAdvance();

  // Try rolling a relic drop after the album toast settles
  var droppedRelic = rollRelicDrop(result.grade);
  if (droppedRelic) {
    setTimeout(function() { grantRelic(droppedRelic); }, 1400);
  }

  checkEnding();
  saveGame();
  return album;
}

// ── Album creation confirmation ─────────────────────────────────────────────
function confirmAlbumCreation() {
  if (albumModalSelection.length < CONFIG.ALBUM_MIN_TRACKS) return;
  var album = createAlbum(albumModalSelection.slice());
  if (album) {
    closeAlbumModal();
  }
}

// ── Random Events ───────────────────────────────────────────────────────────
// In-memory state for the currently-open choice event (not persisted)
var activeChoiceEvent = null;

function tickRandomEvent() {
  // Gate: only run after player has some fame
  if (gs.fame < CONFIG.EVENT_UNLOCK_FAME) return;
  // Don't interrupt an active choice modal
  if (activeChoiceEvent) return;
  // Don't interrupt any other modal either (settings, album, etc.)
  var anyModalOpen = document.querySelector(".modal-overlay:not(.hidden)");
  if (anyModalOpen) return;

  if (Math.random() >= CONFIG.EVENT_TRIGGER_CHANCE) return;

  if (Math.random() < CONFIG.EVENT_CHOICE_RATIO) {
    triggerChoiceEvent();
  } else {
    triggerSimpleEvent();
  }
}

function triggerSimpleEvent() {
  var ev = SIMPLE_EVENTS[Math.floor(Math.random() * SIMPLE_EVENTS.length)];
  var description = buildEventToast(ev);
  applyEventEffect(ev.effect);
  // Pick sound based on whether the event is good or bad
  var e = ev.effect;
  var isBad = (e.moneyLossPct || (e.skill && e.skill < 0) || e.slumpMs);
  if (isBad) SOUND.eventBad(); else SOUND.eventToast();
  showEventToast(ev.icon + " " + description);
  renderAll();
  saveGame();
}

// Build a player-facing toast string based on the event effect + actual numbers
function buildEventToast(ev) {
  var e = ev.effect;
  var parts = [ev.name];

  if (e.moneyMult) {
    var gain = Math.floor(eventMoneyBase() * e.moneyMult);
    parts.push("+" + formatMoney(gain));
  }
  if (e.moneyLossPct) {
    var loss = Math.max(1000, Math.floor(gs.money * e.moneyLossPct));
    parts.push("-" + formatMoney(loss));
  }
  if (e.fame) {
    parts.push("FAME " + (e.fame > 0 ? "+" : "") + e.fame);
  }
  if (e.skill) {
    parts.push("SKILL " + (e.skill > 0 ? "+" : "") + e.skill);
  }
  if (e.vibeFull) {
    parts.push("VIBE MAX");
  }
  if (e.luckyEnhance) {
    parts.push("다음 강화 성공 확정");
  }
  if (e.slumpMs) {
    parts.push("30초간 클릭 수익 반감");
  }

  return parts.join(" · ");
}

function triggerChoiceEvent() {
  var ev = CHOICE_EVENTS[Math.floor(Math.random() * CHOICE_EVENTS.length)];
  activeChoiceEvent = ev;

  document.getElementById("eventModalIcon").textContent = ev.icon;
  document.getElementById("eventModalTitle").textContent = ev.title;
  document.getElementById("eventModalDesc").textContent = ev.desc;
  document.getElementById("eventModal").classList.remove("hidden");
  SOUND.eventToast();
}

function resolveChoiceEvent(accepted) {
  var ev = activeChoiceEvent;
  if (!ev) return;
  activeChoiceEvent = null;
  document.getElementById("eventModal").classList.add("hidden");

  if (!accepted) {
    showEventToast("거절했다");
    return;
  }

  // Pick a weighted outcome
  var r = Math.random();
  var cumulative = 0;
  var chosen = ev.outcomes[ev.outcomes.length - 1];
  for (var i = 0; i < ev.outcomes.length; i++) {
    cumulative += ev.outcomes[i].chance;
    if (r < cumulative) {
      chosen = ev.outcomes[i];
      break;
    }
  }

  applyEventEffect(chosen.effect);

  // Build toast with effect numbers
  var toastParts = [chosen.toast];
  var e = chosen.effect;
  if (e.moneyMult) {
    var gain = Math.floor(eventMoneyBase() * e.moneyMult);
    toastParts.push("+" + formatMoney(gain));
  }
  if (e.moneyLossPct) {
    toastParts.push("-" + Math.floor(e.moneyLossPct * 100) + "%");
  }
  if (e.fame) toastParts.push("FAME " + (e.fame > 0 ? "+" : "") + e.fame);
  if (e.skill) toastParts.push("SKILL " + (e.skill > 0 ? "+" : "") + e.skill);

  showEventToast(ev.icon + " " + toastParts.join(" · "));
  renderAll();
  saveGame();
}

// Base unit for event money rewards — takes whichever is more meaningful.
// Early game: trackCost dominates (idle income is tiny).
// Late game: idleMoneyPerMin dominates.
function eventMoneyBase() {
  return Math.max(gs.idleMoneyPerMin, gs.trackCost);
}

// Apply a single event effect object to game state
function applyEventEffect(effect) {
  if (!effect) return;
  if (effect.moneyMult) {
    gs.money += eventMoneyBase() * effect.moneyMult;
  }
  if (effect.moneyLossPct) {
    var loss = Math.max(1000, Math.floor(gs.money * effect.moneyLossPct));
    gs.money = Math.max(0, gs.money - loss);
  }
  if (effect.fame) {
    gs.fame = Math.max(0, gs.fame + effect.fame);
    checkStageAdvance();
  }
  if (effect.skill) {
    gs.skill = Math.max(0, gs.skill + effect.skill);
  }
  if (effect.vibeFull) {
    gs.vibe = CONFIG.VIBE_MAX;
  }
  if (effect.luckyEnhance) {
    gs.nextEnhanceLucky = true;
  }
  if (effect.slumpMs) {
    gs.slumpUntil = Date.now() + effect.slumpMs;
  }
}

// Event-styled toast (gold accent)
function showEventToast(msg) {
  var existing = document.querySelector(".game-toast");
  if (existing) existing.parentNode.removeChild(existing);

  var toast = document.createElement("div");
  toast.className = "game-toast toast-event";
  toast.textContent = msg;
  document.getElementById("game").appendChild(toast);

  requestAnimationFrame(function() {
    toast.classList.add("toast-visible");
  });

  setTimeout(function() {
    toast.classList.remove("toast-visible");
    setTimeout(function() {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 400);
  }, 3500);
}

// ── Relic System ────────────────────────────────────────────────────────────
// Weighted random pick from an object of { key: weight }
function weightedPickRarity(weights) {
  var total = 0;
  Object.keys(weights).forEach(function(k) { total += weights[k]; });
  if (total <= 0) return null;
  var r = Math.random() * total;
  var cumulative = 0;
  var keys = Object.keys(weights);
  for (var i = 0; i < keys.length; i++) {
    cumulative += weights[keys[i]];
    if (r < cumulative) return keys[i];
  }
  return keys[keys.length - 1];
}

// Roll a potential relic drop based on album grade. Returns the relic or null.
function rollRelicDrop(albumGrade) {
  if (gs.fame < CONFIG.RELIC_UNLOCK_FAME) return null;

  var dropRate = RELIC_DROP_RATES[albumGrade] || 0;
  if (dropRate <= 0) return null;
  if (Math.random() >= dropRate) return null;

  var weights = RELIC_RARITY_WEIGHTS[albumGrade];
  if (!weights) return null;
  var rarity = weightedPickRarity(weights);
  if (!rarity) return null;

  var pool = RELICS.filter(function(r) { return r.rarity === rarity; });
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

// Grant a relic to the player. Shows drop modal; duplicates get a different flow.
function grantRelic(relic) {
  var alreadyOwned = gs.ownedRelics.some(function(r) { return r.id === relic.id; });

  gs.ownedRelics.push({
    id: relic.id,
    rarity: relic.rarity,
    obtainedAt: Date.now(),
  });

  if (!alreadyOwned) {
    recalcBonuses();
    renderAll();
    if (relic.rarity === "legendary") SOUND.legendary(); else SOUND.relicDrop();
    openRelicDropModal(relic, "new");
    if (relic.rarity === "legendary") {
      setTimeout(checkEnding, 2000);
    }
  } else {
    SOUND.relicDrop();
    openRelicDropModal(relic, "duplicate");
  }
  saveGame();
}

// Modal state
var activeRelicDrop = null;

// mode: "new" (fresh drop) | "duplicate" (drop but already owned) | "view" (tap from collection)
function openRelicDropModal(relic, mode) {
  activeRelicDrop = relic;
  var modal = document.getElementById("relicDropModal");
  var iconEl = document.getElementById("relicDropIcon");
  var nameEl = document.getElementById("relicDropName");
  var rarityEl = document.getElementById("relicDropRarity");
  var descEl = document.getElementById("relicDropDesc");
  var kickerEl = document.getElementById("relicDropKicker");
  var box = document.getElementById("relicDropBox");

  iconEl.textContent = relic.icon;
  nameEl.textContent = relic.name;
  rarityEl.textContent = relic.rarity.toUpperCase();
  rarityEl.className = "relic-rarity-badge rarity-" + relic.rarity;
  descEl.textContent = relic.desc;

  var kickerText;
  if (mode === "duplicate") kickerText = "복제본 — 효과는 이미 적용 중";
  else if (mode === "view") kickerText = "렐릭 상세";
  else kickerText = "새 렐릭 획득";
  kickerEl.textContent = kickerText;

  // Rarity-specific border color on the box
  box.className = "modal-box relic-drop-box rarity-" + relic.rarity;

  modal.classList.remove("hidden");
}

function closeRelicDropModal() {
  document.getElementById("relicDropModal").classList.add("hidden");
  activeRelicDrop = null;
}

// ── Pet System ──────────────────────────────────────────────────────────────
// Auto feed tick — gives +1 feed every FEED_AUTO_INTERVAL
function tickFeedAuto() {
  if (gs.fame < CONFIG.PET_UNLOCK_FAME) return;
  gs.feed += 1;
  renderAll();
  if (currentTab === "studio" || currentTab === "shop") renderCurrentTab();
}

// Lookup helpers
function findPetDef(id) {
  return PETS.find(function(p) { return p.id === id; });
}
function findOwnedPet(id) {
  return (gs.ownedPets || []).find(function(p) { return p.id === id; });
}

// Compute the current effective stats for a pet instance (for display)
function describePetEffect(ownedPet) {
  var def = findPetDef(ownedPet.id);
  if (!def) return "";
  var stageDef = def.stages[ownedPet.stage];
  var lvBonus = 1 + (ownedPet.level - 1) * 0.1;
  var parts = [];
  if (stageDef.baseClickMult)    parts.push("클릭 수익 ×" + (stageDef.baseClickMult * lvBonus).toFixed(2));
  if (stageDef.baseIdleMult)     parts.push("자동 수익 ×" + (stageDef.baseIdleMult * lvBonus).toFixed(2));
  if (stageDef.baseFameMult)     parts.push("Fame ×" + (stageDef.baseFameMult * lvBonus).toFixed(2));
  if (stageDef.baseAllMult)      parts.push("전체 수익 ×" + stageDef.baseAllMult.toFixed(1));
  if (stageDef.baseTrackBonus)   parts.push("퀄리티 +" + Math.floor(stageDef.baseTrackBonus * lvBonus));
  if (stageDef.baseReleaseBonus) parts.push("발매성공 +" + Math.floor(stageDef.baseReleaseBonus * lvBonus * 100) + "%");
  return parts.join(" · ");
}

// Cost for next level (level 1→2 uses L=1, etc.)
function petLevelUpCost(ownedPet) {
  var L = ownedPet.level;  // current level
  return {
    money: 1000000 * L * (ownedPet.stage + 1),
    feed:  3 * L,
  };
}

// Cost to evolve from current stage to next stage
function petEvolveCost(ownedPet) {
  return PET_EVOLVE_COSTS[ownedPet.stage] || null;
}

// Buy a new pet (first-time acquisition)
function buyPet(petId) {
  var def = findPetDef(petId);
  if (!def) return;
  if (findOwnedPet(petId)) {
    showToast("이미 보유한 펫입니다", true);
    return;
  }
  if (gs.money < def.buyPrice) {
    showToast("자금 부족 (" + formatMoney(def.buyPrice) + " 필요)", true);
    return;
  }
  if (def.stonesRequired && gs.evolutionStones < def.stonesRequired) {
    showToast("진화석 " + def.stonesRequired + "개 필요", true);
    return;
  }

  gs.money -= def.buyPrice;
  if (def.stonesRequired) gs.evolutionStones -= def.stonesRequired;

  gs.ownedPets.push({ id: petId, stage: 0, level: 1 });

  // Auto-equip if no active pet
  if (!gs.activePetId) gs.activePetId = petId;

  if (def.id === "mu") SOUND.legendary(); else SOUND.purchase();
  recalcBonuses();
  showToast("🐾 " + def.stages[0].name + " 획득!");
  renderAll();
  renderCurrentTab();
  saveGame();
}

// Enhance (level up) — same stage
function enhancePet(petId) {
  var owned = findOwnedPet(petId);
  if (!owned) return;
  if (owned.level >= 10) {
    showToast("레벨 MAX — 진화 필요", true);
    return;
  }
  var cost = petLevelUpCost(owned);
  if (gs.money < cost.money) {
    showToast("자금 부족 (" + formatMoney(cost.money) + " 필요)", true);
    return;
  }
  if (gs.feed < cost.feed) {
    showToast("사료 부족 (" + cost.feed + "개 필요)", true);
    return;
  }

  gs.money -= cost.money;
  gs.feed  -= cost.feed;
  owned.level += 1;

  SOUND.purchase();
  recalcBonuses();
  showToast("⚡ 강화 성공! Lv " + owned.level);
  renderAll();
  renderCurrentTab();
  saveGame();
}

// Evolve — stage up
function evolvePet(petId) {
  var owned = findOwnedPet(petId);
  var def = findPetDef(petId);
  if (!owned || !def) return;
  if (def.id === "mu") {
    showToast("뮤는 진화할 수 없습니다", true);
    return;
  }
  if (owned.stage >= def.stages.length - 1) {
    showToast("이미 최종 진화", true);
    return;
  }
  if (owned.level < 10) {
    showToast("레벨 10 필요", true);
    return;
  }

  var cost = petEvolveCost(owned);
  if (!cost) return;
  if (gs.money < cost.money) {
    showToast("자금 부족 (" + formatMoney(cost.money) + " 필요)", true);
    return;
  }
  if (gs.feed < cost.feed) {
    showToast("사료 부족 (" + cost.feed + "개 필요)", true);
    return;
  }
  if (gs.evolutionStones < cost.stones) {
    showToast("진화석 " + cost.stones + "개 필요", true);
    return;
  }

  gs.money -= cost.money;
  gs.feed  -= cost.feed;
  gs.evolutionStones -= cost.stones;
  owned.stage += 1;
  owned.level = 1;

  SOUND.legendary();
  recalcBonuses();
  showToast("✨ 진화! " + def.stages[owned.stage].name);
  renderAll();
  renderCurrentTab();
  saveGame();
}

// Swap active pet
function swapActivePet(petId) {
  if (!findOwnedPet(petId)) return;
  gs.activePetId = petId;
  recalcBonuses();
  renderAll();
  renderCurrentTab();
  saveGame();
}

// Feed pack price scales with purchase count
function currentFeedPackPrice() {
  var n = gs.feedPacksBought || 0;
  return Math.floor(CONFIG.FEED_PACK_PRICE * Math.pow(1.10, n));
}

function buyFeedPack() {
  var price = currentFeedPackPrice();
  if (gs.money < price) {
    showToast("자금 부족 (" + formatMoney(price) + " 필요)", true);
    return;
  }
  gs.money -= price;
  gs.feed += CONFIG.FEED_PACK_SIZE;
  gs.feedPacksBought = (gs.feedPacksBought || 0) + 1;
  showToast("💊 사료 +" + CONFIG.FEED_PACK_SIZE);
  renderAll();
  renderCurrentTab();
  saveGame();
}

// ── Collab System ───────────────────────────────────────────────────────────
// Refresh collab cooldown UI every second while STUDIO tab is visible
function tickCollabCooldowns() {
  if (currentTab !== "studio") return;
  if (gs.fame < CONFIG.COLLAB_UNLOCK_FAME) return;
  // Update DOM directly without full re-render for perf
  document.querySelectorAll("[data-collab-cooldown]").forEach(function(el) {
    var artistId = el.dataset.collabCooldown;
    var remain = collabCooldownRemaining(artistId);
    if (remain > 0) {
      el.textContent = formatCooldown(remain);
      var card = el.closest("[data-collab-id]");
      if (card) card.classList.add("collab-cooldown");
    } else {
      var card = el.closest("[data-collab-id]");
      if (card) card.classList.remove("collab-cooldown");
      el.textContent = "";
      // Full rerender to show cost label again
      renderCurrentTab();
    }
  });
}

function collabCooldownRemaining(artistId) {
  var ready = (gs.collabCooldowns || {})[artistId] || 0;
  return Math.max(0, ready - Date.now());
}

function formatCooldown(ms) {
  var totalSec = Math.ceil(ms / 1000);
  var m = Math.floor(totalSec / 60);
  var s = totalSec % 60;
  return m + ":" + (s < 10 ? "0" : "") + s;
}

// Execute a collab. For Icon tier artists, forceType is required.
function doCollab(artistId, forceType) {
  if (gs.fame < CONFIG.COLLAB_UNLOCK_FAME) return;
  var artist = COLLAB_ARTISTS.find(function(a) { return a.id === artistId; });
  if (!artist) return;

  if (collabCooldownRemaining(artistId) > 0) {
    showToast("쿨다운 중: " + formatCooldown(collabCooldownRemaining(artistId)), true);
    return;
  }
  if (gs.money < artist.cost) {
    showToast("자금 부족 (" + formatMoney(artist.cost) + " 필요)", true);
    return;
  }

  // Determine type
  var trackType = artist.type || forceType;
  if (!trackType) {
    showToast("타입을 선택해주세요", true);
    return;
  }

  // Deduct money and start cooldown
  gs.money -= artist.cost;
  if (!gs.collabCooldowns) gs.collabCooldowns = {};
  gs.collabCooldowns[artistId] = Date.now() + artist.cooldownMs;

  // Pick song name from artist's featured-song pool (the title already
  // implies the collab, so we don't append "(feat. ...)")
  var pool = COLLAB_SONG_POOL[artistId] || SONG_POOL[trackType];
  var trackName = pool[Math.floor(Math.random() * pool.length)];

  // Base quality boosted by artist + studio base + minor RNG
  var quality = artist.baseQuality + Math.floor(Math.random() * 10) + gs.baseQuality;

  var track = {
    id: gs.nextTrackId++,
    name: trackName,
    type: trackType,
    quality: quality,
    released: false,
    albumReleased: false,
    isCollab: true,
    collabArtist: artist.name,
    collabTier: artist.tier,
  };

  gs.tracks.push(track);
  recalcBonuses();   // refresh trackCost based on new count
  gs.skill += 2 + gs.skillPerTrack;

  if (artist.tier === "icon") SOUND.legendary(); else SOUND.releaseSuccess();
  showToast("🎤 " + artist.name + " 콜라보 성공! " + trackName);
  renderAll();
  renderCurrentTab();
  saveGame();
}

// Frank Ocean (or any Icon tier) → open type selection modal
var activeCollabArtist = null;

function openCollabTypeModal(artistId) {
  var artist = COLLAB_ARTISTS.find(function(a) { return a.id === artistId; });
  if (!artist) return;
  activeCollabArtist = artistId;

  var modal = document.getElementById("collabTypeModal");
  document.getElementById("collabTypeTitle").textContent = artist.name + " 콜라보";
  modal.classList.remove("hidden");
}

function closeCollabTypeModal() {
  document.getElementById("collabTypeModal").classList.add("hidden");
  activeCollabArtist = null;
}

function pickCollabType(typeId) {
  if (!activeCollabArtist) return;
  var artistId = activeCollabArtist;
  closeCollabTypeModal();
  doCollab(artistId, typeId);
}

// ── Ending System ───────────────────────────────────────────────────────────
// Check if ending conditions are met. Called after major milestones.
function checkEnding() {
  if (gs.endingAchieved) return;

  // Condition 1: Stage 5
  if (gs.currentStage < 5) return;

  // Condition 2: SSS album
  var hasSSS = (gs.albums || []).some(function(a) { return a.grade === "SSS"; });
  if (!hasSSS) return;

  // Condition 3: Legendary relic
  var hasLegendary = (gs.ownedRelics || []).some(function(r) { return r.rarity === "legendary"; });
  if (!hasLegendary) return;

  // All conditions met — trigger ending!
  gs.endingAchieved = true;
  saveGame();

  setTimeout(function() {
    showEndingModal();
  }, 1500);
}

function showEndingModal() {
  SOUND.legendary();

  document.getElementById("endingProducerName").textContent = gs.producerName;

  // Build stats summary
  var totalTracks = gs.tracks.length;
  var totalAlbums = (gs.albums || []).length;
  var totalRelics = (gs.ownedRelics || []).length;
  var totalPets = (gs.ownedPets || []).length;

  document.getElementById("endingStats").innerHTML =
    "트랙 " + totalTracks + "개 · 앨범 " + totalAlbums + "개<br>" +
    "렐릭 " + totalRelics + "/" + RELICS.length + " · 펫 " + totalPets + "/" + PETS.length + "<br>" +
    "Fame " + Math.floor(gs.fame) + " · " + formatMoney(gs.money);

  document.getElementById("trophyBadge").classList.remove("hidden");
  document.getElementById("endingModal").classList.remove("hidden");
}

function closeEndingModal() {
  document.getElementById("endingModal").classList.add("hidden");
}

// ── Tutorial System ─────────────────────────────────────────────────────────
var TUTORIAL_STEPS = [
  // step 0 → not started (no bubble)
  null,
  // step 1: click character
  { text: "캐릭터를 클릭해서\n돈을 벌어보세요! 💰", pos: "" },
  // step 2: open panel
  { text: "하단의 핸들을 올려서\nTRACKS 탭을 열어보세요! ⬆️", pos: "pos-bottom" },
  // step 3: make track
  { text: "'새 트랙 제작' 버튼을 눌러\n첫 곡을 만들어보세요! 🎵", pos: "pos-bottom" },
  // step 4: enhance
  { text: "트랙 옆의 '강화' 버튼을 눌러\n퀄리티를 올려보세요!\nSP(Skill Point)가 필요해요 🎯", pos: "pos-bottom" },
  // step 5: release
  { text: "트랙을 '발매'해서\n돈과 Fame을 얻으세요!\n퀄리티가 높을수록 보상 UP ⭐", pos: "pos-bottom" },
  // step 6: shop
  { text: "SHOP 탭에서 장비를 사면\n클릭 수익, 자동 수익이 올라가요! 🛒", pos: "pos-bottom" },
  // step 7: upgrade
  { text: "UPGRADE 탭에서\n클릭당 수익을 업그레이드하세요! ⬆️", pos: "pos-bottom" },
  // step 8: done
  { text: "Fame을 모으면 앨범, 렐릭, 펫 등\n새로운 시스템이 해금됩니다!\n자유롭게 플레이하세요 🎵", pos: "" },
];

function showTutorialStep(step) {
  var bubble = document.getElementById("tutorialBubble");
  var textEl = document.getElementById("tutorialText");

  if (step <= 0 || step >= TUTORIAL_STEPS.length || step >= 9) {
    bubble.classList.add("hidden");
    return;
  }

  var info = TUTORIAL_STEPS[step];
  if (!info) { bubble.classList.add("hidden"); return; }

  textEl.textContent = info.text;
  bubble.className = "tutorial-bubble" + (info.pos ? " " + info.pos : "");

  // Final step auto-dismiss after 4 seconds
  if (step === 8) {
    setTimeout(function() {
      gs.tutorialStep = 9;
      bubble.classList.add("hidden");
      saveGame();
    }, 4000);
  }
}

function advanceTutorial() {
  if (gs.tutorialStep >= 9) return;
  gs.tutorialStep++;
  showTutorialStep(gs.tutorialStep);
  saveGame();
}

// Called after name submission to start tutorial
function startTutorial() {
  if (gs.tutorialStep > 0) return;  // already started
  gs.tutorialStep = 1;
  showTutorialStep(1);
  saveGame();
}

// ── System Unlock Notifications ─────────────────────────────────────────────
// One-time detailed modals when a new system unlocks via Fame threshold.
var UNLOCK_NOTIFICATIONS = {
  album: {
    fame: 50,
    icon: "💿",
    title: "앨범 시스템",
    desc: "트랙을 5~10곡 묶어서 앨범으로 발매할 수 있어요.\n\n" +
      "• TRACKS 탭 → 상단 [앨범] 토글\n" +
      "• 같은 타입 트랙을 모을수록 높은 등급\n" +
      "• 등급이 높을수록 돈과 Fame 대폭 상승\n" +
      "• 10곡 전부 같은 타입 = SSS 이스터에그!",
  },
  relic: {
    fame: 300,
    icon: "🏺",
    title: "렐릭 시스템",
    desc: "앨범을 발매하면 확률로 희귀 렐릭이 드롭돼요.\n\n" +
      "• 렐릭은 보유만 해도 영구 보너스 적용\n" +
      "• Common → Rare → Epic → Legendary\n" +
      "• 높은 등급 앨범일수록 드롭 확률 UP\n" +
      "• SSS 앨범 = Legendary 렐릭 확정 드롭!\n" +
      "• STUDIO 탭에서 컬렉션 확인 가능",
  },
  pet: {
    fame: 1000,
    icon: "🐾",
    title: "펫 시스템",
    desc: "펫을 구매하고 키워서 강력한 보너스를 받으세요.\n\n" +
      "• SHOP에서 돈으로 펫 구매\n" +
      "• 한 마리만 활성 (STUDIO에서 교체 가능)\n" +
      "• 사료 + 돈으로 강화 (레벨 1→10)\n" +
      "• 진화석 + 사료 + 돈으로 진화 (3단계)\n" +
      "• 전설의 펫 '뮤'도 숨어 있어요...",
  },
  collab: {
    fame: 2000,
    icon: "🎤",
    title: "콜라보 시스템",
    desc: "유명 아티스트와 함께 트랙을 만들 수 있어요.\n\n" +
      "• STUDIO 탭 → 콜라보 섹션\n" +
      "• 돈을 내고 아티스트를 섭외\n" +
      "• 즉시 높은 퀄리티 트랙 생성\n" +
      "• 사용 후 쿨다운 (대기 시간)\n" +
      "• 최고 아티스트와 콜라보해서 SSS 앨범을 노려보세요!",
  },
};

var pendingUnlocks = [];

function checkUnlockNotifications() {
  if (!gs.notifiedUnlocks) gs.notifiedUnlocks = [];

  var keys = ["album", "relic", "pet", "collab"];
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    if (gs.notifiedUnlocks.indexOf(key) !== -1) continue;
    var unlock = UNLOCK_NOTIFICATIONS[key];
    if (gs.fame >= unlock.fame) {
      gs.notifiedUnlocks.push(key);
      pendingUnlocks.push(key);
      saveGame();
    }
  }

  // Show one at a time — next shows after modal closes
  if (pendingUnlocks.length > 0 && !document.querySelector("#unlockModal:not(.hidden)")) {
    showUnlockModal(pendingUnlocks.shift());
  }
}

function showUnlockModal(key) {
  var info = UNLOCK_NOTIFICATIONS[key];
  if (!info) return;

  SOUND.stageAdvance();
  document.getElementById("unlockIcon").textContent = info.icon;
  document.getElementById("unlockTitle").textContent = info.title;
  document.getElementById("unlockDesc").textContent = info.desc;
  document.getElementById("unlockModal").classList.remove("hidden");
}

function closeUnlockModal() {
  document.getElementById("unlockModal").classList.add("hidden");
  // Show next pending unlock if any
  if (pendingUnlocks.length > 0) {
    setTimeout(function() {
      showUnlockModal(pendingUnlocks.shift());
    }, 500);
  }
}
