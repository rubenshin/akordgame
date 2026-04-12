"use strict";

// Sub-state for TRACKS tab (tracks | albums)
var tracksSubView = "tracks";

// ── Korean money formatter ──────────────────────────────────────────────────
function formatMoney(n) {
  n = Math.floor(n);
  if (n < 0) n = 0;

  var JO  = 1000000000000; // 조
  var EOK = 100000000;     // 억
  var MAN = 10000;         // 만

  if (n >= JO) {
    // e.g. "1.2조원"
    var joVal = n / JO;
    return joVal.toFixed(1).replace(/\.0$/, "") + "조원";
  }

  if (n >= EOK) {
    var eok = Math.floor(n / EOK);
    var rem = Math.floor((n % EOK) / MAN);
    if (rem > 0) {
      return eok + "억 " + rem.toLocaleString("ko-KR") + "만원";
    }
    return eok + "억원";
  }

  if (n >= MAN) {
    var man = Math.floor(n / MAN);
    var won = n % MAN;
    if (won > 0) {
      return man + "만 " + won.toLocaleString("ko-KR") + "원";
    }
    return man + "만원";
  }

  return n.toLocaleString("ko-KR") + "원";
}

// ── Top-level stat renders ──────────────────────────────────────────────────
function renderMoney() {
  document.getElementById("moneyVal").textContent = formatMoney(gs.money);
  document.getElementById("moneyPer").textContent = "+" + formatMoney(gs.clickMoney) + "/tap";
  document.getElementById("idleValue").textContent = "+" + formatMoney(gs.idleMoneyPerMin) + "/min";
}

function renderStats() {
  document.getElementById("fameVal").textContent = Math.floor(gs.fame);
  document.getElementById("skillVal").textContent = Math.floor(gs.skill);

  // Pet resource chips — only visible after pet unlock
  var petUnlocked = gs.fame >= CONFIG.PET_UNLOCK_FAME;
  var feedStat = document.getElementById("feedStat");
  var stoneStat = document.getElementById("stoneStat");
  if (petUnlocked) {
    feedStat.classList.remove("hidden");
    stoneStat.classList.remove("hidden");
    document.getElementById("feedVal").textContent = gs.feed;
    document.getElementById("stoneVal").textContent = gs.evolutionStones;
  } else {
    feedStat.classList.add("hidden");
    stoneStat.classList.add("hidden");
  }
}

function renderVibe() {
  var badge = document.getElementById("feverBadge");

  // During fever, the drain animation controls the bar — don't override width
  if (gs.fever) {
    document.getElementById("vibeVal").textContent = "FEVER!";
    badge.classList.add("active");
    return;
  }

  var pct = Math.min(100, (gs.vibe / CONFIG.VIBE_MAX) * 100);
  document.getElementById("vibeFill").style.width = pct + "%";
  document.getElementById("vibeVal").textContent = Math.floor(gs.vibe) + "/" + CONFIG.VIBE_MAX;
  badge.classList.remove("active");
}

// ── Click reward popup ──────────────────────────────────────────────────────
function showClickPopup(amount, isFever) {
  var container = document.getElementById("sceneContainer");
  var div = document.createElement("div");
  div.className = "click-reward";
  div.textContent = "+" + formatMoney(amount);

  if (isFever) {
    div.style.color = "#f0a030";
    div.style.textShadow = "0 0 12px rgba(240,160,48,0.8)";
    div.style.fontWeight = "700";
  }

  // Random horizontal position inside container
  var containerW = container.offsetWidth || 340;
  var left = 30 + Math.random() * (containerW - 100);
  var top  = 40 + Math.random() * 80;
  div.style.left = left + "px";
  div.style.top  = top + "px";

  container.appendChild(div);
  setTimeout(function() {
    if (div.parentNode) div.parentNode.removeChild(div);
  }, 1000);
}

// ── Quality label ───────────────────────────────────────────────────────────
function getTrackQualityLabel(quality) {
  var effectiveQ = quality + gs.trackQualityBonus;
  var thresholds = CONFIG.RELEASE_QUALITY_THRESHOLDS;
  var label = thresholds[0].label;
  for (var i = 0; i < thresholds.length; i++) {
    if (effectiveQ >= thresholds[i].minSkill) {
      label = thresholds[i].label;
    }
  }
  return label;
}

// ── Tab renders ─────────────────────────────────────────────────────────────
function renderStudioTab() {
  var el = document.getElementById("tab-studio");
  var html = '<div class="panel-title">Studio</div>';

  // Space upgrades section
  html += '<div class="section-label">🏠 공간 업그레이드</div>';
  for (var i = 0; i < STUDIO_UPGRADES.length; i++) {
    var item = STUDIO_UPGRADES[i];
    var owned = gs.ownedStudio.indexOf(item.id) !== -1;
    var canAfford = gs.money >= item.price;
    var cls = owned ? "action-item disabled" : "action-item";
    var costCls = canAfford && !owned ? "action-cost affordable" : "action-cost";
    html += '<div class="' + cls + '" data-studio="' + item.id + '">';
    html += '<div class="action-icon">' + item.icon + '</div>';
    html += '<div class="action-info"><div class="action-name">' + item.name + '</div>';
    html += '<div class="action-desc">' + item.desc + '</div></div>';
    html += '<div class="' + costCls + '">' + (owned ? "완료" : formatMoney(item.price)) + '</div></div>';
  }

  // System unlocks section
  html += '<div class="section-label" style="margin-top:14px;">🔓 시스템 해금</div>';
  for (var j = 0; j < SYSTEM_UNLOCKS.length; j++) {
    var sys = SYSTEM_UNLOCKS[j];
    var unlocked = gs.unlockedSystems.indexOf(sys.id) !== -1;
    var canUnlock = gs.fame >= sys.condition.fame;
    var sysClass = unlocked ? "action-item" : (canUnlock ? "action-item unlock-ready" : "action-item locked");
    html += '<div class="' + sysClass + '" data-unlock="' + sys.id + '">';
    html += '<div class="action-icon">' + (unlocked ? sys.icon : "🔒") + '</div>';
    html += '<div class="action-info"><div class="action-name">' + sys.name + '</div>';
    html += '<div class="action-desc">' + sys.desc + '</div></div>';
    if (unlocked) {
      html += '<div class="action-cost" style="color:#a8e88a;">해금됨</div>';
    } else {
      html += '<div class="action-cost">Fame ' + sys.condition.fame + ' 필요</div>';
    }
    html += '</div>';
  }

  // Pet section (Fame 200+)
  if (gs.fame >= CONFIG.PET_UNLOCK_FAME) {
    html += renderPetSectionHtml();
  }

  // Collab section (Fame 500+)
  if (gs.fame >= CONFIG.COLLAB_UNLOCK_FAME) {
    html += renderCollabSectionHtml();
  }

  // Relic collection section
  if (gs.fame >= CONFIG.RELIC_UNLOCK_FAME) {
    html += '<div class="section-label" style="margin-top:14px;">🏺 렐릭 컬렉션 <span class="relic-count">' + (gs.ownedRelics || []).length + ' / ' + RELICS.length + '</span></div>';
    html += '<div class="relic-grid">';
    RELICS.forEach(function(relic) {
      var owned = (gs.ownedRelics || []).some(function(r) { return r.id === relic.id; });
      if (owned) {
        html += '<div class="relic-cell rarity-' + relic.rarity + '" data-relic-id="' + relic.id + '">';
        html += '<div class="relic-cell-icon">' + relic.icon + '</div>';
        html += '<div class="relic-cell-name">' + relic.name + '</div>';
        html += '</div>';
      } else {
        html += '<div class="relic-cell locked">';
        html += '<div class="relic-cell-icon">?</div>';
        html += '<div class="relic-cell-name">???</div>';
        html += '</div>';
      }
    });
    html += '</div>';
  }

  el.innerHTML = html;
}

function renderShopTab() {
  var el = document.getElementById("tab-shop");
  var html = '<div class="action-list">';

  SHOP_ITEMS.forEach(function(item) {
    var owned = gs.ownedItems.indexOf(item.id) !== -1;
    var canAfford = !owned && gs.money >= item.price;

    html += '<div class="action-item' + (owned ? " disabled" : "") + '" data-shop="' + item.id + '">';
    html += '  <div class="action-icon">' + item.icon + '</div>';
    html += '  <div class="action-body">';
    html += '    <div class="action-name">' + item.name + '</div>';
    html += '    <div class="action-desc">' + item.desc + '</div>';
    html += '  </div>';
    html += '  <div class="action-cost' + (canAfford ? " affordable" : "") + '">';
    if (owned) {
      html += '보유 중';
    } else {
      html += formatMoney(item.price);
    }
    html += '  </div>';
    html += '</div>';
  });

  html += '</div>';
  html += renderPetShopHtml();
  el.innerHTML = html;
}

function renderUpgradeTab() {
  var el = document.getElementById("tab-upgrade");
  var html = '<div class="action-list">';

  UPGRADES.forEach(function(upg) {
    var owned = gs.ownedUpgrades.indexOf(upg.id) !== -1;
    var canAfford = !owned && gs.money >= upg.price;

    html += '<div class="action-item' + (owned ? " disabled" : "") + '" data-upgrade="' + upg.id + '">';
    html += '  <div class="action-icon">⬆️</div>';
    html += '  <div class="action-body">';
    html += '    <div class="action-name">' + upg.name + '</div>';
    html += '    <div class="action-desc">' + upg.desc + '</div>';
    html += '  </div>';
    html += '  <div class="action-cost' + (canAfford ? " affordable" : "") + '">';
    if (owned) {
      html += '완료';
    } else {
      html += formatMoney(upg.price);
    }
    html += '  </div>';
    html += '</div>';
  });

  html += '</div>';
  el.innerHTML = html;
}

function renderTracksTab() {
  var el = document.getElementById("tab-tracks");
  var albumUnlocked = gs.fame >= CONFIG.ALBUM_UNLOCK_FAME;

  var html = '';
  html += '<div class="tracks-toggle">';
  html += '  <button class="tracks-toggle-btn' + (tracksSubView === "tracks" ? " active" : "") + '" data-tracks-sub="tracks">트랙</button>';
  html += '  <button class="tracks-toggle-btn' + (tracksSubView === "albums" ? " active" : "") + (albumUnlocked ? "" : " locked") + '" data-tracks-sub="albums">앨범' + (albumUnlocked ? "" : " 🔒") + '</button>';
  html += '</div>';

  if (tracksSubView === "albums" && albumUnlocked) {
    html += renderAlbumViewHtml();
  } else if (tracksSubView === "albums" && !albumUnlocked) {
    html += '<div class="albums-locked">앨범 시스템은 Fame ' + CONFIG.ALBUM_UNLOCK_FAME + '에서 해금됩니다.</div>';
  } else {
    html += renderTrackListHtml();
  }

  el.innerHTML = html;
}

// Extracted original tracks list HTML into its own helper
function renderTrackListHtml() {
  var html = '';
  var activeTracks = gs.tracks.filter(function(t) { return !t.released && !t.albumReleased; });
  var slotsFull = activeTracks.length >= gs.trackSlots;
  var canAffordTrack = gs.money >= gs.trackCost && !slotsFull;
  html += '<div class="tracks-header">';
  html += '  <button class="make-track-btn' + (canAffordTrack ? '' : ' disabled') + '" id="makeTrackBtn">🎵 새 트랙 제작 <span style="font-size:11px;opacity:0.7;">(' + formatMoney(gs.trackCost) + ' · ' + activeTracks.length + '/' + gs.trackSlots + ')</span></button>';
  html += '</div>';

  // Only show unreleased + not-album-released in main track list
  var visibleTracks = gs.tracks.filter(function(t) { return !t.released && !t.albumReleased; });

  if (visibleTracks.length === 0) {
    html += '<div class="tracks-empty">아직 작업 중인 트랙이 없습니다.<br>새 트랙을 만들어보세요!</div>';
  } else {
    html += '<div class="track-list">';
    var sorted = visibleTracks.slice().reverse();
    sorted.forEach(function(track) {
      var qlabel = getTrackQualityLabel(track.quality);

      var featTag = track.collabArtist ? '<span class="feat-tag">feat. ' + track.collabArtist + '</span>' : '';

      html += '<div class="track-item" data-track="' + track.id + '">';
      html += '  <div class="track-info">';
      html += '    <div class="track-name">' + track.name + featTag + '</div>';
      html += '    <div class="track-meta">퀄리티 <span class="q-label q-' + qlabel + '">' + qlabel + '</span></div>';
      html += '  </div>';
      html += '  <div class="track-actions">';
      html += '    <span class="track-action-btn enhance-btn">강화(' + gs.enhanceCost + 'SP)</span>';
      html += '    <span class="track-action-btn release-btn">발매 →</span>';
      html += '  </div>';
      html += '</div>';
    });
    html += '</div>';
  }
  return html;
}

// Album view HTML
function renderAlbumViewHtml() {
  var html = '';
  var available = gs.tracks.filter(function(t) { return !t.released && !t.albumReleased; });
  var canMake = available.length >= CONFIG.ALBUM_MIN_TRACKS;

  html += '<div class="album-header">';
  html += '  <button class="new-album-btn' + (canMake ? '' : ' disabled') + '" id="newAlbumBtn">' +
          (canMake ? '+ 새 앨범 제작' : '미발매 트랙 5곡 이상 필요') + '</button>';
  html += '</div>';

  if (gs.albums.length === 0) {
    html += '<div class="albums-empty">아직 발매한 앨범이 없습니다.<br>트랙을 모아 첫 앨범을 만들어보세요!</div>';
  } else {
    html += '<div class="album-list">';
    var sorted = gs.albums.slice().reverse();
    sorted.forEach(function(alb) {
      var gradeClass = "g-" + alb.grade.replace("+", "plus");

      // Build type breakdown (revealed after release)
      var typeBreakdown = '';
      if (alb.typeCounts) {
        TRACK_TYPES.forEach(function(tt) {
          var c = alb.typeCounts[tt.id] || 0;
          if (c > 0) {
            typeBreakdown += '<span class="type-chip t-' + tt.id + '">' + tt.name + ' ' + c + '</span>';
          }
        });
      }

      html += '<div class="album-card">';
      html += '  <div class="album-grade-badge ' + gradeClass + '">' + alb.grade + '</div>';
      html += '  <div class="album-info">';
      html += '    <div class="album-name">' + alb.name + '</div>';
      html += '    <div class="album-meta">' + alb.trackCount + '곡<span class="album-rewards">+' + formatMoney(alb.moneyGain) + ' · FAME +' + alb.fameGain + '</span></div>';
      if (typeBreakdown) {
        html += '    <div class="album-types">' + typeBreakdown + '</div>';
      }
      html += '  </div>';
      html += '</div>';
    });
    html += '</div>';
  }
  return html;
}

// ── Album Modal ─────────────────────────────────────────────────────────────
// In-memory selection state (not persisted)
var albumModalSelection = [];

function openAlbumModal() {
  var modal = document.getElementById("albumModal");
  var listEl = document.getElementById("albumTrackList");
  albumModalSelection = [];

  var available = gs.tracks.filter(function(t) { return !t.released && !t.albumReleased; });
  if (available.length < CONFIG.ALBUM_MIN_TRACKS) {
    showToast("미발매 트랙이 " + CONFIG.ALBUM_MIN_TRACKS + "곡 이상 필요합니다", true);
    return;
  }

  var html = '';
  available.slice().reverse().forEach(function(t) {
    var qlabel = getTrackQualityLabel(t.quality);
    var featTag = t.collabArtist ? '<span class="feat-tag">feat. ' + t.collabArtist + '</span>' : '';
    html += '<div class="album-track-row" data-album-track="' + t.id + '">';
    html += '  <div class="album-track-check"></div>';
    html += '  <div class="album-track-info">';
    html += '    <div class="album-track-name">' + t.name + featTag + '</div>';
    html += '    <div class="album-track-meta">퀄리티 ' + qlabel + '</div>';
    html += '  </div>';
    html += '</div>';
  });

  listEl.innerHTML = html;
  updateAlbumModalSummary();
  modal.classList.remove("hidden");
}

function closeAlbumModal() {
  document.getElementById("albumModal").classList.add("hidden");
  albumModalSelection = [];
}

function toggleAlbumTrackSelection(trackId) {
  var idx = albumModalSelection.indexOf(trackId);
  if (idx !== -1) {
    albumModalSelection.splice(idx, 1);
  } else {
    if (albumModalSelection.length >= CONFIG.ALBUM_MAX_TRACKS) {
      showToast("최대 " + CONFIG.ALBUM_MAX_TRACKS + "곡까지 선택 가능", true);
      return;
    }
    albumModalSelection.push(trackId);
  }

  // Toggle visual state
  var row = document.querySelector('[data-album-track="' + trackId + '"]');
  if (row) {
    if (albumModalSelection.indexOf(trackId) !== -1) {
      row.classList.add("selected");
      row.querySelector(".album-track-check").textContent = "✓";
    } else {
      row.classList.remove("selected");
      row.querySelector(".album-track-check").textContent = "";
    }
  }

  updateAlbumModalSummary();
}

function updateAlbumModalSummary() {
  var countEl = document.getElementById("albumSummaryCount");
  var gradeEl = document.getElementById("albumSummaryGrade");
  var barEl = document.getElementById("albumSummaryBar");
  var confirmBtn = document.getElementById("albumConfirmBtn");

  var n = albumModalSelection.length;
  countEl.textContent = n + " / " + CONFIG.ALBUM_MAX_TRACKS;

  // Hide grade preview & type bar — player discovers type after release
  if (n < CONFIG.ALBUM_MIN_TRACKS) {
    gradeEl.textContent = "???";
    gradeEl.style.color = "#3a2e55";
    confirmBtn.disabled = true;
  } else {
    gradeEl.textContent = "???";
    gradeEl.style.color = "#7a6499";
    confirmBtn.disabled = false;
  }
  barEl.innerHTML = '';
}

// ── Render all top-level stats ───────────────────────────────────────────────
function renderAll() {
  renderMoney();
  renderStats();
  renderVibe();
  if (gs.producerName) {
    document.getElementById("producerName").textContent = gs.producerName;
  }
}

// ── Stage rendering ─────────────────────────────────────────────────────────
// Applies the visual theme for gs.currentStage instantly — no animation.
// Used on game load to restore the saved stage without a fade effect.
function renderStage() {
  var stage = STAGES.find(function(s) { return s.id === gs.currentStage; }) || STAGES[0];

  var game = document.getElementById("game");
  game.style.background = stage.gradient;

  // Header
  document.getElementById("producerTitle").textContent = stage.title;

  var badge = document.getElementById("stageBadge");
  badge.style.setProperty("--stage-accent", stage.accent);

  document.getElementById("stageBadgeText").textContent =
    "STAGE " + stage.id + " · " + stage.name;

  var iconEl = document.getElementById("stageBadgeIcon");
  if (iconEl) iconEl.textContent = stage.icon;
}

// ── Stage advance animation ─────────────────────────────────────────────────
// Crossfades the background gradient, pulses the badge, and shows a
// restrained modal-toast. Called from checkStageAdvance() in main.js
// when the player levels up.
function playStageAdvanceAnimation(newStageId) {
  var stage = STAGES.find(function(s) { return s.id === newStageId; });
  if (!stage) return;

  var game = document.getElementById("game");
  var layer = document.getElementById("stageBgLayer");

  // 1) Crossfade background via dedicated overlay layer
  layer.style.setProperty("--stage-next-bg", stage.gradient);
  // Force reflow so the transition actually runs from 0 → 1
  // eslint-disable-next-line no-unused-expressions
  layer.offsetHeight;
  layer.style.setProperty("--stage-fade", "1");

  // 2) After the crossfade, swap the real .game background and reset the overlay
  setTimeout(function() {
    game.style.background = stage.gradient;
    layer.style.setProperty("--stage-fade", "0");
  }, 1200);

  // 3) Update header immediately (text fades via CSS transition on .producer-title)
  document.getElementById("producerTitle").textContent = stage.title;
  document.getElementById("producerTitle").style.color = stage.accent;

  var badge = document.getElementById("stageBadge");
  badge.style.setProperty("--stage-accent", stage.accent);
  document.getElementById("stageBadgeText").textContent =
    "STAGE " + stage.id + " · " + stage.name;

  var iconEl = document.getElementById("stageBadgeIcon");
  if (iconEl) iconEl.textContent = stage.icon;

  // 4) Pulse the badge
  badge.classList.remove("stage-advancing");
  // Force reflow so re-adding the class restarts the animation
  // eslint-disable-next-line no-unused-expressions
  badge.offsetWidth;
  badge.classList.add("stage-advancing");
  setTimeout(function() {
    badge.classList.remove("stage-advancing");
  }, 1900);

  // 5) Show restrained stage-toast (editorial style)
  showStageToast(stage);
}

// ── Stage toast (custom, separate from showToast) ───────────────────────────
function showStageToast(stage) {
  var existing = document.querySelector(".stage-toast");
  if (existing) existing.parentNode.removeChild(existing);

  var toast = document.createElement("div");
  toast.className = "stage-toast";
  toast.style.setProperty("--stage-accent", stage.accent);

  toast.innerHTML =
    '<div class="stage-toast-icon">' + stage.icon + '</div>' +
    '<div class="stage-toast-kicker">New Era · Stage ' + stage.id + '</div>' +
    '<div class="stage-toast-name">' + stage.name + '</div>' +
    '<div class="stage-toast-divider"></div>' +
    '<div class="stage-toast-title">' + stage.title + '</div>';

  document.getElementById("game").appendChild(toast);

  requestAnimationFrame(function() {
    toast.classList.add("visible");
  });

  setTimeout(function() {
    toast.classList.remove("visible");
    setTimeout(function() {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 500);
  }, 2800);
}

// ── Pet Section Rendering ──────────────────────────────────────────────────
function petImgSrc(petDef, stage) {
  return "assets/pets/" + petDef.imgPrefix + "_" + (stage + 1) + ".webp";
}

function renderPetSectionHtml() {
  var html = '';
  html += '<div class="section-label" style="margin-top:14px;">🐾 펫 <span class="pet-resource-chip">💊 ' + gs.feed + '</span> <span class="pet-resource-chip">💎 ' + gs.evolutionStones + '</span></div>';

  // Active pet card
  if (gs.activePetId) {
    var active = gs.ownedPets.find(function(p) { return p.id === gs.activePetId; });
    var def = PETS.find(function(p) { return p.id === gs.activePetId; });
    if (active && def) {
      var stageDef = def.stages[active.stage];
      var lvBonus = 1 + (active.level - 1) * 0.1;
      var effectText = describePetEffectUi(active);

      html += '<div class="pet-active-card">';
      html += '  <img class="pet-img" src="' + petImgSrc(def, active.stage) + '" alt="' + stageDef.name + '"/>';
      html += '  <div class="pet-info">';
      html += '    <div class="pet-name">' + stageDef.name + '</div>';
      html += '    <div class="pet-level">Lv ' + active.level + (def.id === "mu" ? " · 전설" : " / 10") + '</div>';
      html += '    <div class="pet-effect">' + effectText + '</div>';
      html += '  </div>';
      html += '</div>';

      // Action buttons (skip for Mu)
      if (def.id !== "mu") {
        html += '<div class="pet-actions">';
        if (active.level < 10) {
          var lvCost = { money: 1000000 * active.level * (active.stage + 1), feed: 3 * active.level };
          var canEnh = gs.money >= lvCost.money && gs.feed >= lvCost.feed;
          html += '  <button class="pet-btn pet-btn-enhance' + (canEnh ? '' : ' disabled') + '" data-pet-enhance="' + def.id + '">';
          html += '    강화 Lv ' + (active.level + 1) + '<br><span class="pet-btn-cost">' + formatMoney(lvCost.money) + ' + 💊 ' + lvCost.feed + '</span>';
          html += '  </button>';
        } else if (active.stage < def.stages.length - 1) {
          var evCost = PET_EVOLVE_COSTS[active.stage];
          var canEvo = gs.money >= evCost.money && gs.feed >= evCost.feed && gs.evolutionStones >= evCost.stones;
          html += '  <button class="pet-btn pet-btn-evolve' + (canEvo ? '' : ' disabled') + '" data-pet-evolve="' + def.id + '">';
          html += '    ✨ 진화<br><span class="pet-btn-cost">' + formatMoney(evCost.money) + ' + 💊 ' + evCost.feed + ' + 💎 ' + evCost.stones + '</span>';
          html += '  </button>';
        } else {
          html += '  <div class="pet-maxed">최종 진화 완료</div>';
        }
        html += '</div>';
      }
    }
  } else {
    html += '<div class="pet-empty">아직 펫이 없습니다. SHOP에서 구매하세요.</div>';
  }

  // Owned pets grid (for swapping)
  if ((gs.ownedPets || []).length > 1) {
    html += '<div class="pet-swap-label">보유 펫 (탭해서 교체)</div>';
    html += '<div class="pet-swap-row">';
    gs.ownedPets.forEach(function(owned) {
      var def = PETS.find(function(p) { return p.id === owned.id; });
      if (!def) return;
      var isActive = owned.id === gs.activePetId;
      html += '<div class="pet-swap-cell' + (isActive ? ' active' : '') + '" data-pet-swap="' + owned.id + '">';
      html += '  <img class="pet-swap-img" src="' + petImgSrc(def, owned.stage) + '"/>';
      html += '  <div class="pet-swap-lv">Lv ' + owned.level + '</div>';
      html += '</div>';
    });
    html += '</div>';
  }

  return html;
}

function describePetEffectUi(ownedPet) {
  var def = PETS.find(function(p) { return p.id === ownedPet.id; });
  if (!def) return "";
  var stageDef = def.stages[ownedPet.stage];
  var lvBonus = 1 + (ownedPet.level - 1) * 0.1;
  var parts = [];
  if (stageDef.baseClickMult)    parts.push("클릭 ×" + (stageDef.baseClickMult * lvBonus).toFixed(2));
  if (stageDef.baseIdleMult)     parts.push("자동 ×" + (stageDef.baseIdleMult * lvBonus).toFixed(2));
  if (stageDef.baseFameMult)     parts.push("Fame ×" + (stageDef.baseFameMult * lvBonus).toFixed(2));
  if (stageDef.baseAllMult)      parts.push("전체 ×" + stageDef.baseAllMult.toFixed(1));
  if (stageDef.baseTrackBonus)   parts.push("퀄리티 +" + Math.floor(stageDef.baseTrackBonus * lvBonus));
  if (stageDef.baseReleaseBonus) parts.push("발매 +" + Math.floor(stageDef.baseReleaseBonus * lvBonus * 100) + "%");
  return parts.join(" · ");
}

// ── SHOP Tab: Pet & Feed Section ────────────────────────────────────────────
function renderPetShopHtml() {
  if (gs.fame < CONFIG.PET_UNLOCK_FAME) return '';

  var html = '<div class="section-label" style="margin-top:14px;">🐾 펫 / 사료</div>';

  // Feed pack — price scales with purchase count
  var feedPrice = currentFeedPackPrice();
  var canBuyFeed = gs.money >= feedPrice;
  html += '<div class="action-item" id="buyFeedPackBtn">';
  html += '  <div class="action-icon">💊</div>';
  html += '  <div class="action-body">';
  html += '    <div class="action-name">사료 팩 (×' + CONFIG.FEED_PACK_SIZE + ')</div>';
  html += '    <div class="action-desc">구매 ' + (gs.feedPacksBought || 0) + '회 · 살수록 비싸짐</div>';
  html += '  </div>';
  html += '  <div class="action-cost' + (canBuyFeed ? ' affordable' : '') + '">' + formatMoney(feedPrice) + '</div>';
  html += '</div>';

  // Pet purchase items
  PETS.forEach(function(def) {
    var owned = (gs.ownedPets || []).some(function(p) { return p.id === def.id; });
    if (owned) return;

    var canBuy = gs.money >= def.buyPrice;
    var stonesOk = !def.stonesRequired || gs.evolutionStones >= def.stonesRequired;
    var affordable = canBuy && stonesOk;
    var costLabel = formatMoney(def.buyPrice);
    if (def.stonesRequired) costLabel += ' + 💎 ' + def.stonesRequired;

    var isLegend = def.id === "mu";

    html += '<div class="action-item pet-shop-item' + (isLegend ? ' legend' : '') + '" data-pet-buy="' + def.id + '">';
    html += '  <img class="pet-shop-img" src="' + petImgSrc(def, 0) + '"/>';
    html += '  <div class="action-body">';
    html += '    <div class="action-name">' + def.stages[0].name + (isLegend ? ' ⭐' : '') + '</div>';
    html += '    <div class="action-desc">' + describeBasePetEffect(def) + '</div>';
    html += '  </div>';
    html += '  <div class="action-cost' + (affordable ? ' affordable' : '') + '">' + costLabel + '</div>';
    html += '</div>';
  });

  return html;
}

function describeBasePetEffect(def) {
  var s = def.stages[0];
  var parts = [];
  if (s.baseClickMult)    parts.push("클릭 ×" + s.baseClickMult);
  if (s.baseIdleMult)     parts.push("자동 ×" + s.baseIdleMult);
  if (s.baseFameMult)     parts.push("Fame ×" + s.baseFameMult);
  if (s.baseAllMult)      parts.push("전체 ×" + s.baseAllMult);
  if (s.baseTrackBonus)   parts.push("퀄리티 +" + s.baseTrackBonus);
  if (s.baseReleaseBonus) parts.push("발매 +" + Math.floor(s.baseReleaseBonus * 100) + "%");
  return parts.join(" · ");
}

// ── Collab Section Rendering ───────────────────────────────────────────────
function renderCollabSectionHtml() {
  var html = '';
  html += '<div class="section-label" style="margin-top:14px;">🎤 콜라보</div>';

  // Group by tier for visual separation
  var tiers = ["rising", "pro", "icon"];
  tiers.forEach(function(tier) {
    var artists = COLLAB_ARTISTS.filter(function(a) { return a.tier === tier; });
    if (artists.length === 0) return;

    html += '<div class="collab-grid">';
    artists.forEach(function(artist) {
      var cooldownMs = (gs.collabCooldowns || {})[artist.id] || 0;
      var remaining = Math.max(0, cooldownMs - Date.now());
      var onCooldown = remaining > 0;
      var canAfford = gs.money >= artist.cost;

      var typeLabel = artist.type
        ? (TRACK_TYPES.find(function(t) { return t.id === artist.type; }) || {}).name || ""
        : "CHOOSE";

      var cls = "collab-card tier-" + tier;
      if (onCooldown) cls += " collab-cooldown";
      if (!canAfford && !onCooldown) cls += " disabled";

      html += '<div class="' + cls + '" data-collab-id="' + artist.id + '">';
      html += '  <div class="collab-name">' + artist.name + '</div>';
      html += '  <div class="collab-meta"><span class="type-chip t-' + (artist.type || 'electronic') + '">' + typeLabel + '</span> 퀄리티 +' + artist.baseQuality + '</div>';
      if (onCooldown) {
        html += '  <div class="collab-cost"><span data-collab-cooldown="' + artist.id + '">' + formatCooldown(remaining) + '</span></div>';
      } else {
        html += '  <div class="collab-cost' + (canAfford ? ' affordable' : '') + '">' + formatMoney(artist.cost) + '</div>';
      }
      html += '</div>';
    });
    html += '</div>';
  });

  return html;
}
