# 렐릭 시스템 설계서

## 개요
Fame 100부터 해금되는 희귀 아이템 수집 시스템. 앨범 발매 시 등급별 확률로 드롭, 보유만 하면 자동 적용(영구 패시브). 희귀도 4단계 × 14종 렐릭.

## 1. 해금
- 조건: `gs.fame >= 100`
- 렐릭 드롭은 해금 이후 발매한 앨범부터 적용

## 2. 드롭 확률 (앨범 등급 기준)

| 앨범 등급 | 드롭 확률 |
|-----------|-----------|
| E | 0% |
| C | 2% |
| B | 8% |
| B+ | 20% |
| A | 40% |
| A+ | 60% |
| S | 85% |
| SSS | 100% (Legendary 확정) |

## 3. 희귀도 가중치 (드롭 성공 후)

| 앨범 등급 | Common | Rare | Epic | Legendary |
|-----------|--------|------|------|-----------|
| C ~ B+ | 80 | 20 | 0 | 0 |
| A, A+ | 40 | 40 | 18 | 2 |
| S | 15 | 40 | 35 | 10 |
| SSS | 0 | 0 | 0 | 100 |

## 4. 렐릭 목록 (14종)

### Common (🟢)
| ID | 이름 | 효과 |
|----|------|------|
| old_headphones | 낡은 헤드폰 | 클릭 수익 ×1.2 |
| dusty_lp | 먼지 쌓인 LP | 자동 수익 ×1.2 |
| scribbled_notes | 낙서된 노트 | 트랙 제작 시 Skill +1 |
| used_metronome | 중고 메트로놈 | Vibe +1/tap |

### Rare (🔵)
| ID | 이름 | 효과 |
|----|------|------|
| vintage_cassette | 빈티지 카세트 | 클릭 수익 ×1.5 |
| turntable_1970 | 1970 턴테이블 | 자동 수익 ×1.5 |
| lyric_book | 가사집 | 트랙 퀄리티 +5 |
| signature_pen | 시그너처 펜 | 강화 성공률 +10% |

### Epic (🟣)
| ID | 이름 | 효과 |
|----|------|------|
| golden_lp | 금빛 LP | 자동 수익 ×2 |
| legend_mic | 레전드 마이크 | 트랙 퀄리티 +15 |
| golden_beat_pad | 황금 비트패드 | 클릭 수익 ×2 |
| release_signature | 발매 서명 | 발매 성공률 +15% |

### Legendary (🟡)
| ID | 이름 | 효과 |
|----|------|------|
| grammy_trophy | 그래미 트로피 | Fame 획득 ×2 |
| hall_of_fame_badge | 명예의 전당 뱃지 | 전체 수익 ×2 (allMult) |

## 5. 상태

### `state.js` 추가
```js
ownedRelics: [],   // [{ id, rarity, obtainedAt }]
fameMultiplier: 1, // computed in recalcBonuses
```

### `config.js` 추가
```js
RELIC_UNLOCK_FAME: 100,

const RELIC_DROP_RATES = {
  "E": 0, "C": 0.02, "B": 0.08, "B+": 0.20,
  "A": 0.40, "A+": 0.60, "S": 0.85, "SSS": 1.0,
};

const RELIC_RARITY_WEIGHTS = {
  // weights sum to 100 for sanity
  "C":  { common: 80, rare: 20, epic: 0,  legendary: 0 },
  "B":  { common: 80, rare: 20, epic: 0,  legendary: 0 },
  "B+": { common: 80, rare: 20, epic: 0,  legendary: 0 },
  "A":  { common: 40, rare: 40, epic: 18, legendary: 2 },
  "A+": { common: 40, rare: 40, epic: 18, legendary: 2 },
  "S":  { common: 15, rare: 40, epic: 35, legendary: 10 },
  "SSS": { common: 0, rare: 0, epic: 0, legendary: 100 },
};

const RELICS = [
  // common
  { id: "old_headphones",  rarity: "common",    icon: "🎧", name: "낡은 헤드폰",    desc: "클릭 수익 ×1.2",    effect: { clickMult: 1.2 } },
  { id: "dusty_lp",        rarity: "common",    icon: "💿", name: "먼지 쌓인 LP",   desc: "자동 수익 ×1.2",    effect: { idleMult: 1.2 } },
  { id: "scribbled_notes", rarity: "common",    icon: "📓", name: "낙서된 노트",    desc: "트랙 제작 시 Skill +1", effect: { skillPerTrack: 1 } },
  { id: "used_metronome",  rarity: "common",    icon: "⏱️", name: "중고 메트로놈",  desc: "Vibe +1/tap",       effect: { vibeBonus: 1 } },
  // rare
  { id: "vintage_cassette", rarity: "rare",     icon: "📼", name: "빈티지 카세트",  desc: "클릭 수익 ×1.5",    effect: { clickMult: 1.5 } },
  { id: "turntable_1970",   rarity: "rare",     icon: "🎛️", name: "1970 턴테이블",  desc: "자동 수익 ×1.5",    effect: { idleMult: 1.5 } },
  { id: "lyric_book",       rarity: "rare",     icon: "📖", name: "가사집",         desc: "트랙 퀄리티 +5",    effect: { trackBonus: 5 } },
  { id: "signature_pen",    rarity: "rare",     icon: "🖋️", name: "시그너처 펜",    desc: "강화 성공률 +10%",  effect: { enhanceBonus: 0.10 } },
  // epic
  { id: "golden_lp",        rarity: "epic",     icon: "🌟", name: "금빛 LP",        desc: "자동 수익 ×2",      effect: { idleMult: 2 } },
  { id: "legend_mic",       rarity: "epic",     icon: "🎙️", name: "레전드 마이크",  desc: "트랙 퀄리티 +15",   effect: { trackBonus: 15 } },
  { id: "golden_beat_pad",  rarity: "epic",     icon: "🪘", name: "황금 비트패드",  desc: "클릭 수익 ×2",      effect: { clickMult: 2 } },
  { id: "release_signature",rarity: "epic",     icon: "✒️", name: "발매 서명",      desc: "발매 성공률 +15%",  effect: { releaseBonus: 0.15 } },
  // legendary
  { id: "grammy_trophy",    rarity: "legendary", icon: "🏆", name: "그래미 트로피",  desc: "Fame 획득 ×2",     effect: { fameMult: 2 } },
  { id: "hall_of_fame_badge", rarity: "legendary", icon: "🥇", name: "명예의 전당 뱃지", desc: "전체 수익 ×2", effect: { allMult: 2 } },
];
```

## 6. 효과 통합 (`recalcBonuses`)

기존 샵/업그레이드 처리와 동일한 패턴. `gs.ownedRelics` 순회하며 `effect`를 기존 계산 변수들에 누적:

- `clickMult`, `idleMult`, `allMult` — 곱연산
- `trackBonus`, `skillPerTrack`, `enhanceBonus`, `releaseBonus` — 합연산
- `vibeBonus` — 합연산 (기존 UPGRADES 처리에 추가)
- `fameMult` — 새 변수, 합연산 기본 1, 렐릭별 곱연산
  - `releaseTrack`의 `gs.fame += tier.fameGain` 을 `gs.fame += tier.fameGain * gs.fameMultiplier` 로 수정
  - `createAlbum`의 `gs.fame += fameGain` 을 `gs.fame += fameGain * gs.fameMultiplier` 로 수정

## 7. 드롭 로직

### `main.js` 함수
```js
function rollRelicDrop(albumGrade) {
  if (gs.fame < CONFIG.RELIC_UNLOCK_FAME) return null;
  var dropRate = RELIC_DROP_RATES[albumGrade] || 0;
  if (Math.random() >= dropRate) return null;

  var weights = RELIC_RARITY_WEIGHTS[albumGrade];
  var rarity = weightedPickRarity(weights);

  // Pick a random relic of that rarity
  var pool = RELICS.filter(function(r) { return r.rarity === rarity; });
  if (pool.length === 0) return null;
  var relic = pool[Math.floor(Math.random() * pool.length)];

  return relic;
}
```

`createAlbum` 성공 후 호출:
```js
var droppedRelic = rollRelicDrop(result.grade);
if (droppedRelic) {
  grantRelic(droppedRelic);
}
```

`grantRelic` 은 이미 보유 중이어도 "복제본" 메시지로 처리(effect는 한 번만). 새 렐릭이면 모달 팝업.

## 8. UI

### 8.1 STUDIO 탭 렐릭 섹션
STUDIO 탭 내 "🔓 시스템 해금" 섹션 다음에 "🏺 렐릭 컬렉션" 섹션 추가:
- `gs.fame >= 100` 일 때만 표시
- 4×4 그리드 형태
- 각 셀: 아이콘 + 희귀도 테두리 + 보유 여부
- 미보유 렐릭은 실루엣(`???` 흐린 회색)
- 탭해서 간단한 tooltip/팝업으로 이름/효과 확인

### 8.2 드롭 알림 모달
```
┌─────────────────────┐
│    ✨ 새 렐릭!       │ ← 헤드라인 (희귀도별 색상)
│                     │
│       [아이콘]       │ ← 대형 (48px)
│                     │
│    [렐릭 이름]       │
│    [EPIC]           │ ← 희귀도 뱃지
│                     │
│   [효과 설명]        │
│                     │
│    [확인]           │
└─────────────────────┘
```

Legendary는 추가 골드 파티클/광선 연출.

## 9. 제외 범위 (YAGNI)
- 렐릭 판매/교환/합성
- 슬롯 제한
- 장착/해제 토글
- 렐릭 배경 스토리
- 중복 드롭 시 대체 보상 (돈/Skill 환산 등)
