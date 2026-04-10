# 스테이지 진행 시스템 설계서

## 개요
Fame 누적에 따라 플레이어가 5단계 커리어를 거치며 배경 테마, 타이틀, 뱃지 아이콘이 변화하는 시스템.

## 1. 단계 정의

| ID | 이름 | 타이틀 | Fame 조건 | 배경 그라데이션 |
|----|------|--------|-----------|------------------|
| 1 | 방구석 | BEDROOM PRODUCER | 0 | `#0e0a1a → #161028 → #1f1638 → #2a1d48` (현재) |
| 2 | 작업실 | HOME STUDIO ARTIST | 50 | `#0a1420 → #0d1b2a → #1a3a4a → #2a6f7f` (딥 오션 틸) |
| 3 | 스튜디오 | PRO STUDIO PRODUCER | 200 | `#1a1410 → #2a1f15 → #6b3f1a → #f4a261` (웜 앰버) |
| 4 | 레이블 | LABEL EXECUTIVE | 500 | `#1a0f0a → #2a1810 → #8a4f2a → #f2cc8f` (코랄/피치) |
| 5 | 탑 프로듀서 | LEGENDARY PRODUCER | 2000 | `#0a0a0a → #1a1510 → #5a4a1a → #d4af37` (블랙 & 골드) |

## 2. 승급 동작

### 자동 승급 조건
- Fame이 다음 단계 조건 이상일 때 자동으로 승급
- 한 번의 승급 체크로 여러 단계 건너뛸 수 있음 (예: Fame 0 → 250이면 1→2→3 연속 승급)
- 트랙 발매 성공 직후 `checkStageAdvance()` 호출
- 앱 로드 시 `renderStage()` 호출로 현재 단계 복원

### 승급 시 시각 효과
1. **배경 그라데이션 전환**: CSS `transition: background 1s ease`로 부드럽게
2. **뱃지 글로우 애니메이션**: 2초간 펄스 (테두리/그림자 강조)
3. **토스트 알림**: `"✨ STAGE N · {이름} 진입! — {타이틀}"`
4. **헤더 업데이트**:
   - `#producerTitle` 텍스트 → 새 타이틀
   - `#stageBadge` 텍스트 → `STAGE N · {이름}`
   - 뱃지 내부 SVG 아이콘 → 새 단계 아이콘

## 3. 커스텀 SVG 아이콘

### 스타일 가이드
- 스트로크 기반 라인 아트 (`stroke-width: 1.5`)
- 단색: `currentColor` (상위 컨테이너의 `color` 속성 상속)
- 크기: 10×10 (뱃지 내부), viewBox `0 0 16 16`
- 단순 픽토그램, 디테일 최소화

### 아이콘 정의
- **Stage 1 — 노트북**: 직사각형 + 밑변 선 (노트북 열린 모습)
- **Stage 2 — 책상 + 모니터**: 세로 직사각형(모니터) + 받침 + 수평선(책상)
- **Stage 3 — 마이크**: 원 + 짧은 세로선 + 받침대
- **Stage 4 — 건물**: 직사각형 + 3층 창문 격자
- **Stage 5 — 왕관**: 지그재그 상단선 + 3개 점(보석)

### HTML 구조
`<svg>` `<symbol>` `<defs>`를 `index.html` 상단(`<body>` 직후)에 한 번만 정의하고, 뱃지에서 `<use xlink:href="#stage-icon-N">`로 참조.

## 4. 상태 변경

### `state.js` 추가 필드
```js
currentStage: 1,    // 현재 단계 번호 (1~5)
```

### `config.js` 추가
```js
const STAGES = [
  {
    id: 1,
    name: "방구석",
    title: "BEDROOM PRODUCER",
    fameReq: 0,
    iconId: "stage-icon-1",
    gradient: "linear-gradient(180deg, #0e0a1a 0%, #161028 25%, #1f1638 55%, #2a1d48 100%)",
  },
  {
    id: 2,
    name: "작업실",
    title: "HOME STUDIO ARTIST",
    fameReq: 50,
    iconId: "stage-icon-2",
    gradient: "linear-gradient(180deg, #0a1420 0%, #0d1b2a 25%, #1a3a4a 55%, #2a6f7f 100%)",
  },
  {
    id: 3,
    name: "스튜디오",
    title: "PRO STUDIO PRODUCER",
    fameReq: 200,
    iconId: "stage-icon-3",
    gradient: "linear-gradient(180deg, #1a1410 0%, #2a1f15 25%, #6b3f1a 55%, #f4a261 100%)",
  },
  {
    id: 4,
    name: "레이블",
    title: "LABEL EXECUTIVE",
    fameReq: 500,
    iconId: "stage-icon-4",
    gradient: "linear-gradient(180deg, #1a0f0a 0%, #2a1810 25%, #8a4f2a 55%, #f2cc8f 100%)",
  },
  {
    id: 5,
    name: "탑 프로듀서",
    title: "LEGENDARY PRODUCER",
    fameReq: 2000,
    iconId: "stage-icon-5",
    gradient: "linear-gradient(180deg, #0a0a0a 0%, #1a1510 25%, #5a4a1a 55%, #d4af37 100%)",
  },
];
```

## 5. 구현 인터페이스

### `main.js` 함수
```js
function checkStageAdvance() {
  // gs.fame 기준으로 도달 가능한 최고 단계 찾기
  // gs.currentStage보다 높으면 단계별로 순차 승급 애니메이션 실행
}
```

### `ui.js` 함수
```js
function renderStage() {
  // gs.currentStage에 해당하는 STAGES 엔트리로
  // 배경 gradient, 타이틀 텍스트, 뱃지 텍스트, 아이콘 업데이트
}

function playStageAdvanceAnimation(newStage) {
  // 뱃지 글로우 펄스 2초, 토스트 알림
}
```

## 6. 기존 코드 통합 지점

- `main.js:releaseTrack()` 내 `gs.fame += tier.fameGain` 직후 → `checkStageAdvance()` 호출
- `main.js:DOMContentLoaded` 내 `renderAll()` 이후 → `renderStage()` 호출
- `state.js:createDefaultState()` → `currentStage: 1` 추가
- `index.html:body` 직후 → SVG symbol defs 추가

## 7. 제외 범위 (YAGNI)

- ❌ 모든 이모지 → SVG 교체 (별도 작업)
- ❌ 스테이지별 새 장비/배경 그림 (별도 작업)
- ❌ 단계 다운그레이드 (Fame 손실 시 단계 유지)
- ❌ 단계별 게임 로직 변화 (보너스 배수 등) — 이번엔 순수 테마 변화만
