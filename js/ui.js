"use strict";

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
  var html = '';

  var canAffordTrack = gs.money >= gs.trackCost;
  html += '<div class="tracks-header">';
  html += '  <button class="make-track-btn' + (canAffordTrack ? '' : ' disabled') + '" id="makeTrackBtn">🎵 새 트랙 제작 <span style="font-size:11px;opacity:0.7;">(' + formatMoney(gs.trackCost) + ')</span></button>';
  html += '</div>';

  if (gs.tracks.length === 0) {
    html += '<div class="tracks-empty">아직 트랙이 없습니다.<br>첫 트랙을 만들어보세요!</div>';
  } else {
    html += '<div class="track-list">';
    // Show newest first
    var sorted = gs.tracks.slice().reverse();
    sorted.forEach(function(track) {
      var qlabel = getTrackQualityLabel(track.quality);
      var released = track.released;

      html += '<div class="track-item" data-track="' + track.id + '">';
      html += '  <div class="track-info">';
      html += '    <div class="track-name">' + track.name + '</div>';
      html += '    <div class="track-meta">' + track.genre + ' · 퀄리티 <span class="q-label q-' + qlabel + '">' + qlabel + '</span></div>';
      html += '  </div>';
      html += '  <div class="track-actions">';
      if (released) {
        html += '    <span class="track-released-badge">발매됨</span>';
      } else {
        html += '    <span class="track-action-btn enhance-btn">강화(' + gs.enhanceCost + 'SP)</span>';
        html += '    <span class="track-action-btn release-btn">발매 →</span>';
      }
      html += '  </div>';
      html += '</div>';
    });
    html += '</div>';
  }

  el.innerHTML = html;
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
