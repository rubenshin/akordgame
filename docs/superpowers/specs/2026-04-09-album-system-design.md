# 앨범 시스템 설계서

## 개요
플레이어가 미발매 트랙을 묶어 앨범으로 발매하는 시스템. 같은 타입으로 통일하면 큰 보상, 섞으면 작은 보상. Fame 30에서 해금.

## 1. 트랙 타입 (4가지)

기존 10장르를 플레이 메커닉용으로 4타입에 매핑. 장르 텍스트는 Flavor로 유지.

| 타입 | 포함 장르 |
|------|-----------|
| **HIP-HOP** | Hip-hop, Trap, Boom Bap, Funk |
| **R&B** | R&B, Soul, Neo-Soul, Jazz |
| **POP** | Pop |
| **ELECTRONIC** | Lo-fi, Ambient |

트랙 제작 시 랜덤 장르 → 자동으로 타입 결정 → `track.type` 필드에 저장.

## 2. 앨범 규칙

- **최소 5곡, 최대 10곡**
- 수록 대상: `released === false` 이면서 `albumReleased === false` 인 트랙만
- 앨범 발매 시 수록곡은 `albumReleased = true` 로 마킹 (개별 발매 불가)
- **취소/수정 없음** — 선택 후 즉시 발매 (리스크 감수 요소)

## 3. 등급 매트릭스

`N` = 총 트랙 수, `dom` = 앨범 내 특정 타입의 최대 개수, `distinct` = 등장한 타입 수.

### 이스터에그 / 전설 등급 (전곡 단일 타입)
| N | dom | 등급 |
|---|-----|------|
| 10 | 10 | **SSS** 💎 |
| 9  | 9  | **S** |
| 8  | 8  | **A+** |
| 6~7 | N  | **A** |
| 5  | 5  | **B+** |

### 일반 등급
앞 이스터에그 조건에 해당하지 않는 경우:

1. **디버시티 캡**: `N ≥ 6` 이고 `distinct ≥ 3` → **최대 B** (더 올라가지 않음)
2. 그 외엔 `dom` 과 `N` 비율로:
   - `dom ≥ N - 1` (한 곡만 달라도) → **B+**
   - `dom ≥ N - 2` → **B**
   - `dom ≥ Math.ceil(N/2)` → **C**
   - 그 미만 → **E**

### 등급 요약 테이블 (자주 나올 케이스)
| 수록곡 | 구성 예시 | 등급 |
|--------|-----------|------|
| 5 | 5-0-0-0 | B+ |
| 5 | 4-1-0-0 | B+ |
| 5 | 3-2-0-0 | B |
| 5 | 3-1-1-0 | C |
| 5 | 2-2-1-0 | E |
| 6 | 6-0-0-0 | A |
| 6 | 5-1-0-0 | B+ |
| 6 | 4-2-0-0 | B |
| 6 | 4-1-1-0 | B (diversity cap) |
| 6 | 2-2-2-0 | B (diversity cap) |
| 8 | 8-0-0-0 | A+ |
| 8 | 7-1-0-0 | B+ |
| 10 | 10-0-0-0 | **SSS** |
| 10 | 9-1-0-0 | B+ |

## 4. 보상 공식

### 성공 시
`moneyGain = CONFIG.ALBUM_BASE_MONEY × grade.moneyMult × N × gs.allMultiplier`
`fameGain  = grade.fameGain`

`CONFIG.ALBUM_BASE_MONEY = 10000`

| 등급 | moneyMult | fameGain |
|------|-----------|----------|
| SSS  | 50        | 2000 |
| S    | 20        | 600 |
| A+   | 10        | 300 |
| A    | 6         | 180 |
| B+   | 4         | 100 |
| B    | 2.5       | 60 |
| C    | 1         | 25 |
| E    | 0.5       | 10 |

### 성공률
단순화: **무조건 성공**. 앨범은 트랙 선택 자체가 전략이므로 RNG 실패 없음. (기존 개별 발매와 차별화)

## 5. UI

### 5.1 TRACKS 탭 토글
TRACKS 탭 최상단에 세그먼티드 컨트롤:
```
[ 트랙 ]  [ 앨범 ]
```
- 기본 선택: 트랙
- Fame < 30 이면 "앨범" 토글 비활성 + 툴팁 "Fame 30에서 해금"

### 5.2 앨범 뷰 (토글 선택 시)
- 상단: `+ 새 앨범 제작` 버튼 (미발매 트랙 5개 미만이면 비활성 + "5곡 이상 필요")
- 하단: 기존 발매 앨범 카드 리스트 (최신순)
  - 카드 내용: 앨범 이름, 등급 뱃지 (대형, 컬러), 수록곡 N개, 획득 보상
  - 카드 배경 그라데이션은 등급 색상 기반

### 5.3 앨범 제작 모달
- **제목**: "새 앨범 제작"
- **트랙 선택 섹션**: 미발매 트랙 리스트, 각 트랙에 체크박스 + 타입 뱃지 (색상 있는 칩)
- **실시간 요약 바** (하단 고정):
  - 선택한 곡 수 `N / 10`
  - 타입 구성 도넛 또는 가로 바 (4색)
  - 예상 등급 (대형 글자, 컬러)
- **하단 버튼**: [취소] [발매 (N곡)] — 선택 수가 5~10 범위 밖이면 비활성

### 5.4 앨범 이름 자동 생성
기존 `TRACK_NAMES` 풀 재사용: `{adjective} {noun}` 형식 (예: "새벽 서울")

## 6. 타입별 컬러 (뱃지/차트)
| 타입 | 색상 |
|------|------|
| HIP-HOP | `#e898bf` (핑크) |
| R&B | `#a78bca` (퍼플) |
| POP | `#f0a030` (주황) |
| ELECTRONIC | `#8ac4e8` (블루) |

## 7. 등급 뱃지 컬러
기존 트랙 `.q-*` 클래스 확장해서 재사용:
- SSS → 그라데이션 (골드+실버 pulse)
- S → `#f0a030` (금색)
- A+, A → `#e898bf` (핑크)
- B+ → `#a8e88a` (그린)
- B → `#8ac4e8` (블루)
- C → `#a78bca` (퍼플)
- E → `#888` (회색)

## 8. 해금 통합
- 기존 `SYSTEM_UNLOCKS`의 `album` 항목 유지 (Fame 30 조건)
- `unlockSystem("album")` 만 호출돼도 괜찮지만, **Fame ≥ 30** 만 체크해서 즉시 사용 가능하게 할 것
  - 즉 STUDIO 탭에서 해금 버튼 누르는 절차는 Optional, Fame 조건 자체가 gate

## 9. 상태/설정 변경

### `config.js` 추가
```js
ALBUM_UNLOCK_FAME: 30,
ALBUM_MIN_TRACKS: 5,
ALBUM_MAX_TRACKS: 10,
ALBUM_BASE_MONEY: 10000,

const TRACK_TYPES = [
  { id: "hiphop",     name: "HIP-HOP",    color: "#e898bf" },
  { id: "rnb",        name: "R&B",        color: "#a78bca" },
  { id: "pop",        name: "POP",        color: "#f0a030" },
  { id: "electronic", name: "ELECTRONIC", color: "#8ac4e8" },
];

// Genre → Type mapping (for existing TRACK_NAMES.genres)
const GENRE_TO_TYPE = {
  "Hip-hop": "hiphop", "Trap": "hiphop", "Funk": "hiphop",
  "R&B": "rnb", "Soul": "rnb", "Neo-Soul": "rnb", "Jazz": "rnb",
  "Pop": "pop",
  "Lo-fi": "electronic", "Ambient": "electronic",
};

const ALBUM_GRADES = {
  SSS: { label: "SSS", moneyMult: 50, fameGain: 2000 },
  S:   { label: "S",   moneyMult: 20, fameGain: 600 },
  "A+":{ label: "A+",  moneyMult: 10, fameGain: 300 },
  A:   { label: "A",   moneyMult: 6,  fameGain: 180 },
  "B+":{ label: "B+",  moneyMult: 4,  fameGain: 100 },
  B:   { label: "B",   moneyMult: 2.5, fameGain: 60 },
  C:   { label: "C",   moneyMult: 1,  fameGain: 25 },
  E:   { label: "E",   moneyMult: 0.5, fameGain: 10 },
};
```

### `state.js` 추가
```js
albums: [],           // 발매된 앨범 리스트
nextAlbumId: 1,
```

### `track` 필드 추가
```js
type: "hiphop" | "rnb" | "pop" | "electronic",  // 제작 시 genre 매핑
albumReleased: false,  // 앨범에 수록되어 발매됨
```

### `album` 객체 구조
```js
{
  id: number,
  name: string,             // "새벽 서울"
  trackIds: [number],       // 수록곡 ID
  trackCount: number,
  dom: number,              // 최대 단일 타입 개수
  distinct: number,         // 등장한 타입 수
  grade: string,            // "A+", "SSS", etc.
  moneyGain: number,
  fameGain: number,
  createdAt: number,
}
```

## 10. 구현 인터페이스

### `config.js`
- TRACK_TYPES, GENRE_TO_TYPE, ALBUM_GRADES, 관련 상수 추가

### `main.js`
- `makeTrack()` 수정: 생성 시 `type` 할당
- `createAlbum(selectedTrackIds)` — 신규 함수
- `computeAlbumGrade(tracks)` — 신규 순수 함수 (등급 매트릭스 로직)
- 이벤트 핸들러: 탭 토글, 앨범 모달 open/close, 트랙 체크박스, 발매 버튼

### `ui.js`
- `renderTracksTab()` 수정: 상단에 토글 추가, 토글 상태에 따라 트랙/앨범 뷰 렌더
- `renderAlbumView()` — 신규
- `openAlbumModal()`, `closeAlbumModal()` — 신규
- `updateAlbumModalSummary()` — 체크박스 변경 시 예상 등급 업데이트
- 트랙 리스트에 타입 뱃지 표시 (작은 칩)

### `css/style.css`
- 토글 컨트롤 스타일
- 타입 뱃지 칩 (4색)
- 앨범 카드 (등급별 그라데이션)
- 앨범 모달 (트랙 리스트, 요약 바)
- SSS 등급 pulse 애니메이션

## 11. 기존 데이터 마이그레이션

기존 저장된 트랙에는 `type` 필드가 없음. `loadGame()` 후 `gs.tracks`를 순회하며 `type` 미설정인 경우 `genre` 기반으로 할당. `GENRE_TO_TYPE[track.genre]` 매핑 없으면 `"electronic"` 기본값.

## 12. 제외 범위 (YAGNI)

- ❌ 앨범 작업중 보관 (초안 → 발매) — 즉시 발매만
- ❌ 앨범 커버 아트
- ❌ 앨범 플레이리스트 UI (수록곡 상세 보기)
- ❌ 유물 시스템 연동 ("명반" → 유물 드롭) — 유물 시스템 자체가 나중 작업
- ❌ 앨범 실패 확률 — 단순화를 위해 무조건 성공
