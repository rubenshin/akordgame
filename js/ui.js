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
}

function renderVibe() {
  var pct = Math.min(100, (gs.vibe / CONFIG.VIBE_MAX) * 100);
  document.getElementById("vibeFill").style.width = pct + "%";
  document.getElementById("vibeVal").textContent = Math.floor(gs.vibe) + "/" + CONFIG.VIBE_MAX;

  var badge = document.getElementById("feverBadge");
  if (gs.fever) {
    badge.classList.add("active");
  } else {
    badge.classList.remove("active");
  }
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
  var canAffordTrack = gs.money >= gs.trackCost;
  html += '<div class="tracks-header">';
  html += '  <button class="make-track-btn' + (canAffordTrack ? '' : ' disabled') + '" id="makeTrackBtn">🎵 새 트랙 제작 <span style="font-size:11px;opacity:0.7;">(' + formatMoney(gs.trackCost) + ')</span></button>';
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

      html += '<div class="track-item" data-track="' + track.id + '">';
      html += '  <div class="track-info">';
      html += '    <div class="track-name">' + track.name + '</div>';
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
    html += '<div class="album-track-row" data-album-track="' + t.id + '">';
    html += '  <div class="album-track-check"></div>';
    html += '  <div class="album-track-info">';
    html += '    <div class="album-track-name">' + t.name + '</div>';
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
