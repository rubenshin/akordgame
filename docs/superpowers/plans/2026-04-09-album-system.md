# 앨범 시스템 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** TRACKS 탭에 앨범 모드를 추가해, 5~10곡을 묶어 발매하면 타입 통일성에 따라 등급이 결정되는 시스템을 구현한다 (Fame 30 해금).

**Architecture:** 기존 track 구조에 `type` 필드 추가. 등급 계산은 순수 함수로 분리. UI는 TRACKS 탭 상단 토글 + 앨범 전용 모달. 상태는 `gs.albums` 배열로 관리.

**Tech Stack:** Vanilla JS, CSS — 기존 패턴 유지 (`var`, IIFE, DOM 조작)

---

## File Map

| 파일 | 변경 | 역할 |
|------|------|------|
| `js/config.js` | Modify | TRACK_TYPES, GENRE_TO_TYPE, ALBUM_GRADES, 상수 추가 |
| `js/state.js` | Modify | `albums`, `nextAlbumId` 필드; track 마이그레이션 |
| `js/main.js` | Modify | `makeTrack()` type 할당; `computeAlbumGrade()`, `createAlbum()`, 앨범 모달 이벤트 |
| `js/ui.js` | Modify | `renderTracksTab()` 토글화; `renderAlbumView()`, `openAlbumModal()`, `updateAlbumModalSummary()` |
| `index.html` | Modify | 앨범 모달 구조 추가 |
| `css/style.css` | Modify | 토글, 타입 뱃지, 앨범 카드, 모달 스타일 |

---

### Task 1: config.js 상수 추가

**Files:**
- Modify: `js/config.js` (CONFIG 객체 끝 + SHOP_ITEMS 이전)

- [ ] **Step 1: CONFIG 객체에 상수 추가**

`js/config.js`에서 `NAME_FREE_CHANGES: 1,` 줄 다음, `};` 전에 추가:

```js
  ALBUM_UNLOCK_FAME: 30,
  ALBUM_MIN_TRACKS: 5,
  ALBUM_MAX_TRACKS: 10,
  ALBUM_BASE_MONEY: 10000,
```

- [ ] **Step 2: STAGES 배열 다음에 TRACK_TYPES 등 추가**

STAGES 배열 끝(`];`) 다음 줄에 추가:

```js

// ── Album System ──────────────────────────────────────────────────────────
const TRACK_TYPES = [
  { id: "hiphop",     name: "HIP-HOP",    color: "#e898bf" },
  { id: "rnb",        name: "R&B",        color: "#a78bca" },
  { id: "pop",        name: "POP",        color: "#f0a030" },
  { id: "electronic", name: "ELECTRONIC", color: "#8ac4e8" },
];

// Maps existing flavor genres → 4 mechanic types
const GENRE_TO_TYPE = {
  "Hip-hop":  "hiphop",
  "Trap":     "hiphop",
  "Funk":     "hiphop",
  "R&B":      "rnb",
  "Soul":     "rnb",
  "Neo-Soul": "rnb",
  "Jazz":     "rnb",
  "Pop":      "pop",
  "Lo-fi":    "electronic",
  "Ambient":  "electronic",
};

// Album grade table. Grade ids mirror labels for easy display.
const ALBUM_GRADES = {
  SSS:  { label: "SSS", moneyMult: 50,  fameGain: 2000 },
  S:    { label: "S",   moneyMult: 20,  fameGain: 600 },
  "A+": { label: "A+",  moneyMult: 10,  fameGain: 300 },
  A:    { label: "A",   moneyMult: 6,   fameGain: 180 },
  "B+": { label: "B+",  moneyMult: 4,   fameGain: 100 },
  B:    { label: "B",   moneyMult: 2.5, fameGain: 60 },
  C:    { label: "C",   moneyMult: 1,   fameGain: 25 },
  E:    { label: "E",   moneyMult: 0.5, fameGain: 10 },
};
```

- [ ] **Step 3: 브라우저 콘솔 확인**

http://localhost:8080 새로고침 후 콘솔에서:
```js
TRACK_TYPES.length  // 4
GENRE_TO_TYPE["Jazz"]  // "rnb"
ALBUM_GRADES.SSS.fameGain  // 2000
CONFIG.ALBUM_MIN_TRACKS  // 5
```

- [ ] **Step 4: Commit**

```bash
git add js/config.js
git commit -m "feat(album): add track types, grade table, album constants"
```

---

### Task 2: state.js — albums 필드 추가 및 기존 트랙 마이그레이션

**Files:**
- Modify: `js/state.js` (`createDefaultState` + `loadGame`)

- [ ] **Step 1: createDefaultState에 앨범 필드 추가**

`js/state.js`의 `createDefaultState()` 안에서 `nextTrackId: 1,` 줄 다음에 추가:

```js
    albums: [],
    nextAlbumId: 1,
```

- [ ] **Step 2: loadGame 이후에 트랙 타입 마이그레이션 추가**

`loadGame()` 함수에서 `recalcBonuses();` 바로 전에 추가:

```js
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
```

- [ ] **Step 3: 콘솔 확인**

```js
gs.albums  // []
gs.nextAlbumId  // 1
// 기존 트랙이 있다면
gs.tracks[0].type  // "hiphop" | "rnb" | "pop" | "electronic"
```

- [ ] **Step 4: Commit**

```bash
git add js/state.js
git commit -m "feat(album): add albums state and migrate existing tracks to have type"
```

---

### Task 3: makeTrack에서 type 자동 할당

**Files:**
- Modify: `js/main.js` (`makeTrack` 함수 내)

- [ ] **Step 1: makeTrack에서 genre 결정 후 type 할당**

`js/main.js`의 `makeTrack()` 함수에서 기존 코드:

```js
  var track = {
    id: gs.nextTrackId++,
    name: name,
    genre: genre,
    quality: quality,
    released: false,
  };
```

다음으로 교체:

```js
  var track = {
    id: gs.nextTrackId++,
    name: name,
    genre: genre,
    type: GENRE_TO_TYPE[genre] || "electronic",
    quality: quality,
    released: false,
    albumReleased: false,
  };
```

- [ ] **Step 2: 브라우저 테스트**

새로고침 → TRACKS 탭 → 트랙 제작 → 콘솔에서 `gs.tracks[gs.tracks.length-1].type` 확인

- [ ] **Step 3: Commit**

```bash
git add js/main.js
git commit -m "feat(album): assign type field when creating a track"
```

---

### Task 4: computeAlbumGrade 순수 함수

**Files:**
- Modify: `js/main.js` (파일 끝에 함수 추가)

- [ ] **Step 1: 파일 끝에 computeAlbumGrade 추가**

`js/main.js` 파일 끝에 추가:

```js

// ── Album grade computation ─────────────────────────────────────────────────
// Pure function — takes an array of track objects (must have `type`)
// and returns an object { grade, dom, distinct, n, typeCounts }.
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

  // 1) Easter-egg / legendary: all tracks single type
  if (dom === n) {
    if (n === 10) return { grade: "SSS", dom: dom, distinct: distinct, n: n, typeCounts: counts };
    if (n === 9)  return { grade: "S",   dom: dom, distinct: distinct, n: n, typeCounts: counts };
    if (n === 8)  return { grade: "A+",  dom: dom, distinct: distinct, n: n, typeCounts: counts };
    if (n >= 6)   return { grade: "A",   dom: dom, distinct: distinct, n: n, typeCounts: counts };
    // n === 5
    return { grade: "B+", dom: dom, distinct: distinct, n: n, typeCounts: counts };
  }

  // 2) Diversity cap: n>=6 with 3+ distinct types → max B
  if (n >= 6 && distinct >= 3) {
    return { grade: "B", dom: dom, distinct: distinct, n: n, typeCounts: counts };
  }

  // 3) Standard ratio-based grades
  var grade;
  if (dom >= n - 1) {
    grade = "B+";
  } else if (dom >= n - 2) {
    grade = "B";
  } else if (dom >= Math.ceil(n / 2)) {
    grade = "C";
  } else {
    grade = "E";
  }

  return { grade: grade, dom: dom, distinct: distinct, n: n, typeCounts: counts };
}
```

- [ ] **Step 2: 콘솔에서 직접 테스트**

브라우저 콘솔에서:

```js
// 5곡 전부 hiphop → B+
computeAlbumGrade([
  {type:"hiphop"},{type:"hiphop"},{type:"hiphop"},{type:"hiphop"},{type:"hiphop"}
]).grade  // "B+"

// 10곡 전부 hiphop → SSS
var t = []; for (var i=0;i<10;i++) t.push({type:"hiphop"});
computeAlbumGrade(t).grade  // "SSS"

// 6곡, 3타입 섞음 → B (diversity cap)
computeAlbumGrade([
  {type:"hiphop"},{type:"hiphop"},{type:"rnb"},{type:"rnb"},{type:"pop"},{type:"pop"}
]).grade  // "B"

// 5곡, 3-2 → B
computeAlbumGrade([
  {type:"hiphop"},{type:"hiphop"},{type:"hiphop"},{type:"rnb"},{type:"rnb"}
]).grade  // "B"

// 5곡, 3-1-1 → C
computeAlbumGrade([
  {type:"hiphop"},{type:"hiphop"},{type:"hiphop"},{type:"rnb"},{type:"pop"}
]).grade  // "C"

// 6곡 전부 같은 타입 → A
var t2 = []; for (var i=0;i<6;i++) t2.push({type:"rnb"});
computeAlbumGrade(t2).grade  // "A"
```

- [ ] **Step 3: Commit**

```bash
git add js/main.js
git commit -m "feat(album): computeAlbumGrade pure function for grading"
```

---

### Task 5: createAlbum 함수

**Files:**
- Modify: `js/main.js` (파일 끝에 추가)

- [ ] **Step 1: createAlbum 함수 추가**

`js/main.js` 파일 끝(computeAlbumGrade 다음)에 추가:

```js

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
  var fameGain = gradeInfo.fameGain;

  // Generate album name from the existing name pool
  var adj  = TRACK_NAMES.adjectives[Math.floor(Math.random() * TRACK_NAMES.adjectives.length)];
  var noun = TRACK_NAMES.nouns[Math.floor(Math.random() * TRACK_NAMES.nouns.length)];

  var album = {
    id: gs.nextAlbumId++,
    name: adj + " " + noun,
    trackIds: selected.map(function(t) { return t.id; }),
    trackCount: result.n,
    dom: result.dom,
    distinct: result.distinct,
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

  showToast("💿 [" + album.grade + "] " + album.name + " 발매! +" + formatMoney(moneyGain) + ", FAME +" + fameGain);

  renderAll();
  renderCurrentTab();
  checkStageAdvance();
  saveGame();
  return album;
}
```

- [ ] **Step 2: 콘솔 테스트 (트랙 5개 이상 있어야 함)**

```js
// 미발매 트랙 ID 5개 골라서
var ids = gs.tracks.filter(function(t){return !t.released && !t.albumReleased;}).slice(0,5).map(function(t){return t.id;});
createAlbum(ids);
// → 토스트 나오고 gs.albums에 추가되고 돈/fame 증가 확인
gs.albums.length  // 1
```

- [ ] **Step 3: Commit**

```bash
git add js/main.js
git commit -m "feat(album): createAlbum function with rewards and track marking"
```

---

### Task 6: 앨범 모달 HTML 구조

**Files:**
- Modify: `index.html` (다른 모달과 같은 위치)

- [ ] **Step 1: 앨범 제작 모달 HTML 추가**

`index.html`에서 `<!-- Name Change Modal -->` 블록 다음, `</div>` (game div 닫기) 이전에 추가:

```html

  <!-- Album Creation Modal -->
  <div class="modal-overlay hidden" id="albumModal">
    <div class="modal-box modal-box-wide">
      <div class="modal-title">새 앨범 제작</div>
      <div class="album-modal-hint">5~10곡 선택 · 같은 타입을 모을수록 높은 등급</div>
      <div class="album-modal-list" id="albumTrackList"></div>
      <div class="album-modal-summary">
        <div class="album-summary-row">
          <div class="album-summary-count" id="albumSummaryCount">0 / 10</div>
          <div class="album-summary-grade" id="albumSummaryGrade">—</div>
        </div>
        <div class="album-summary-bar" id="albumSummaryBar"></div>
      </div>
      <div class="modal-buttons">
        <button class="modal-btn modal-btn-cancel" id="albumCancelBtn">취소</button>
        <button class="modal-btn modal-btn-confirm" id="albumConfirmBtn" disabled>발매</button>
      </div>
    </div>
  </div>
```

- [ ] **Step 2: Commit**

```bash
git add index.html
git commit -m "feat(album): album creation modal HTML structure"
```

---

### Task 7: 앨범/모달 CSS

**Files:**
- Modify: `css/style.css` (파일 끝)

- [ ] **Step 1: CSS 추가**

`css/style.css` 파일 끝에 추가:

```css

/* ── Tracks / Albums Sub-Toggle ── */
.tracks-toggle {
  display: flex;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(167, 139, 202, 0.12);
  border-radius: 10px;
  padding: 3px;
  margin-bottom: 12px;
  position: relative;
}

.tracks-toggle-btn {
  flex: 1;
  padding: 8px 12px;
  background: none;
  border: none;
  border-radius: 8px;
  color: #6a5a8a;
  font-family: 'Inter', sans-serif;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.1em;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.2s ease, color 0.2s ease;
}

.tracks-toggle-btn.active {
  background: rgba(167, 139, 202, 0.18);
  color: #e8dff4;
}

.tracks-toggle-btn.locked {
  opacity: 0.35;
  pointer-events: none;
}

/* ── Track Type Chip ── */
.type-chip {
  display: inline-block;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.1em;
  padding: 2px 6px;
  border-radius: 6px;
  margin-left: 6px;
  vertical-align: middle;
}

.type-chip.t-hiphop     { background: rgba(232,152,191,0.15); color: #e898bf; border: 1px solid rgba(232,152,191,0.3); }
.type-chip.t-rnb        { background: rgba(167,139,202,0.15); color: #a78bca; border: 1px solid rgba(167,139,202,0.3); }
.type-chip.t-pop        { background: rgba(240,160,48,0.15);  color: #f0a030; border: 1px solid rgba(240,160,48,0.3); }
.type-chip.t-electronic { background: rgba(138,196,232,0.15); color: #8ac4e8; border: 1px solid rgba(138,196,232,0.3); }

/* ── Album View ── */
.album-header {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 12px;
}

.new-album-btn {
  width: 100%;
  padding: 12px 16px;
  background: linear-gradient(135deg, rgba(232,152,191,0.2), rgba(167,139,202,0.1));
  border: 1px solid rgba(232,152,191,0.35);
  border-radius: 12px;
  color: #e8dff4;
  font-family: 'Inter', sans-serif;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s ease;
}

.new-album-btn:active {
  background: rgba(232,152,191,0.3);
}

.new-album-btn.disabled {
  opacity: 0.35;
  pointer-events: none;
}

.albums-empty,
.albums-locked {
  text-align: center;
  padding: 30px 10px;
  font-size: 12px;
  color: #5a4a77;
  line-height: 1.7;
}

.album-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.album-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(167,139,202,0.15);
}

.album-grade-badge {
  min-width: 44px;
  padding: 8px 0;
  text-align: center;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.04em;
  background: rgba(255,255,255,0.05);
  flex-shrink: 0;
}

.album-grade-badge.g-SSS {
  background: linear-gradient(135deg, #d4b05a, #f0dda0, #d4b05a);
  color: #1a0f00;
  animation: sssShine 2s ease-in-out infinite alternate;
}
.album-grade-badge.g-S   { background: rgba(240,160,48,0.2);  color: #f0a030; border: 1px solid rgba(240,160,48,0.4); }
.album-grade-badge.g-Aplus,
.album-grade-badge.g-A   { background: rgba(232,152,191,0.2); color: #e898bf; border: 1px solid rgba(232,152,191,0.4); }
.album-grade-badge.g-Bplus { background: rgba(168,232,138,0.2); color: #a8e88a; border: 1px solid rgba(168,232,138,0.4); }
.album-grade-badge.g-B   { background: rgba(138,196,232,0.2); color: #8ac4e8; border: 1px solid rgba(138,196,232,0.4); }
.album-grade-badge.g-C   { background: rgba(167,139,202,0.2); color: #a78bca; border: 1px solid rgba(167,139,202,0.4); }
.album-grade-badge.g-E   { background: rgba(136,136,136,0.15); color: #999; border: 1px solid rgba(136,136,136,0.3); }

@keyframes sssShine {
  0%   { box-shadow: 0 0 8px rgba(240,221,160,0.4); }
  100% { box-shadow: 0 0 24px rgba(240,221,160,0.9), 0 0 40px rgba(212,176,90,0.4); }
}

.album-info {
  flex: 1;
  min-width: 0;
}

.album-name {
  font-size: 13px;
  font-weight: 600;
  color: #e8dff4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.album-meta {
  font-size: 10px;
  color: #6a5a8a;
  margin-top: 2px;
}

.album-meta .album-rewards {
  color: #a8e88a;
  margin-left: 6px;
}

/* ── Album Creation Modal ── */
.modal-box-wide {
  max-width: 360px;
}

.album-modal-hint {
  font-size: 11px;
  color: #7a6499;
  text-align: center;
  margin-top: -4px;
}

.album-modal-list {
  max-height: 260px;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 4px 2px;
}

.album-modal-list::-webkit-scrollbar {
  display: none;
}

.album-track-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 10px;
  background: rgba(255,255,255,0.025);
  border: 1px solid rgba(167,139,202,0.1);
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.album-track-row.selected {
  background: rgba(167,139,202,0.15);
  border-color: rgba(167,139,202,0.45);
}

.album-track-check {
  width: 14px;
  height: 14px;
  border: 1.5px solid rgba(167,139,202,0.5);
  border-radius: 4px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  color: #e8dff4;
}

.album-track-row.selected .album-track-check {
  background: #a78bca;
  border-color: #a78bca;
}

.album-track-info {
  flex: 1;
  min-width: 0;
}

.album-track-name {
  font-size: 12px;
  font-weight: 600;
  color: #e8dff4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.album-track-meta {
  font-size: 9px;
  color: #6a5a8a;
  margin-top: 2px;
}

.album-modal-summary {
  border-top: 1px solid rgba(167,139,202,0.12);
  padding-top: 12px;
  margin-top: 4px;
}

.album-summary-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.album-summary-count {
  font-size: 11px;
  font-weight: 600;
  color: #7a6499;
  letter-spacing: 0.08em;
}

.album-summary-grade {
  font-size: 20px;
  font-weight: 800;
  color: #e8dff4;
  letter-spacing: 0.04em;
}

.album-summary-bar {
  display: flex;
  height: 8px;
  border-radius: 4px;
  overflow: hidden;
  background: rgba(255,255,255,0.04);
}

.album-summary-bar > span {
  display: block;
  height: 100%;
  transition: width 0.2s ease;
}

.album-bar-hiphop     { background: #e898bf; }
.album-bar-rnb        { background: #a78bca; }
.album-bar-pop        { background: #f0a030; }
.album-bar-electronic { background: #8ac4e8; }
```

- [ ] **Step 2: Commit**

```bash
git add css/style.css
git commit -m "feat(album): styles for toggle, type chips, album cards and creation modal"
```

---

### Task 8: renderTracksTab 토글 + 앨범 뷰

**Files:**
- Modify: `js/ui.js` (`renderTracksTab` 수정 + 신규 함수)

- [ ] **Step 1: ui.js 상단(파일 최상단 근처)에 탭 내 서브 상태 변수 추가**

`js/ui.js`의 `"use strict";` 줄 바로 다음에 추가:

```js

// Sub-state for TRACKS tab (tracks | albums)
var tracksSubView = "tracks";
```

- [ ] **Step 2: 기존 renderTracksTab 교체**

`js/ui.js`의 `function renderTracksTab() { ... }` 전체를 다음으로 교체:

```js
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
      var typeInfo = TRACK_TYPES.find(function(tt) { return tt.id === track.type; });
      var typeName = typeInfo ? typeInfo.name : "";

      html += '<div class="track-item" data-track="' + track.id + '">';
      html += '  <div class="track-info">';
      html += '    <div class="track-name">' + track.name + '<span class="type-chip t-' + track.type + '">' + typeName + '</span></div>';
      html += '    <div class="track-meta">' + track.genre + ' · 퀄리티 <span class="q-label q-' + qlabel + '">' + qlabel + '</span></div>';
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
      html += '<div class="album-card">';
      html += '  <div class="album-grade-badge ' + gradeClass + '">' + alb.grade + '</div>';
      html += '  <div class="album-info">';
      html += '    <div class="album-name">' + alb.name + '</div>';
      html += '    <div class="album-meta">' + alb.trackCount + '곡<span class="album-rewards">+' + formatMoney(alb.moneyGain) + ' · FAME +' + alb.fameGain + '</span></div>';
      html += '  </div>';
      html += '</div>';
    });
    html += '</div>';
  }
  return html;
}
```

- [ ] **Step 3: 브라우저 테스트**

새로고침 → TRACKS 탭 확인:
- 상단 토글 [트랙] [앨범] 보임
- Fame < 30 이면 [앨범]에 🔒 표시, 클릭해도 잠금 메시지
- 기존 트랙에 타입 칩 (HIP-HOP, R&B 등) 표시됨

- [ ] **Step 4: Commit**

```bash
git add js/ui.js
git commit -m "feat(album): TRACKS tab toggle between tracks and albums view"
```

---

### Task 9: 앨범 모달 로직 (열기/닫기/상태 업데이트)

**Files:**
- Modify: `js/ui.js` (renderAlbumViewHtml 다음에 추가)
- Modify: `js/main.js` (이벤트 바인딩 + 핸들러)

- [ ] **Step 1: ui.js에 모달 렌더 + 요약 업데이트 함수 추가**

`js/ui.js`의 `renderAlbumViewHtml` 다음에 추가:

```js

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
    var typeInfo = TRACK_TYPES.find(function(tt) { return tt.id === t.type; });
    var typeName = typeInfo ? typeInfo.name : "";
    var qlabel = getTrackQualityLabel(t.quality);
    html += '<div class="album-track-row" data-album-track="' + t.id + '">';
    html += '  <div class="album-track-check"></div>';
    html += '  <div class="album-track-info">';
    html += '    <div class="album-track-name">' + t.name + '<span class="type-chip t-' + t.type + '">' + typeName + '</span></div>';
    html += '    <div class="album-track-meta">' + t.genre + ' · 퀄리티 ' + qlabel + '</div>';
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

  if (n < CONFIG.ALBUM_MIN_TRACKS) {
    gradeEl.textContent = "—";
    gradeEl.style.color = "#5a4a77";
    confirmBtn.disabled = true;
    barEl.innerHTML = '';
    return;
  }

  var selectedTracks = gs.tracks.filter(function(t) {
    return albumModalSelection.indexOf(t.id) !== -1;
  });
  var result = computeAlbumGrade(selectedTracks);
  gradeEl.textContent = result.grade || "—";

  var gradeColors = {
    "SSS": "#f0dda0",
    "S":   "#f0a030",
    "A+":  "#e898bf",
    "A":   "#e898bf",
    "B+":  "#a8e88a",
    "B":   "#8ac4e8",
    "C":   "#a78bca",
    "E":   "#888",
  };
  gradeEl.style.color = gradeColors[result.grade] || "#e8dff4";

  // Build bar segments for each type
  var barHtml = '';
  TRACK_TYPES.forEach(function(tt) {
    var count = result.typeCounts[tt.id] || 0;
    if (count > 0) {
      var pct = (count / n) * 100;
      barHtml += '<span class="album-bar-' + tt.id + '" style="width:' + pct + '%"></span>';
    }
  });
  barEl.innerHTML = barHtml;

  confirmBtn.disabled = false;
}
```

- [ ] **Step 2: main.js에 이벤트 바인딩 추가**

`js/main.js`의 `DOMContentLoaded` 핸들러에서 `// Settings & name change` 블록 뒤, `// ── Intervals ──` 전에 추가:

```js
  // Album modal
  document.getElementById("albumCancelBtn").addEventListener("click", closeAlbumModal);
  document.getElementById("albumConfirmBtn").addEventListener("click", confirmAlbumCreation);
  document.getElementById("albumTrackList").addEventListener("click", function(e) {
    var row = e.target.closest("[data-album-track]");
    if (row) {
      toggleAlbumTrackSelection(parseInt(row.dataset.albumTrack, 10));
    }
  });
```

- [ ] **Step 3: main.js의 onPanelClick에 토글 + 새 앨범 버튼 처리 추가**

`js/main.js`의 `function onPanelClick(e) {` 안, 가장 위에 추가 (다른 체크 이전):

```js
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
```

- [ ] **Step 4: main.js 파일 끝에 confirmAlbumCreation 추가**

```js

// ── Album creation confirmation ─────────────────────────────────────────────
function confirmAlbumCreation() {
  if (albumModalSelection.length < CONFIG.ALBUM_MIN_TRACKS) return;
  var album = createAlbum(albumModalSelection.slice());
  if (album) {
    closeAlbumModal();
  }
}
```

- [ ] **Step 5: 브라우저 E2E 테스트**

1. `localStorage.clear()` → 새로고침 → 이름 입력 → 게임 시작
2. 콘솔에서 트랙 5개 이상 생성: `for (var i=0; i<6; i++) makeTrack();`
3. 콘솔: `gs.fame = 30; renderAll();` → 앨범 토글 해금
4. TRACKS 탭 → [앨범] 클릭 → 앨범 뷰
5. "+ 새 앨범 제작" 클릭 → 모달 열림, 트랙 리스트 보임
6. 트랙 체크 → 하단 요약 바 업데이트, 예상 등급 실시간 변화
7. 5곡 이상 선택 → 발매 버튼 활성화 → 클릭 → 모달 닫히고 앨범 카드 생성, 돈/fame 증가
8. 발매된 트랙은 [트랙] 뷰에서 사라짐 확인

- [ ] **Step 6: Commit**

```bash
git add js/ui.js js/main.js
git commit -m "feat(album): album modal open/close, selection logic, and confirmation"
```

---

### Task 10: 최종 통합 테스트 & 에지 케이스 확인

**Files:** (verification only)

- [ ] **Step 1: 이스터에그 테스트**

콘솔에서:
```js
// 10곡 전부 HIP-HOP 강제 생성
for (var i=0; i<10; i++) {
  var t = {
    id: gs.nextTrackId++,
    name: "테스트 " + i,
    genre: "Hip-hop",
    type: "hiphop",
    quality: 20,
    released: false,
    albumReleased: false,
  };
  gs.tracks.push(t);
}
renderCurrentTab();
```
→ 앨범 모달에서 10곡 전부 선택 → 등급이 **SSS** 표시되는지 확인 → 발매 → Fame 2000 획득, 앨범 카드 골드 애니메이션

- [ ] **Step 2: 저장/로드 확인**

앨범 발매 후 페이지 새로고침 → 앨범 목록 유지되는지, 발매된 트랙이 앨범 뷰에서만 보이는지 확인

- [ ] **Step 3: Fame 해금 확인**

`localStorage.clear()` → 새 게임 → 앨범 토글에 🔒 표시 → `gs.fame = 30; renderCurrentTab();` → 해금

- [ ] **Step 4: No commit needed (verification only)**

---

## Self-Review Notes

**Spec coverage:**
- §1 4 track types → Task 1, 3
- §2 앨범 규칙 (5~10곡, albumReleased) → Task 2, 3, 5
- §3 등급 매트릭스 → Task 4 (+ verification in Task 10)
- §4 보상 공식 → Task 5
- §5 UI (토글, 뷰, 모달) → Task 6, 7, 8, 9
- §6 타입 컬러 → Task 7
- §7 등급 뱃지 컬러 → Task 7
- §8 해금 통합 (Fame 30 게이트) → Task 8
- §9 상태/설정 → Task 1, 2, 3
- §10 인터페이스 → 전부 커버
- §11 마이그레이션 → Task 2 (loadGame 수정)
- §12 YAGNI 제외 → 자동 성공 (실패 로직 없음), 앨범 커버 없음, 작업중 보관 없음 — 구현 안 함 ✓

**Placeholder scan:** 모든 코드 블록에 실제 코드 존재. 없음.

**Type consistency:**
- `track.type` 필드: Task 2 (마이그레이션), 3 (생성 시), 4 (사용), 5 (사용) — 일관
- `albumReleased` 필드: Task 2 (마이그레이션), 3 (초기화), 5 (마킹) — 일관
- `gs.albums`, `gs.nextAlbumId`: Task 2에서 정의, 5에서 사용 — 일관
- `tracksSubView`: Task 8에서 선언, 9의 onPanelClick에서 업데이트 — 일관
- `albumModalSelection`: Task 9에서 선언, openAlbumModal/toggleAlbumTrackSelection/updateAlbumModalSummary/confirmAlbumCreation 모두 동일 이름 사용 — 일관
