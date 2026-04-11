"use strict";

const CONFIG = {
  BASE_CLICK_MONEY: 100,
  VIBE_PER_CLICK: 3,
  VIBE_MAX: 500,
  FEVER_DURATION: 8000,
  FEVER_MULTIPLIER: 2,
  BASE_IDLE_MONEY: 80,
  IDLE_INTERVAL: 1000,
  SAVE_KEY: "akord_save",
  AUTO_SAVE_INTERVAL: 30000,
  RELEASE_QUALITY_THRESHOLDS: [
    { minSkill: 0,   label: "F", fameGain: 0,  fameLoss: 5,  moneyMult: 0.2, successRate: 0.2 },
    { minSkill: 10,  label: "D", fameGain: 2,  fameLoss: 3,  moneyMult: 0.5, successRate: 0.4 },
    { minSkill: 25,  label: "C", fameGain: 5,  fameLoss: 1,  moneyMult: 1.0, successRate: 0.6 },
    { minSkill: 50,  label: "B", fameGain: 10, fameLoss: 0,  moneyMult: 2.0, successRate: 0.8 },
    { minSkill: 80,  label: "A", fameGain: 20, fameLoss: 0,  moneyMult: 4.0, successRate: 0.95 },
    { minSkill: 120, label: "S", fameGain: 50, fameLoss: 0,  moneyMult: 8.0, successRate: 1.0 },
  ],
  ENHANCE_SKILL_COST: 5,
  ENHANCE_SUCCESS_RATE: 0.6,
  BASE_TRACK_COST: 5000,
  TRACK_COST_GROWTH: 1.04,
  NAME_CHANGE_COST: 500000,
  NAME_MIN_LENGTH: 2,
  NAME_MAX_LENGTH: 8,
  NAME_FREE_CHANGES: 1,
  ALBUM_UNLOCK_FAME: 30,
  ALBUM_MIN_TRACKS: 5,
  ALBUM_MAX_TRACKS: 10,
  ALBUM_BASE_MONEY: 10000,
  EVENT_CHECK_INTERVAL: 90000,
  EVENT_TRIGGER_CHANCE: 0.3,
  EVENT_UNLOCK_FAME: 10,
  EVENT_CHOICE_RATIO: 0.3,
  RELIC_UNLOCK_FAME: 100,
  PET_UNLOCK_FAME: 200,
  COLLAB_UNLOCK_FAME: 500,
  FEED_AUTO_INTERVAL: 300000,
  FEED_PACK_SIZE: 10,
  FEED_PACK_PRICE: 50000,
  MU_PRICE: 1000000000,
  MU_STONES: 5,
};

// ── Stage Progression ─────────────────────────────────────────────────────
// Career stages that evolve visually as Fame grows.
// Palettes: restrained, album-cover aesthetic. Only the bottom of each
// gradient hints at the stage's signature hue — keeps UI text readable
// and lets bottom panel's dark overlay sit cleanly on top.
const STAGES = [
  {
    id: 1,
    name: "방구석",
    title: "BEDROOM PRODUCER",
    fameReq: 0,
    icon: "🎧",
    accent: "#a78bca",
    gradient: "linear-gradient(180deg, #0e0a1a 0%, #161028 30%, #1f1638 65%, #2a1d48 100%)",
  },
  {
    id: 2,
    name: "작업실",
    title: "HOME STUDIO ARTIST",
    fameReq: 50,
    icon: "🖥️",
    accent: "#8ab4d8",
    gradient: "linear-gradient(180deg, #0a111c 0%, #0f1c2b 30%, #162e42 65%, #1f4a5e 100%)",
  },
  {
    id: 3,
    name: "스튜디오",
    title: "PRO STUDIO PRODUCER",
    fameReq: 200,
    icon: "🎙️",
    accent: "#c89070",
    gradient: "linear-gradient(180deg, #120c08 0%, #1e140c 30%, #3a2416 65%, #6b3820 100%)",
  },
  {
    id: 4,
    name: "레이블",
    title: "LABEL EXECUTIVE",
    fameReq: 500,
    icon: "🏢",
    accent: "#e0c48a",
    gradient: "linear-gradient(180deg, #130e0a 0%, #20180f 30%, #3e2d1b 65%, #78552e 100%)",
  },
  {
    id: 5,
    name: "탑 프로듀서",
    title: "LEGENDARY PRODUCER",
    fameReq: 2000,
    icon: "👑",
    accent: "#d4b05a",
    gradient: "linear-gradient(180deg, #070707 0%, #12100a 30%, #2a2315 65%, #5a4720 100%)",
  },
];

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

const SHOP_ITEMS = [
  { id: "headphones",    name: "모니터 헤드폰",      icon: "🎧", desc: "트랙 제작 시 Skill +1 추가", price: 10000,      effect: { skillPerTrack: 1 } },
  { id: "midi",          name: "미디 키보드",         icon: "🎹", desc: "트랙 퀄리티 +1등급",     price: 20000,      effect: { trackBonus: 1 } },
  { id: "daw",           name: "DAW 정품",            icon: "💻", desc: "자동 수익 x2",           price: 50000,      effect: { idleMult: 2 } },
  { id: "monitor",       name: "모니터 스피커",       icon: "🔊", desc: "강화 성공률 +15%",        price: 150000,     effect: { enhanceBonus: 0.15 } },
  { id: "mpc",           name: "MPC",                 icon: "🎛️", desc: "트랙 퀄리티 +2등급",     price: 1000000,    effect: { trackBonus: 2 } },
  { id: "macpro",        name: "Mac Pro",             icon: "🖥️", desc: "클릭 수익 x2",           price: 3000000,    effect: { clickMult: 2 } },
  { id: "ssl",           name: "SSL 콘솔",            icon: "🎚️", desc: "트랙 퀄리티 +3등급",     price: 50000000,   effect: { trackBonus: 3 } },
  { id: "label",         name: "레이블 설립",         icon: "🏛️", desc: "전체 수익 x3",           price: 200000000,  effect: { allMult: 3 } },
];

const BASE_TRACK_COST = 5000; // 트랙 제작 기본 비용

const STUDIO_UPGRADES = [
  { id: "soundproof",   name: "방음 처리",          icon: "🔇", desc: "트랙 제작 비용 -30%",              price: 500000,     effect: { trackCostMult: 0.7 } },
  { id: "dual_monitor", name: "듀얼 모니터",         icon: "🖥️", desc: "동시 트랙 슬롯 +1",               price: 2000000,    effect: { trackSlots: 1 } },
  { id: "pro_studio",   name: "스튜디오 임대",       icon: "🏢", desc: "트랙 기본 퀄리티 +20, 강화 -2SP",  price: 10000000,   effect: { baseQuality: 20, enhanceCostReduce: 2 } },
  { id: "mastering",    name: "마스터링룸",           icon: "🎛️", desc: "발매 성공률 +15%",                price: 50000000,   effect: { releaseBonus: 0.15 } },
  { id: "worldclass",   name: "월드클래스 스튜디오", icon: "🌟", desc: "전체 효과 x2",                   price: 1000000000, effect: { allMult: 2 } },
];

const SYSTEM_UNLOCKS = [
  { id: "album",  name: "앨범 제작",   icon: "💿", desc: "트랙을 묶어 앨범 발매",     condition: { fame: 30 } },
  { id: "relic",  name: "유물 시스템", icon: "🏺", desc: "귀한 유물로 강력한 보너스",  condition: { fame: 100 } },
  { id: "pet",    name: "펫 시스템",   icon: "🐱", desc: "동반자와 함께 성장",         condition: { fame: 200 } },
  { id: "collab", name: "콜라보",      icon: "🎪", desc: "다른 아티스트와 협업",       condition: { fame: 500 } },
];

const UPGRADES = [
  // Click tiers
  { id: "click1", name: "비트 작업 강화 I",    desc: "클릭당 +50원",         price: 5000,       effect: { clickBonus: 50 } },
  { id: "click2", name: "비트 작업 강화 II",   desc: "클릭당 +150원",        price: 20000,      effect: { clickBonus: 150 } },
  { id: "click3", name: "비트 작업 강화 III",  desc: "클릭당 +500원",        price: 80000,      effect: { clickBonus: 500 } },
  { id: "click4", name: "비트 작업 강화 IV",   desc: "클릭당 +2,000원",      price: 300000,     effect: { clickBonus: 2000 } },
  { id: "click5", name: "비트 작업 강화 V",    desc: "클릭당 +10,000원",     price: 1500000,    effect: { clickBonus: 10000 } },
  { id: "click6", name: "비트 작업 강화 VI",   desc: "클릭당 +50,000원",     price: 15000000,   effect: { clickBonus: 50000 } },
  { id: "click7", name: "비트 작업 강화 VII",  desc: "클릭당 +300,000원",    price: 100000000,  effect: { clickBonus: 300000 } },
  { id: "click8", name: "비트 작업 강화 VIII", desc: "클릭당 +2,000,000원",  price: 1000000000, effect: { clickBonus: 2000000 } },
  // Idle tiers (new upgrade type)
  { id: "idle1",  name: "자동 수익 강화 I",    desc: "자동 +2,000원/분",      price: 5000000,   effect: { idleBonus: 2000 } },
  { id: "idle2",  name: "자동 수익 강화 II",   desc: "자동 +30,000원/분",     price: 50000000,  effect: { idleBonus: 30000 } },
  { id: "idle3",  name: "자동 수익 강화 III",  desc: "자동 +500,000원/분",    price: 500000000, effect: { idleBonus: 500000 } },
  // Vibe tiers
  { id: "vibe1",  name: "바이브 부스터 I",     desc: "클릭당 Vibe +2",       price: 8000,       effect: { vibeBonus: 2 } },
  { id: "vibe2",  name: "바이브 부스터 II",    desc: "클릭당 Vibe +5",       price: 50000,      effect: { vibeBonus: 5 } },
  { id: "vibe3",  name: "바이브 부스터 III",   desc: "클릭당 Vibe +10",      price: 50000000,   effect: { vibeBonus: 10 } },
  // Fever tiers
  { id: "fever1", name: "피버 연장 I",         desc: "피버 +4초",            price: 30000,      effect: { feverBonus: 4000 } },
  { id: "fever2", name: "피버 연장 II",        desc: "피버 +8초",            price: 200000,     effect: { feverBonus: 8000 } },
  { id: "fever3", name: "피버 연장 III",       desc: "피버 +15초",           price: 300000000,  effect: { feverBonus: 15000 } },
];

const TRACK_NAMES = {
  adjectives: ["새벽", "차가운", "따뜻한", "몽환적인", "비 오는", "깊은", "고요한", "붉은", "푸른", "어둠 속"],
  nouns: ["감성", "밤", "노을", "기억", "바다", "도시", "꿈", "빛", "그림자", "서울"],
  genres: ["Lo-fi", "R&B", "Hip-hop", "Soul", "Jazz", "Trap", "Ambient", "Pop", "Funk", "Neo-Soul"],
};

// ── Song Pool (real song titles per type) ───────────────────────────────────
// Tracks pull from these pools. The type is determined by which pool
// the song came from — players don't see the type until after album release.
// Music-literate players will recognize songs and cluster them correctly.
const SONG_POOL = {
  hiphop: [
    // International
    "N.Y. State of Mind", "Juicy", "99 Problems", "Lose Yourself", "HUMBLE.",
    "DNA.", "Alright", "Money Trees", "SICKO MODE", "goosebumps",
    "Stronger", "Jesus Walks", "Power", "God's Plan", "Started From The Bottom",
    "California Love", "Changes", "Still D.R.E.", "The Next Episode", "Gin and Juice",
    "In Da Club", "Ms. Jackson", "C.R.E.A.M.", "Mask Off", "No Role Modelz",
    // Korean
    "Dali, Van, Picasso", "Nowitzki", "Time Travel", "January", "이사짐센터",
    "Break", "Fly", "초인", "BAAAM", "Ring My Bell",
    "The Anecdote", "나를 책임져", "111%", "Monster", "자화상",
  ],
  rnb: [
    // International
    "Pink + White", "Thinkin Bout You", "Nights", "Self Control", "Chanel",
    "Best Part", "Get You", "Japanese Denim", "Blessed", "Peaches",
    "Adorn", "Sure Thing", "Come Through and Chill", "Good Days", "Drew Barrymore",
    "Location", "Talk", "Focus", "W.A.Y.S.", "Heartbreak Anniversary",
    "All Mine", "Ex-Factor", "Lady", "On & On", "Pretty Wings",
    // Korean
    "Beautiful", "잊어버리지마", "Lay Back", "Oasis", "Hug Me",
    "Instagram", "Pour Up", "D (half moon)", "어른 아이", "Dayfly",
    "Make Up", "너를 만나", "비도 오고 그래서", "Don't Know You", "모든 날, 모든 순간",
  ],
  pop: [
    // International
    "Blinding Lights", "Save Your Tears", "Levitating", "Don't Start Now", "As It Was",
    "Watermelon Sugar", "Anti-Hero", "Cruel Summer", "7 rings", "thank u, next",
    "Bad Guy", "Happier Than Ever", "drivers license", "good 4 u", "Shape of You",
    "Rolling in the Deep", "Someone Like You", "Uptown Funk", "24K Magic", "Single Ladies",
    "Bad Romance", "Shallow", "Firework", "Umbrella", "Diamonds",
    // Korean
    "Love Wins All", "Blueming", "밤편지", "Eight", "좋은 날",
    "Super Shy", "Attention", "Hype Boy", "OMG", "Ditto",
    "Antifragile", "LOVE DIVE", "Fancy", "Feel Special", "Dynamite",
    "Spring Day", "Next Level", "Tomboy", "How You Like That", "Psycho",
  ],
  electronic: [
    // International
    "One More Time", "Around the World", "Get Lucky", "Harder Better Faster Stronger", "Instant Crush",
    "Strobe", "Ghosts 'n' Stuff", "Clarity", "Summer", "Feel So Close",
    "Never Be Like You", "Say It", "Kerala", "Migration", "Awake",
    "Midnight City", "Outro", "Latch", "White Noise", "10%",
    "Say My Name", "A Moment Apart", "Shelter", "Goodbye To A World", "Avril 14th",
    // Korean / indie electronic
    "Everything", "Antifreeze", "로맨티스트", "TOMBOY", "Wi Ing Wi Ing",
    "Gondry", "Citizen Kane", "60's Cardin", "Pacific", "Paint It Gold",
    "Disco Elevator", "Tour", "New Day", "와리가리", "기다린 만큼 더",
  ],
};

// ── Album Name Pool (aesthetic generated names) ─────────────────────────────
const ALBUM_NAMES = [
  // English
  "Afterglow", "Midnight Traffic", "Low Horizon", "Voyager", "Third Avenue",
  "Amber Days", "Violet Hour", "Silver Season", "Glass Walls", "Aftertaste",
  "Blueprint", "Cinema", "Fade to Black", "Late Nights", "Neon Studies",
  "Polaroid", "Sunlit", "Unknown Caller", "Ocean Mass", "Spring Ephemera",
  "Parallel", "Overnight", "Slow Motion", "Marlboro Nights", "Eastside",
  // Korean
  "새벽 세션", "밤 운전", "오후 5시", "주말의 발견", "무중력",
  "네온 로드", "여름 감기", "겨울 산책", "가을 외투", "소매자락",
  "유리창", "파랑새", "공터", "계단", "오후의 빛",
  "불면", "첫차", "환승", "새벽 두 시", "우산",
  "서울 시네마", "회현동", "이태원 프리덤", "종로 3가", "한강",
];

// ── Random Events ──────────────────────────────────────────────────────────
// Effects are resolved in main.js applyEventEffect().
// Money effects scale with gs.idleMoneyPerMin to stay balanced at all stages.
const SIMPLE_EVENTS = [
  { id: "viral",    icon: "🔥",  name: "바이럴 틱톡",     effect: { moneyMult: 5 } },
  { id: "radio",    icon: "📻",  name: "라디오 픽업",     effect: { moneyMult: 2, fame: 5 } },
  { id: "donate",   icon: "💰",  name: "팬 후원",         effect: { moneyMult: 1 } },
  { id: "inspire",  icon: "💡",  name: "영감 번뜩임",     effect: { skill: 15, vibeFull: true } },
  { id: "feedback", icon: "🎯",  name: "피드백 굿",       effect: { luckyEnhance: true } },
  { id: "crash",    icon: "💥",  name: "하드디스크 고장", effect: { moneyLossPct: 0.02 } },
  { id: "slump",    icon: "🌧️",  name: "슬럼프",          effect: { slumpMs: 30000 } },
  { id: "burnout",  icon: "😴",  name: "번아웃",          effect: { skill: -10 } },
];

const CHOICE_EVENTS = [
  {
    id: "feature_offer",
    icon: "🎤",
    title: "무명 래퍼 피처링 제안",
    desc: "신예 힙합 래퍼가 네 비트에 피처링하고 싶대. 해볼래?",
    outcomes: [
      { chance: 0.6, toast: "곡이 터졌다! 🔥", effect: { moneyMult: 10, fame: 30 } },
      { chance: 0.4, toast: "반응이 시큰둥...", effect: { fame: -5 } },
    ],
  },
  {
    id: "shady_label",
    icon: "📝",
    title: "정체불명 레이블 계약",
    desc: "처음 듣는 레이블에서 계약 제안이 왔다. 싸인할래?",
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
    desc: "소규모 공연장에서 라이브 제안이 왔다. 나갈래?",
    outcomes: [
      { chance: 0.7, toast: "무대 성공적!", effect: { fame: 15, skill: 10 } },
      { chance: 0.3, toast: "망해버린 무대...", effect: { fame: -3 } },
    ],
  },
  {
    id: "influencer_dm",
    icon: "📱",
    title: "인플루언서 DM",
    desc: "SNS 인플루언서가 네 곡을 쓰고 싶대. 넘겨줄래?",
    outcomes: [
      { chance: 0.5, toast: "바이럴 대박!", effect: { moneyMult: 25, fame: 30 } },
      { chance: 0.5, toast: "정작 안 올림...", effect: {} },
    ],
  },
];

// ── Relic System ───────────────────────────────────────────────────────────
// Drop probability per album grade. SSS always drops a Legendary.
const RELIC_DROP_RATES = {
  "E":   0,
  "C":   0.02,
  "B":   0.08,
  "B+":  0.20,
  "A":   0.40,
  "A+":  0.60,
  "S":   0.85,
  "SSS": 1.0,
};

// Rarity weights once a drop rolls successfully (weights sum to 100).
const RELIC_RARITY_WEIGHTS = {
  "C":   { common: 80, rare: 20, epic: 0,  legendary: 0 },
  "B":   { common: 80, rare: 20, epic: 0,  legendary: 0 },
  "B+":  { common: 80, rare: 20, epic: 0,  legendary: 0 },
  "A":   { common: 40, rare: 40, epic: 18, legendary: 2 },
  "A+":  { common: 40, rare: 40, epic: 18, legendary: 2 },
  "S":   { common: 15, rare: 40, epic: 35, legendary: 10 },
  "SSS": { common: 0,  rare: 0,  epic: 0,  legendary: 100 },
};

const RELICS = [
  // Common (4)
  { id: "old_headphones",  rarity: "common",    icon: "🎧", name: "낡은 헤드폰",    desc: "클릭 수익 ×1.2",       effect: { clickMult: 1.2 } },
  { id: "dusty_lp",        rarity: "common",    icon: "💿", name: "먼지 쌓인 LP",   desc: "자동 수익 ×1.2",       effect: { idleMult: 1.2 } },
  { id: "scribbled_notes", rarity: "common",    icon: "📓", name: "낙서된 노트",    desc: "트랙 제작 시 Skill +1", effect: { skillPerTrack: 1 } },
  { id: "used_metronome",  rarity: "common",    icon: "⏱️", name: "중고 메트로놈",  desc: "클릭당 Vibe +1",        effect: { vibeBonus: 1 } },
  // Rare (4)
  { id: "vintage_cassette", rarity: "rare",     icon: "📼", name: "빈티지 카세트",  desc: "클릭 수익 ×1.5",       effect: { clickMult: 1.5 } },
  { id: "turntable_1970",   rarity: "rare",     icon: "🎛️", name: "1970 턴테이블",  desc: "자동 수익 ×1.5",       effect: { idleMult: 1.5 } },
  { id: "lyric_book",       rarity: "rare",     icon: "📖", name: "가사집",         desc: "트랙 퀄리티 +5",       effect: { trackBonus: 5 } },
  { id: "signature_pen",    rarity: "rare",     icon: "🖋️", name: "시그너처 펜",    desc: "강화 성공률 +10%",     effect: { enhanceBonus: 0.10 } },
  // Epic (4)
  { id: "golden_lp",        rarity: "epic",     icon: "🌟", name: "금빛 LP",        desc: "자동 수익 ×2",         effect: { idleMult: 2 } },
  { id: "legend_mic",       rarity: "epic",     icon: "🎙️", name: "레전드 마이크",  desc: "트랙 퀄리티 +15",      effect: { trackBonus: 15 } },
  { id: "golden_beat_pad",  rarity: "epic",     icon: "🪘", name: "황금 비트패드",  desc: "클릭 수익 ×2",         effect: { clickMult: 2 } },
  { id: "release_signature",rarity: "epic",     icon: "✒️", name: "발매 서명",      desc: "발매 성공률 +15%",     effect: { releaseBonus: 0.15 } },
  // Legendary (2)
  { id: "grammy_trophy",     rarity: "legendary", icon: "🏆", name: "그래미 트로피",    desc: "Fame 획득 ×2",    effect: { fameMult: 2 } },
  { id: "hall_of_fame_badge", rarity: "legendary", icon: "🥇", name: "명예의 전당 뱃지", desc: "전체 수익 ×2",    effect: { allMult: 2 } },
];

// ── Pet System ─────────────────────────────────────────────────────────────
// Pets are bought from shop (money), enhanced with feed, evolved with stones.
// Only one pet is active at a time (gs.activePetId). Mu is the easter-egg
// legendary — no evolution, no leveling, just pure power.
const PETS = [
  {
    id: "titan",
    imgPrefix: "mon",
    role: "clickMult",
    buyPrice: 30000000,
    stages: [
      { name: "하드힛",        baseClickMult: 1.3 },
      { name: "파워블로우",     baseClickMult: 2.0 },
      { name: "타이탄 피스트",  baseClickMult: 3.0 },
    ],
  },
  {
    id: "fire",
    imgPrefix: "monkey",
    role: "fameMult",
    buyPrice: 40000000,
    stages: [
      { name: "스파크 몽",    baseFameMult: 1.3 },
      { name: "파이어 몽키",  baseFameMult: 1.8 },
      { name: "인페르노",     baseFameMult: 2.5 },
    ],
  },
  {
    id: "aura",
    imgPrefix: "cat",
    role: "quality",
    buyPrice: 50000000,
    stages: [
      { name: "파동 캣",       baseTrackBonus: 3,  baseReleaseBonus: 0.05 },
      { name: "아우라 파이터", baseTrackBonus: 8,  baseReleaseBonus: 0.10 },
      { name: "웨이브 마스터", baseTrackBonus: 15, baseReleaseBonus: 0.20 },
    ],
  },
  {
    id: "cloud",
    imgPrefix: "bird",
    role: "idleMult",
    buyPrice: 60000000,
    stages: [
      { name: "구름이",     baseIdleMult: 1.4 },
      { name: "스트라토",   baseIdleMult: 2.0 },
      { name: "스카이 로드", baseIdleMult: 3.0 },
    ],
  },
  {
    id: "mu",
    imgPrefix: "legend",
    role: "legendary",
    buyPrice: 1000000000,
    stonesRequired: 5,
    stages: [
      { name: "뮤", baseAllMult: 5 },
    ],
  },
];

// Feed bonus per album grade (given on release)
const ALBUM_FEED_BONUS = {
  "E": 0, "C": 2, "B": 5, "B+": 5, "A": 10, "A+": 10, "S": 20, "SSS": 50,
};

// Evolution stones awarded on stage advance (key = new stage)
const STAGE_STONE_REWARD = { 2: 2, 3: 2, 4: 3, 5: 3 };

// Evolution costs (lv10 → next stage lv1)
const PET_EVOLVE_COSTS = [
  { money: 50000000,  feed: 30, stones: 1 },  // 0 → 1
  { money: 200000000, feed: 50, stones: 2 },  // 1 → 2
];

// ── Collab System ──────────────────────────────────────────────────────────
// Pay to instantly create a high-quality track with a featured artist.
// Cooldown prevents spam. Icon tier (Frank Ocean) lets player pick type.

// Songs where the listed artist appeared as a FEATURE/guest on someone
// else's track. Picked randomly on collab — the track is registered as-is
// (no extra "(feat. ...)" suffix since the title already implies the collab).
// Some may be imprecise; feel free to correct.
const COLLAB_SONG_POOL = {
  beenzino: [
    "Born Hater",          // Epik High ft. Beenzino, Verbal Jint, B.I, Mino, Bobby
    "Thirsty",             // Jay Park ft. Beenzino
    "You Know",            // Jay Park ft. Beenzino, Okasian
    "GGG",                 // Jay Park ft. Beenzino, Dok2
    "Lesson",              // Epik High ft. Beenzino
  ],
  dean: [
    "Limousine",           // BewhY ft. DEAN
    "Lonely",               // Jonghyun ft. DEAN
    "Darling",              // Eric Nam ft. DEAN
    "bye bye",             // Heize ft. DEAN
    "Love",                // Zico ft. DEAN
  ],
  dua_lipa: [
    "One Kiss",            // Calvin Harris & Dua Lipa
    "Prisoner",            // Miley Cyrus ft. Dua Lipa
    "Sweetest Pie",        // Megan Thee Stallion & Dua Lipa
    "Un Día (One Day)",    // J Balvin, Bad Bunny, Tainy ft. Dua Lipa
    "Electricity",         // Silk City ft. Dua Lipa
  ],
  kaytranada: [
    "You're The One",      // Kaytranada x Syd
    "Glowed Up",           // Kaytranada ft. Anderson .Paak
    "Intimidated",         // Kaytranada ft. H.E.R.
    "Caution",             // Kaytranada ft. GoldLink
    "10%",                 // Kaytranada ft. Kali Uchis
  ],
  kendrick: [
    "Bad Blood",           // Taylor Swift ft. Kendrick Lamar
    "Don't Wanna Know",    // Maroon 5 ft. Kendrick Lamar
    "Goosebumps",          // Travis Scott ft. Kendrick Lamar
    "All The Stars",       // Kendrick Lamar & SZA
    "Love Game",           // Eminem ft. Kendrick Lamar
  ],
  daniel_caesar: [
    "Peaches",             // Justin Bieber ft. Daniel Caesar & Giveon
    "Open Hands",          // Jamila Woods ft. Daniel Caesar
    "Don't Forget",        // Mac Ayres ft. Daniel Caesar
    "Best Part",           // H.E.R. ft. Daniel Caesar
    "Pure",                // RINI ft. Daniel Caesar
  ],
  the_weeknd: [
    "Love Me Harder",      // Ariana Grande ft. The Weeknd
    "Lust for Life",       // Lana Del Rey ft. The Weeknd
    "Dark Times",          // Ed Sheeran ft. The Weeknd
    "Low Life",            // Future ft. The Weeknd
    "Power Is Power",      // SZA, The Weeknd, Travis Scott
  ],
  frank_ocean: [
    "No Church in the Wild", // Jay-Z & Kanye West ft. Frank Ocean
    "Oceans",                // Jay-Z ft. Frank Ocean
    "Slide",                 // Calvin Harris ft. Frank Ocean, Migos
    "Sunflower",             // Tyler, The Creator ft. Steve Lacy (+ Frank vibe)
    "911 / Mr. Lonely",      // Tyler, The Creator ft. Frank Ocean, Steve Lacy
  ],
};

const COLLAB_ARTISTS = [
  // Rising — 5천만원, 5분쿨, +30
  { id: "beenzino",   name: "Beenzino",   tier: "rising", type: "hiphop",     cost: 50000000, cooldownMs: 300000, baseQuality: 30 },
  { id: "dean",       name: "DEAN",       tier: "rising", type: "rnb",        cost: 50000000, cooldownMs: 300000, baseQuality: 30 },
  { id: "dua_lipa",   name: "Dua Lipa",   tier: "rising", type: "pop",        cost: 50000000, cooldownMs: 300000, baseQuality: 30 },
  { id: "kaytranada", name: "Kaytranada", tier: "rising", type: "electronic", cost: 50000000, cooldownMs: 300000, baseQuality: 30 },
  // Pro — 10억, 15분쿨, +70
  { id: "kendrick",      name: "Kendrick Lamar", tier: "pro", type: "hiphop", cost: 1000000000, cooldownMs: 900000, baseQuality: 70 },
  { id: "daniel_caesar", name: "Daniel Caesar",  tier: "pro", type: "rnb",    cost: 1000000000, cooldownMs: 900000, baseQuality: 70 },
  { id: "the_weeknd",    name: "The Weeknd",     tier: "pro", type: "pop",    cost: 1000000000, cooldownMs: 900000, baseQuality: 70 },
  // Icon — 150억, 30분쿨, +150 (type picked by player)
  { id: "frank_ocean", name: "Frank Ocean", tier: "icon", type: null, cost: 15000000000, cooldownMs: 1800000, baseQuality: 150 },
];
