# 랜덤 이벤트 시스템 설계서

## 개요
게임 플레이 중 주기적으로 발생하는 랜덤 이벤트 시스템. 단순 이벤트는 토스트로 빠르게, 선택 이벤트는 모달로 수락/거절 선택. 모든 금전 보상은 플레이어 현재 수익력에 비례 스케일링.

## 1. 발동 규칙

- **체크 주기**: 90초마다 `tickRandomEvent()` 호출 (setInterval)
- **발동 확률**: 30% (평균 5분에 한 번)
- **잠금 해제**: `gs.fame >= 10` 이후부터 이벤트 발생 (초반 튜토리얼 단계 보호)
- **동시 이벤트 방지**: 이미 이벤트 모달이 열려 있으면 스킵
- **타입 분포**: 70% 단순 (토스트) / 30% 선택 (모달)

## 2. 단순 이벤트 — 8종

각 이벤트는 동일 확률로 선택됨. Money 보상은 `gs.idleMoneyPerMin` 또는 `gs.money` 기반 스케일.

| 아이콘 | 이름 | 효과 | 토스트 메시지 |
|--------|------|------|---------------|
| 🔥 | 바이럴 틱톡 | +Money (`idleMoneyPerMin × 5`) | "바이럴 틱톡! +{money}" |
| 📻 | 라디오 픽업 | +Money (`idleMoneyPerMin × 2`), +Fame 5 | "라디오 픽업! +{money}, FAME +5" |
| 💰 | 팬 후원 | +Money (`idleMoneyPerMin × 1`) | "팬 후원 도착! +{money}" |
| 💡 | 영감 번뜩임 | +Skill 15, Vibe 풀충전 | "영감이 번뜩였다! SKILL +15, VIBE MAX" |
| 🎯 | 피드백 굿 | 다음 강화 100% 성공 (1회, 플래그) | "완벽한 피드백! 다음 강화 성공 확정" |
| 💥 | 하드디스크 고장 | -Money (`money × 0.02`, 최소 1000) | "하드디스크 고장... -{money}" |
| 🌧️ | 슬럼프 | 30초간 클릭 수익 0.5배 | "슬럼프... 30초간 클릭 수익 반토막" |
| 😴 | 번아웃 | -Skill 10 (최소 0) | "번아웃... SKILL -10" |

### 2.1 플래그/일시 효과
- **피드백 굿**: `gs.nextEnhanceLucky = true`. `enhanceTrack()` 에서 true면 성공률 100%로 치고 플래그 소모.
- **슬럼프**: `gs.slumpUntil = Date.now() + 30000`. `onCharacterClick()`에서 `Date.now() < gs.slumpUntil` 이면 수익 × 0.5.

## 3. 선택 이벤트 — 4종

선택 이벤트는 모달로 표시. 거절 시 아무 효과 없음. 수락 시 확률 기반 결과.

### 3.1 🎤 무명 래퍼 피처링 제안
- **설명**: "신예 힙합 래퍼가 네 비트에 피처링하고 싶대"
- **수락**:
  - 60%: 성공 → +Money (`idleMoneyPerMin × 10`), +Fame 30
  - 40%: 반응 시큰둥 → Fame -5
- **기댓값**: 양의 기댓값

### 3.2 📝 정체불명 레이블 계약
- **설명**: "처음 듣는 레이블에서 계약 제안이 왔다"
- **수락**:
  - 40%: 사기 → Money × 0.05 손실
  - 40%: 평범 → +Money (`idleMoneyPerMin × 5`)
  - 20%: 대박 → +Money (`idleMoneyPerMin × 50`), +Fame 50
- **기댓값**: 고수익/고리스크

### 3.3 🎭 동네 공연 섭외
- **설명**: "소규모 공연장에서 라이브 제안이 왔다"
- **수락**:
  - 70%: 성공적 → +Fame 15, +Skill 10
  - 30%: 망함 → Fame -3
- **기댓값**: 안전

### 3.4 📱 인플루언서 DM
- **설명**: "SNS 인플루언서가 네 곡을 쓰고 싶대"
- **수락**:
  - 50%: 바이럴 → +Money (`idleMoneyPerMin × 25`), +Fame 30
  - 50%: 안 올림 → 아무 일 없음
- **기댓값**: 안전 (손실 없음, 업사이드만)

## 4. UI

### 4.1 단순 이벤트
기존 `showToast()` 재사용. 이벤트 전용 스타일링 추가 — 일반 토스트와 구분되는 골드 테두리.

### 4.2 선택 이벤트 모달
기존 modal-overlay/modal-box 스타일 재사용. 구조:
```
┌──────────────────┐
│      🎤          │  ← 아이콘 (큰 크기)
│                  │
│  무명 래퍼 피처링  │  ← 제목
│                  │
│ "신예 힙합 래퍼가 │  ← 설명
│  네 비트에..."    │
│                  │
│  [거절]  [수락]   │  ← 버튼
└──────────────────┘
```

## 5. 상태 추가

### `state.js` 추가 필드
```js
nextEnhanceLucky: false,   // 피드백 굿 이벤트 플래그
slumpUntil: 0,             // 슬럼프 종료 timestamp (ms)
```

### `config.js` 추가 상수
```js
EVENT_CHECK_INTERVAL: 90000,   // 90s
EVENT_TRIGGER_CHANCE: 0.3,     // 30%
EVENT_UNLOCK_FAME: 10,
EVENT_CHOICE_RATIO: 0.3,       // 30% are choice events
```

### `config.js` 추가 배열
```js
const SIMPLE_EVENTS = [
  { id: "viral",    icon: "🔥", name: "바이럴 틱톡",     effect: { moneyMult: 5 } },
  { id: "radio",    icon: "📻", name: "라디오 픽업",     effect: { moneyMult: 2, fame: 5 } },
  { id: "donate",   icon: "💰", name: "팬 후원",         effect: { moneyMult: 1 } },
  { id: "inspire",  icon: "💡", name: "영감 번뜩임",     effect: { skill: 15, vibeFull: true } },
  { id: "feedback", icon: "🎯", name: "피드백 굿",       effect: { luckyEnhance: true } },
  { id: "crash",    icon: "💥", name: "하드디스크 고장", effect: { moneyLossPct: 0.02 } },
  { id: "slump",    icon: "🌧️", name: "슬럼프",          effect: { slumpMs: 30000 } },
  { id: "burnout",  icon: "😴", name: "번아웃",          effect: { skill: -10 } },
];

const CHOICE_EVENTS = [
  {
    id: "feature_offer",
    icon: "🎤",
    title: "무명 래퍼 피처링 제안",
    desc: "신예 힙합 래퍼가 네 비트에 피처링하고 싶대.\n해볼래?",
    outcomes: [
      { chance: 0.6, toast: "곡이 터졌다! 🔥", effect: { moneyMult: 10, fame: 30 } },
      { chance: 0.4, toast: "반응이 시큰둥...", effect: { fame: -5 } },
    ],
  },
  {
    id: "shady_label",
    icon: "📝",
    title: "정체불명 레이블 계약",
    desc: "처음 듣는 레이블에서 계약 제안이 왔다.\n싸인할래?",
    outcomes: [
      { chance: 0.4, toast: "사기였다...", effect: { moneyLossPct: 0.05 } },
      { chance: 0.4, toast: "그저 그런 계약", effect: { moneyMult: 5 } },
      { chance: 0.2, toast: "대박 계약! 🎉", effect: { moneyMult: 50, fame: 50 } },
    ],
  },
  {
    id: "live_show",
    icon: "🎭",
    title: "동네 공연 섭외",
    desc: "소규모 공연장에서 라이브 제안이 왔다.\n나갈래?",
    outcomes: [
      { chance: 0.7, toast: "무대 성공적!", effect: { fame: 15, skill: 10 } },
      { chance: 0.3, toast: "망해버린 무대...", effect: { fame: -3 } },
    ],
  },
  {
    id: "influencer_dm",
    icon: "📱",
    title: "인플루언서 DM",
    desc: "SNS 인플루언서가 네 곡을 쓰고 싶대.\n넘겨줄래?",
    outcomes: [
      { chance: 0.5, toast: "바이럴 대박!", effect: { moneyMult: 25, fame: 30 } },
      { chance: 0.5, toast: "정작 안 올림...", effect: {} },
    ],
  },
];
```

## 6. 효과 적용 함수 (`applyEventEffect`)

효과 객체의 키를 확인하여 해당 스탯 변경. 공통 인터페이스:

```js
function applyEventEffect(effect) {
  if (effect.moneyMult) {
    gs.money += gs.idleMoneyPerMin * effect.moneyMult;
  }
  if (effect.moneyLossPct) {
    var loss = Math.max(1000, Math.floor(gs.money * effect.moneyLossPct));
    gs.money = Math.max(0, gs.money - loss);
  }
  if (effect.fame) {
    gs.fame = Math.max(0, gs.fame + effect.fame);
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
```

## 7. 구현 인터페이스

### `main.js`
- `tickRandomEvent()` — 90초마다 호출, 확률 체크 후 `triggerEvent()`
- `triggerEvent()` — 70/30 비율로 단순/선택 이벤트 선택 후 dispatch
- `triggerSimpleEvent()` — 랜덤 이벤트 뽑아 `applyEventEffect` + `showToast`
- `triggerChoiceEvent()` — 랜덤 선택 이벤트 뽑아 모달 오픈
- `openChoiceEventModal(event)` — UI에 데이터 주입 후 모달 표시
- `resolveChoiceEvent(event, accepted)` — 수락/거절 처리, 수락 시 확률 기반 outcome 뽑아 적용
- `enhanceTrack()` 수정: `gs.nextEnhanceLucky` true면 항상 성공, 플래그 소모
- `onCharacterClick()` 수정: `Date.now() < gs.slumpUntil` 이면 earn × 0.5

### `index.html`
- 이벤트 모달 구조 추가 (다른 모달과 동일 스타일)

### `css/style.css`
- 이벤트 모달 아이콘 크기 강조
- 이벤트 토스트 스타일 (골드 액센트)

## 8. 제외 범위 (YAGNI)

- ❌ 이벤트 히스토리 저장 (과거 이벤트 리스트)
- ❌ 이벤트 발생 빈도 조절 업그레이드 아이템
- ❌ 이벤트 수동 트리거 (개발용 외엔 불필요)
- ❌ 특정 이벤트 면역 효과
- ❌ 연쇄 이벤트 (한 이벤트가 다른 이벤트 트리거)
