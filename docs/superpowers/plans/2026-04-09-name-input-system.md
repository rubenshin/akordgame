# 이름 입력 & 변경 시스템 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 신규 유저는 이름 입력 화면에서 시작, 기존 유저는 헤더 설정 버튼으로 이름 변경 가능 (1회 무료, 이후 50만원)

**Architecture:** 이름 입력 오버레이(`#nameScreen`)는 게임 위에 덮이는 전체 화면 div. 설정은 헤더 오른쪽 ⚙️ 버튼 → 모달 오버레이. 이름 변경도 모달. 모든 상태는 기존 `gs` 객체에 추가하고 localStorage로 persist.

**Tech Stack:** Vanilla JS, CSS (기존 스타일 패턴 유지)

---

## File Map

| 파일 | 변경 | 역할 |
|------|------|------|
| `js/config.js` | Modify | 이름 관련 상수 추가 |
| `js/state.js` | Modify | `producerName`, `nameChangeCount` 필드 추가 |
| `index.html` | Modify | 이름 입력 오버레이, 설정 버튼, 설정 모달, 이름 변경 모달 HTML 추가 |
| `css/style.css` | Modify | 이름 입력 화면, 설정 모달, 이름 변경 모달 스타일 |
| `js/ui.js` | Modify | 헤더에 producerName 반영 |
| `js/main.js` | Modify | 이름 입력/설정/이름 변경 이벤트 핸들러, 초기화 분기 |

---

### Task 1: config.js에 이름 관련 상수 추가

**Files:**
- Modify: `js/config.js:1-4`

- [ ] **Step 1: CONFIG 객체에 상수 추가**

`js/config.js`의 CONFIG 객체 끝에 추가:

```js
NAME_CHANGE_COST: 500000,
NAME_MIN_LENGTH: 2,
NAME_MAX_LENGTH: 8,
NAME_FREE_CHANGES: 1,
```

- [ ] **Step 2: 브라우저에서 확인**

http://localhost:8080 열어서 콘솔에 `CONFIG.NAME_CHANGE_COST` 입력 → `500000` 출력 확인

- [ ] **Step 3: Commit**

```bash
git add js/config.js
git commit -m "feat: add name system constants to config"
```

---

### Task 2: state.js에 이름 상태 필드 추가

**Files:**
- Modify: `js/state.js:3-33`

- [ ] **Step 1: createDefaultState에 필드 추가**

`createDefaultState()` 리턴 객체에 추가 (money 위):

```js
producerName: "",
nameChangeCount: 0,
```

- [ ] **Step 2: 브라우저 콘솔 확인**

새로고침 후 `gs.producerName` → `""`, `gs.nameChangeCount` → `0`

- [ ] **Step 3: Commit**

```bash
git add js/state.js
git commit -m "feat: add producerName and nameChangeCount to game state"
```

---

### Task 3: 이름 입력 화면 HTML + CSS

**Files:**
- Modify: `index.html:16` (game div 안 맨 위)
- Modify: `css/style.css` (파일 끝)

- [ ] **Step 1: index.html에 이름 입력 오버레이 추가**

`<div class="game" id="game">` 바로 다음에 추가:

```html
<!-- Name Input Screen -->
<div class="name-screen" id="nameScreen">
  <div class="name-screen-inner">
    <div class="name-logo">AKORD</div>
    <div class="name-subtitle">MUSIC PRODUCER SIMULATOR</div>
    <div class="name-spacer"></div>
    <div class="name-label">PRODUCER NAME</div>
    <input type="text" class="name-input" id="nameInput" maxlength="8" autocomplete="off" spellcheck="false" placeholder="이름 입력">
    <div class="name-hint" id="nameHint"></div>
    <button class="name-start-btn" id="nameStartBtn" disabled>START</button>
  </div>
</div>
```

- [ ] **Step 2: CSS 스타일 추가**

`css/style.css` 파일 끝에 추가:

```css
/* ── Name Input Screen ── */
.name-screen {
  position: absolute;
  inset: 0;
  z-index: 200;
  background: linear-gradient(180deg, #0e0a1a 0%, #161028 25%, #1f1638 55%, #2a1d48 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.name-screen.hidden {
  display: none;
}

.name-screen-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 80%;
  max-width: 300px;
}

.name-logo {
  font-size: 32px;
  font-weight: 700;
  letter-spacing: 0.18em;
  color: #a78bca;
  text-shadow: 0 0 20px rgba(167, 139, 202, 0.4), 0 0 40px rgba(167, 139, 202, 0.15);
}

.name-subtitle {
  font-size: 10px;
  font-weight: 400;
  letter-spacing: 0.15em;
  color: #5a4a77;
  margin-bottom: 24px;
}

.name-spacer {
  height: 20px;
}

.name-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: #7a6499;
}

.name-input {
  width: 100%;
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(167, 139, 202, 0.3);
  border-radius: 10px;
  color: #e8dff4;
  font-family: 'Inter', sans-serif;
  font-size: 16px;
  font-weight: 600;
  text-align: center;
  letter-spacing: 0.08em;
  outline: none;
  transition: border-color 0.2s ease;
}

.name-input::placeholder {
  color: #4a3a6a;
  font-weight: 400;
}

.name-input:focus {
  border-color: rgba(167, 139, 202, 0.6);
}

.name-hint {
  font-size: 10px;
  color: #e898bf;
  min-height: 14px;
}

.name-start-btn {
  width: 100%;
  padding: 14px;
  margin-top: 8px;
  background: linear-gradient(135deg, rgba(167, 139, 202, 0.3), rgba(167, 139, 202, 0.15));
  border: 1px solid rgba(167, 139, 202, 0.4);
  border-radius: 12px;
  color: #c4b0e0;
  font-family: 'Inter', sans-serif;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.06em;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s ease, opacity 0.15s ease;
}

.name-start-btn:active {
  background: rgba(167, 139, 202, 0.35);
}

.name-start-btn:disabled {
  opacity: 0.3;
  pointer-events: none;
}
```

- [ ] **Step 3: 브라우저에서 확인**

새로고침 → 이름 입력 화면이 게임 위에 전체 표시되는지 확인. 아직 동작은 안 함.

- [ ] **Step 4: Commit**

```bash
git add index.html css/style.css
git commit -m "feat: add name input screen HTML and CSS"
```

---

### Task 4: 이름 입력 로직 (main.js)

**Files:**
- Modify: `js/main.js:8-42`
- Modify: `js/ui.js` (renderAll 근처)

- [ ] **Step 1: 이름 유효성 검사 함수 추가**

`js/main.js` 파일 상단 (`var feverTimer = null;` 아래)에 추가:

```js
// ── Name validation ─────────────────────────────────────────────────────────
function isValidName(name) {
  if (name.length < CONFIG.NAME_MIN_LENGTH || name.length > CONFIG.NAME_MAX_LENGTH) return false;
  return /^[가-힣a-zA-Z0-9]+$/.test(name);
}
```

- [ ] **Step 2: 이름 입력 화면 초기화 로직 수정**

`js/main.js`의 `DOMContentLoaded` 핸들러를 수정. 기존 코드:

```js
document.addEventListener("DOMContentLoaded", function() {
  var wasLoaded = loadGame();

  if (wasLoaded) {
    var offline = calcOfflineEarnings();
    if (offline >= 1) {
      gs.money += offline;
      console.info("오프라인 수익: " + formatMoney(offline));
    }
  }

  recalcBonuses();
  renderAll();
  renderCurrentTab();
```

다음으로 교체:

```js
document.addEventListener("DOMContentLoaded", function() {
  var wasLoaded = loadGame();

  if (wasLoaded) {
    var offline = calcOfflineEarnings();
    if (offline >= 1) {
      gs.money += offline;
      console.info("오프라인 수익: " + formatMoney(offline));
    }
  }

  recalcBonuses();
  renderAll();
  renderCurrentTab();

  // Show name screen for new players
  var nameScreen = document.getElementById("nameScreen");
  if (!gs.producerName) {
    nameScreen.classList.remove("hidden");
    initNameScreen();
  } else {
    nameScreen.classList.add("hidden");
  }
```

- [ ] **Step 3: 이름 입력 화면 이벤트 함수 추가**

`js/main.js` 파일 끝에 추가:

```js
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
}
```

- [ ] **Step 4: ui.js에서 헤더 이름 반영**

`js/ui.js`의 `renderAll()` 함수를 수정:

```js
function renderAll() {
  renderMoney();
  renderStats();
  renderVibe();
  if (gs.producerName) {
    document.getElementById("producerName").textContent = gs.producerName;
  }
}
```

- [ ] **Step 5: 브라우저에서 전체 흐름 테스트**

1. localStorage 클리어 (`localStorage.clear()` 후 새로고침)
2. 이름 입력 화면 뜨는지 확인
3. 1글자 입력 → 힌트 "최소 2자 이상" 표시, START 비활성화
4. 특수문자 입력 → 자동 제거
5. 2자 이상 정상 입력 → START 활성화
6. START 클릭 → 게임 화면 전환, 헤더에 입력한 이름 표시
7. 새로고침 → 바로 게임 화면 (이름 입력 안 뜸)

- [ ] **Step 6: Commit**

```bash
git add js/main.js js/ui.js
git commit -m "feat: name input screen logic - validation, submit, persist"
```

---

### Task 5: 헤더에 설정 버튼 + 설정 모달

**Files:**
- Modify: `index.html` (헤더 영역 + game div 끝)
- Modify: `css/style.css` (파일 끝)

- [ ] **Step 1: 헤더에 설정 버튼 추가**

`index.html`의 헤더 부분을 수정. 기존:

```html
<div class="game-logo">AKORD</div>
```

다음으로 교체:

```html
<div class="header-right">
  <div class="game-logo">AKORD</div>
  <button class="settings-btn" id="settingsBtn">⚙️</button>
</div>
```

- [ ] **Step 2: 설정 모달 HTML 추가**

`index.html`에서 `</div><!-- bottom-panel -->` 다음, `</div><!-- game -->` 이전에 추가:

```html
<!-- Settings Modal -->
<div class="modal-overlay hidden" id="settingsModal">
  <div class="modal-box">
    <div class="modal-title">설정</div>
    <div class="modal-item" id="nameChangeBtn">
      <div class="modal-item-icon">✏️</div>
      <div class="modal-item-info">
        <div class="modal-item-name">이름 변경</div>
        <div class="modal-item-desc" id="nameChangeCost">무료</div>
      </div>
      <div class="modal-item-arrow">→</div>
    </div>
    <button class="modal-close-btn" id="settingsCloseBtn">닫기</button>
  </div>
</div>

<!-- Name Change Modal -->
<div class="modal-overlay hidden" id="nameChangeModal">
  <div class="modal-box">
    <div class="modal-title">이름 변경</div>
    <div class="modal-current-name">현재: <span id="currentNameDisplay"></span></div>
    <input type="text" class="name-input" id="newNameInput" maxlength="8" autocomplete="off" spellcheck="false" placeholder="새 이름 입력">
    <div class="name-hint" id="newNameHint"></div>
    <div class="modal-cost" id="nameChangeCostDisplay">무료</div>
    <div class="modal-buttons">
      <button class="modal-btn modal-btn-cancel" id="nameChangeCancelBtn">취소</button>
      <button class="modal-btn modal-btn-confirm" id="nameChangeConfirmBtn" disabled>확인</button>
    </div>
  </div>
</div>
```

- [ ] **Step 3: CSS 스타일 추가**

`css/style.css` 파일 끝에 추가:

```css
/* ── Header Right ── */
.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.settings-btn {
  background: none;
  border: none;
  font-size: 18px;
  cursor: pointer;
  padding: 4px;
  opacity: 0.5;
  transition: opacity 0.15s ease;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.settings-btn:active {
  opacity: 0.8;
}

/* ── Modal Overlay ── */
.modal-overlay {
  position: absolute;
  inset: 0;
  z-index: 150;
  background: rgba(10, 7, 20, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.modal-overlay.hidden {
  display: none;
}

.modal-box {
  width: 85%;
  max-width: 320px;
  background: linear-gradient(180deg, #1a1230 0%, #221840 100%);
  border: 1px solid rgba(167, 139, 202, 0.2);
  border-radius: 16px;
  padding: 24px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.modal-title {
  font-size: 16px;
  font-weight: 700;
  color: #e8dff4;
  text-align: center;
  letter-spacing: 0.04em;
}

.modal-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(167, 139, 202, 0.12);
  border-radius: 12px;
  cursor: pointer;
  touch-action: manipulation;
  transition: background 0.15s ease;
}

.modal-item:active {
  background: rgba(167, 139, 202, 0.1);
}

.modal-item-icon {
  font-size: 20px;
  line-height: 1;
}

.modal-item-info {
  flex: 1;
}

.modal-item-name {
  font-size: 13px;
  font-weight: 600;
  color: #e8dff4;
}

.modal-item-desc {
  font-size: 10px;
  color: #a8e88a;
  margin-top: 2px;
}

.modal-item-arrow {
  font-size: 14px;
  color: #5a4a77;
}

.modal-close-btn {
  width: 100%;
  padding: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  color: #6a5a8a;
  font-family: 'Inter', sans-serif;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.modal-close-btn:active {
  background: rgba(255, 255, 255, 0.08);
}

.modal-current-name {
  font-size: 12px;
  color: #6a5a8a;
  text-align: center;
}

.modal-current-name span {
  color: #a78bca;
  font-weight: 600;
}

.modal-cost {
  font-size: 12px;
  font-weight: 600;
  color: #a8e88a;
  text-align: center;
}

.modal-buttons {
  display: flex;
  gap: 10px;
}

.modal-btn {
  flex: 1;
  padding: 12px;
  border-radius: 10px;
  font-family: 'Inter', sans-serif;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s ease;
}

.modal-btn-cancel {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: #6a5a8a;
}

.modal-btn-cancel:active {
  background: rgba(255, 255, 255, 0.08);
}

.modal-btn-confirm {
  background: linear-gradient(135deg, rgba(167, 139, 202, 0.3), rgba(167, 139, 202, 0.15));
  border: 1px solid rgba(167, 139, 202, 0.4);
  color: #c4b0e0;
}

.modal-btn-confirm:active {
  background: rgba(167, 139, 202, 0.35);
}

.modal-btn-confirm:disabled {
  opacity: 0.3;
  pointer-events: none;
}
```

- [ ] **Step 4: Commit**

```bash
git add index.html css/style.css
git commit -m "feat: settings button in header, settings modal and name change modal HTML/CSS"
```

---

### Task 6: 설정 & 이름 변경 로직 (main.js)

**Files:**
- Modify: `js/main.js` (DOMContentLoaded 안 이벤트 바인딩 + 파일 끝)

- [ ] **Step 1: DOMContentLoaded에 설정 버튼 이벤트 바인딩 추가**

`js/main.js`의 `DOMContentLoaded` 핸들러에서 `// ── Intervals ──` 바로 위에 추가:

```js
  // Settings & name change
  document.getElementById("settingsBtn").addEventListener("click", openSettings);
  document.getElementById("settingsCloseBtn").addEventListener("click", closeSettings);
  document.getElementById("nameChangeBtn").addEventListener("click", openNameChange);
  document.getElementById("nameChangeCancelBtn").addEventListener("click", closeNameChange);
  document.getElementById("nameChangeConfirmBtn").addEventListener("click", confirmNameChange);
  document.getElementById("newNameInput").addEventListener("input", onNewNameInput);
  document.getElementById("newNameInput").addEventListener("keydown", function(e) {
    if (e.key === "Enter" && !document.getElementById("nameChangeConfirmBtn").disabled) {
      confirmNameChange();
    }
  });
```

- [ ] **Step 2: 설정/이름 변경 함수 추가**

`js/main.js` 파일 끝에 추가:

```js
// ── Settings modal ───────────────────────────────────────────────────────────
function openSettings() {
  updateNameChangeCostDisplay();
  document.getElementById("settingsModal").classList.remove("hidden");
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
```

- [ ] **Step 3: 브라우저에서 전체 흐름 테스트**

1. `localStorage.clear()` → 새로고침 → 이름 입력 화면
2. "테스트" 입력 → START → 게임 진입, 헤더에 "테스트" 표시
3. 헤더 ⚙️ 클릭 → 설정 모달 열림, "이름 변경" 항목에 "무료" 표시
4. "이름 변경" 클릭 → 이름 변경 모달, 현재: 테스트, 비용: 무료
5. "새이름" 입력 → 확인 → 이름 변경됨, 토스트 표시
6. 다시 ⚙️ → 이름 변경 → 이번엔 비용 "50만원" 표시
7. 돈 없으면 → "자금이 부족합니다" 토스트
8. 새로고침 → 변경된 이름 유지, 이름 입력 화면 안 뜸

- [ ] **Step 4: Commit**

```bash
git add js/main.js
git commit -m "feat: settings modal and name change logic with cost system"
```

---

### Task 7: 최종 정리 & 하드코딩 제거

**Files:**
- Modify: `index.html:20`

- [ ] **Step 1: 하드코딩된 YOONHA 제거**

`index.html`에서 기존:

```html
<div class="producer-name" id="producerName">YOONHA</div>
```

다음으로 교체:

```html
<div class="producer-name" id="producerName"></div>
```

- [ ] **Step 2: 전체 E2E 테스트**

1. `localStorage.clear()` → 새로고침
2. 이름 입력 화면 표시, 헤더 이름 빈 상태 (이름 화면이 덮고 있으므로 안 보임)
3. 이름 입력 → START → 게임 진입, 헤더에 이름 표시
4. 설정 → 이름 변경 → 무료 1회 확인
5. 2번째 변경 → 50만원 필요 확인
6. 새로고침 → 모든 상태 유지

- [ ] **Step 3: Commit**

```bash
git add index.html
git commit -m "feat: remove hardcoded producer name, complete name input system"
```
