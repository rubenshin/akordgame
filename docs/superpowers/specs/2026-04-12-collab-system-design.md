# 콜라보 시스템 설계서

## 개요
Fame 500부터 해금되는 피처링 시스템. 돈을 지불해 유명 아티스트와 콜라보 트랙을 즉시 만들 수 있음. 8명의 실제 아티스트, 3 Tier, 쿨다운 제한.

## 1. 해금
- 조건: `gs.fame >= 500`
- STUDIO 탭 내 "🎤 콜라보" 섹션 등장

## 2. 아티스트 8명

### 🟢 Rising (5000만원 · 5분쿨 · +30 퀄리티)
| ID | 이름 | 타입 |
|---|---|---|
| beenzino | Beenzino | HIP-HOP |
| dean | DEAN | R&B |
| dua_lipa | Dua Lipa | POP |
| kaytranada | Kaytranada | ELECTRONIC |

### 🔵 Pro (10억원 · 15분쿨 · +70 퀄리티)
| ID | 이름 | 타입 |
|---|---|---|
| kendrick | Kendrick Lamar | HIP-HOP |
| daniel_caesar | Daniel Caesar | R&B |
| the_weeknd | The Weeknd | POP |

### 🟡 Icon (150억원 · 30분쿨 · +150 퀄리티)
| ID | 이름 | 타입 |
|---|---|---|
| frank_ocean | Frank Ocean | 선택 가능 (4타입) |

## 3. 콜라보 트랙
- **이름**: `{SONG_POOL에서 뽑은 곡명} (feat. {ARTIST})`
- **타입**: 아티스트 전문 타입 (Frank Ocean은 사용자 선택)
- **기본 퀄리티**: `아티스트.baseQuality + random(0~10) + gs.baseQuality`
- **타입 노출**: 콜라보 트랙은 일반 트랙과 달리 **타입 숨기지 않음** (피처링 태그로 이미 유추 가능)

## 4. 쿨다운
- `gs.collabCooldowns[artistId] = timestampWhenReady`
- 버튼 UI에 `MM:SS` 형태 카운트다운 실시간 표시
- 쿨다운 중 버튼 비활성 + 회색 처리
- 쿨다운은 게임 꺼진 동안에도 계속 흐름 (Date.now() 기반)

## 5. Frank Ocean 타입 선택 모달
Frank Ocean 카드 클릭 시:
```
┌────────────────────┐
│  FRANK OCEAN       │
│  타입 선택          │
│  [HIPHOP] [R&B]    │
│  [POP] [ELECTRONIC]│
│  [취소]            │
└────────────────────┘
```
타입 선택 후 즉시 진행.

## 6. 상태 (state.js)
```js
collabCooldowns: {},   // { artistId: readyTimestamp }
```

## 7. Config (config.js)
```js
COLLAB_UNLOCK_FAME: 500,

const COLLAB_ARTISTS = [
  // Rising
  { id: "beenzino",   name: "Beenzino",       tier: "rising", type: "hiphop",     cost: 50000000,  cooldownMs: 300000,  baseQuality: 30 },
  { id: "dean",       name: "DEAN",           tier: "rising", type: "rnb",        cost: 50000000,  cooldownMs: 300000,  baseQuality: 30 },
  { id: "dua_lipa",   name: "Dua Lipa",       tier: "rising", type: "pop",        cost: 50000000,  cooldownMs: 300000,  baseQuality: 30 },
  { id: "kaytranada", name: "Kaytranada",     tier: "rising", type: "electronic", cost: 50000000,  cooldownMs: 300000,  baseQuality: 30 },
  // Pro
  { id: "kendrick",      name: "Kendrick Lamar", tier: "pro", type: "hiphop", cost: 1000000000,  cooldownMs: 900000,  baseQuality: 70 },
  { id: "daniel_caesar", name: "Daniel Caesar",  tier: "pro", type: "rnb",    cost: 1000000000,  cooldownMs: 900000,  baseQuality: 70 },
  { id: "the_weeknd",    name: "The Weeknd",     tier: "pro", type: "pop",    cost: 1000000000,  cooldownMs: 900000,  baseQuality: 70 },
  // Icon
  { id: "frank_ocean", name: "Frank Ocean", tier: "icon", type: null, cost: 15000000000, cooldownMs: 1800000, baseQuality: 150 },
];
```

## 8. 구현 인터페이스

### `main.js`
```js
function doCollab(artistId, forceType) {
  // 1. Validate unlock, money, cooldown
  // 2. Deduct money
  // 3. Determine final type (artist.type OR forceType for icon)
  // 4. Generate track name "{song} (feat. {artist})"
  // 5. Push to gs.tracks with type and high baseQuality
  // 6. Set cooldown: gs.collabCooldowns[artistId] = Date.now() + artist.cooldownMs
  // 7. showToast + renderAll
}

function collabCooldownRemaining(artistId) {
  var ready = gs.collabCooldowns[artistId] || 0;
  return Math.max(0, ready - Date.now());
}

function formatCooldown(ms) {
  var totalSec = Math.ceil(ms / 1000);
  var m = Math.floor(totalSec / 60);
  var s = totalSec % 60;
  return m + ":" + (s < 10 ? "0" : "") + s;
}
```

### `ui.js`
`renderCollabSectionHtml()` — 아티스트 카드 그리드.
- 각 카드: 이름, 타입 뱃지, 가격, [콜라보] 버튼 또는 [쿨다운 MM:SS]
- Frank Ocean: 특별 스타일링 (골드 테두리)
- `setInterval(renderCollabCooldowns, 1000)` — 쿨다운 실시간 업데이트 (STUDIO 탭이 활성일 때만)

`renderStudioTab()`에서 Fame 500+ 일 때 `renderCollabSectionHtml()` 추가.

### `index.html`
Frank Ocean 타입 선택 모달 추가 (기존 modal-overlay 패턴).

### `css/style.css`
- 콜라보 아티스트 카드 스타일 (3 Tier 색상: green/blue/gold)
- 쿨다운 표시 (회색 오버레이 + 타이머 텍스트)
- Frank Ocean Icon 카드 특별 연출

## 9. 제외 범위 (YAGNI)
- 콜라보 히스토리 기록 UI
- 아티스트 해금 조건 (전부 Fame 500에 일괄 열림)
- 아티스트 호감도/레벨 시스템
- 콜라보 실패율
- 콜라보 트랙의 특별 보너스 (앨범 발매 시 등)
