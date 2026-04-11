# 펫 시스템 설계서

## 개요
Fame 200부터 해금되는 펫 동반자 시스템. 샵에서 돈으로 구매, 1마리만 활성(스왑 가능), 사료로 강화, 진화석으로 진화. 5종(이스터에그 뮤 포함), 이미지는 `assets/pets/*.webp` 사용.

## 1. 해금
- 조건: `gs.fame >= 200`
- 해금 이후 SHOP에 펫 섹션 + STUDIO에 펫 관리 섹션 + 상단 사료/진화석 카운터 등장

## 2. 펫 5종

### 일반 펫 4종 (진화 3단계)

| 펫 | 이미지 prefix | 역할 | Stage 1 | Stage 2 | Stage 3 |
|---|---|---|---|---|---|
| 💪 타이탄 | `mon` | clickMult | 하드힛 | 파워블로우 | 타이탄 피스트 |
| 🔥 파이어 | `monkey` | fameMult | 스파크 몽 | 파이어 몽키 | 인페르노 |
| 🌀 아우라 | `cat` | trackBonus + releaseBonus | 파동 캣 | 아우라 파이터 | 웨이브 마스터 |
| ☁️ 클라우디 | `bird` | idleMult | 구름이 | 스트라토 | 스카이 로드 |

**효과표**

| 펫 | Stage 1 | Stage 2 | Stage 3 |
|---|---|---|---|
| 타이탄 (clickMult) | ×1.3 | ×2.0 | ×3.0 |
| 파이어 (fameMult) | ×1.3 | ×1.8 | ×2.5 |
| 아우라 (trackBonus) | +3, 발매+5% | +8, 발매+10% | +15, 발매+20% |
| 클라우디 (idleMult) | ×1.4 | ×2.0 | ×3.0 |

각 단계 내 1~10 레벨 강화 가능 → 레벨당 효과 +10% (배수형) 또는 +10% of base (가산형)
- 배수 effect는 `base ^ (1 + (level-1)*0.1)` 이 아니라 `base * (1 + (level-1)*0.1)` 으로 단순화
- 예: Stage 1 하드힛 lv5 = ×1.3 × (1 + 0.4) = ×1.82

### 전설 펫 — 뮤 (이스터에그)
- 이미지: `legend_1.webp`
- 역할: **전체 수익 ×5** (`allMult: 5`)
- 진화 없음, 레벨업도 없음 (그 자체로 완성)
- 구매 조건: **10억원 + 진화석 5개**
- 구매 시 특별 연출 (골드 파티클)

## 3. 비용 구조

### 일반 펫 구매가
| 펫 | 구매가 |
|---|---|
| 타이탄 | 3,000만원 |
| 파이어 | 4,000만원 |
| 아우라 | 5,000만원 |
| 클라우디 | 6,000만원 |

### 뮤 구매가
- 돈: **10억원**
- 진화석: **5개**

### 레벨업 비용 (같은 단계 내)
- 레벨 L (1→2는 L=1, 2→3은 L=2, ..., 9→10은 L=9)
- 돈: `1,000,000 × L × (stage + 1)`
- 사료: `3 × L`
- 예: Stage 1 lv1→2 = 100만원 + 사료 3
- 예: Stage 3 lv9→10 = 3600만원 + 사료 27

### 진화 비용 (lv10 → 다음 Stage lv1)
| 진화 | 돈 | 사료 | 진화석 |
|---|---|---|---|
| Stage 1 → 2 | 5,000만원 | 30 | 1 |
| Stage 2 → 3 | 2억원 | 50 | 2 |

일반 펫 1마리 완전 진화 = 2.5억원 + 사료 80 + 진화석 3개

## 4. 사료 (Feed) 💊

### 획득 경로
- **자동**: 5분마다 +1 (`setInterval`)
- **앨범 발매 보너스**:
  - C: +2
  - B, B+: +5
  - A, A+: +10
  - S: +20
  - SSS: +50
- **샵 구매**: "사료 팩" — 10개 50,000원 (Fame 200 이후 SHOP에 등장)

## 5. 진화석 💎

### 획득 경로
- **스테이지 승급 보상**:
  - Stage 2 승급: +2
  - Stage 3 승급: +2
  - Stage 4 승급: +3
  - Stage 5 승급: +3
  - **총 10개**

사용 수요:
- 일반 펫 4마리 완전 진화 = 12개
- 뮤 구매 = 5개
- **10개로는 전부 완전진화 불가능** → 선택 강제

## 6. 상태 (state.js 추가)

```js
ownedPets: [],
// 각 원소: { id, stage, level }
// id: "titan" | "fire" | "aura" | "cloud" | "mu"
// stage: 0 | 1 | 2  (뮤는 항상 0)
// level: 1 ~ 10 (뮤는 항상 1)

activePetId: null,   // 현재 장착된 펫 id (null이면 없음)
feed: 0,             // 사료 개수
evolutionStones: 0,  // 진화석 개수
```

## 7. Config (config.js 추가)

```js
PET_UNLOCK_FAME: 200,
FEED_AUTO_INTERVAL: 300000,   // 5분
FEED_PACK_SIZE: 10,
FEED_PACK_PRICE: 50000,
MU_PRICE: 1000000000,
MU_STONES: 5,

const PETS = [
  {
    id: "titan",
    imgPrefix: "mon",
    buyPrice: 30000000,
    role: "clickMult",
    stages: [
      { name: "하드힛",       baseClickMult: 1.3 },
      { name: "파워블로우",    baseClickMult: 2.0 },
      { name: "타이탄 피스트", baseClickMult: 3.0 },
    ],
  },
  {
    id: "fire",
    imgPrefix: "monkey",
    buyPrice: 40000000,
    role: "fameMult",
    stages: [
      { name: "스파크 몽",    baseFameMult: 1.3 },
      { name: "파이어 몽키",  baseFameMult: 1.8 },
      { name: "인페르노",     baseFameMult: 2.5 },
    ],
  },
  {
    id: "aura",
    imgPrefix: "cat",
    buyPrice: 50000000,
    role: "quality",
    stages: [
      { name: "파동 캣",       baseTrackBonus: 3,  baseReleaseBonus: 0.05 },
      { name: "아우라 파이터", baseTrackBonus: 8,  baseReleaseBonus: 0.10 },
      { name: "웨이브 마스터", baseTrackBonus: 15, baseReleaseBonus: 0.20 },
    ],
  },
  {
    id: "cloud",
    imgPrefix: "bird",
    buyPrice: 60000000,
    role: "idleMult",
    stages: [
      { name: "구름이",    baseIdleMult: 1.4 },
      { name: "스트라토",  baseIdleMult: 2.0 },
      { name: "스카이 로드", baseIdleMult: 3.0 },
    ],
  },
  {
    id: "mu",
    imgPrefix: "legend",
    buyPrice: 1000000000,
    stonesRequired: 5,
    role: "legendary",
    stages: [
      { name: "뮤", baseAllMult: 5 },
    ],
  },
];
```

## 8. 활성 펫 효과 적용

`recalcBonuses()`에 블록 추가 — `gs.activePetId` 기반, 1마리만 적용.

```js
if (gs.activePetId) {
  var owned = gs.ownedPets.find(function(p) { return p.id === gs.activePetId; });
  var petDef = PETS.find(function(p) { return p.id === gs.activePetId; });
  if (owned && petDef) {
    var stageDef = petDef.stages[owned.stage];
    var levelBonus = 1 + (owned.level - 1) * 0.1;
    
    if (stageDef.baseClickMult)   clickMult *= stageDef.baseClickMult * levelBonus;
    if (stageDef.baseIdleMult)    idleMult  *= stageDef.baseIdleMult  * levelBonus;
    if (stageDef.baseFameMult)    fameMult  *= stageDef.baseFameMult  * levelBonus;
    if (stageDef.baseAllMult)     allMult   *= stageDef.baseAllMult; // 뮤는 레벨 없음
    if (stageDef.baseTrackBonus)  trackBonus   += Math.floor(stageDef.baseTrackBonus * levelBonus);
    if (stageDef.baseReleaseBonus) releaseBonus += stageDef.baseReleaseBonus * levelBonus;
  }
}
```

## 9. 사료 자동 생성

`main.js`의 DOMContentLoaded에 setInterval 추가:
```js
setInterval(function() {
  gs.feed += 1;
  if (gs.fame >= CONFIG.PET_UNLOCK_FAME) renderAll();
}, CONFIG.FEED_AUTO_INTERVAL);
```

## 10. 앨범 발매 보너스 — 사료 획득

`createAlbum`에 grade별 사료 추가:

```js
var feedBonus = { "C": 2, "B": 5, "B+": 5, "A": 10, "A+": 10, "S": 20, "SSS": 50 };
gs.feed += (feedBonus[result.grade] || 0);
```

## 11. 스테이지 승급 보상 — 진화석

`checkStageAdvance()` 수정:

```js
var stoneReward = { 2: 2, 3: 2, 4: 3, 5: 3 };
gs.evolutionStones += (stoneReward[next] || 0);
```

승급 토스트에 "+ 진화석 N" 추가.

## 12. UI

### 12.1 상단 스탯 (Fame 200 해금 후)
기존 FAME/SKILL 뱃지 옆에 FEED(💊), STONE(💎) 카운터 추가.

### 12.2 STUDIO 탭 펫 섹션
"🏺 렐릭 컬렉션" 다음에 "🐾 펫" 섹션:

```
┌─────────────────────────┐
│  현재 활성: [펫 이미지]    │
│  스카이 로드 · Lv 7       │
│  자동 수익 ×2.6           │
│  [강화] [진화]            │
├─────────────────────────┤
│  보유 펫 (스왑)            │
│  [타이탄] [아우라] ...    │
└─────────────────────────┘
```

- 현재 활성 펫 카드 (이미지 + 이름 + 효과 + 강화/진화 버튼)
- 보유한 다른 펫 가로 스크롤 (탭해서 스왑)

### 12.3 SHOP 탭 펫 섹션
Fame 200 해금 시 SHOP 최하단에 "🐾 펫 / 사료" 섹션 추가:
- 미보유 펫 5종 카드 (이미지 + 이름 + 가격 + 구매 버튼)
- 사료 팩 구매 버튼

### 12.4 펫 구매/강화/진화 모달
작은 확인 모달 — 기존 modal-box 재사용.

### 12.5 펫 이미지 렌더
- 경로: `assets/pets/{imgPrefix}_{stage+1}.webp`
- 예: `assets/pets/mon_1.webp` (타이탄 Stage 1 = stage 0 + 1)
- 뮤: `assets/pets/legend_1.webp`

## 13. 제외 범위 (YAGNI)
- 훈련 미니게임
- 펫 커스터마이징
- 펫 스킬/능력 별도 시스템
- 펫 이름 짓기
- 펫 팔기/교환
- 펫간 전투
- 강화/진화 확률 실패
