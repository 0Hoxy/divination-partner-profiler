#!/usr/bin/env node

import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
const fs = require("fs");
const path = require("path");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");
const READING_TEMPLATE = readJson(path.join(PROJECT_ROOT, "data", "partner-reading-template.json"));

function parseArgs(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) {
      out[key] = true;
    } else {
      out[key] = next;
      i++;
    }
  }
  return out;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, ""));
}

function readFirstJson(paths) {
  for (const filePath of paths) {
    if (fs.existsSync(filePath)) {
      return readJson(filePath);
    }
  }
  throw new Error(`None of the JSON files exist: ${paths.join(", ")}`);
}

function readOptionalJson(paths) {
  for (const filePath of paths) {
    if (fs.existsSync(filePath)) {
      return readJson(filePath);
    }
  }
  return null;
}

function writeUtf8(filePath, text) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, text, "utf8");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function list(values) {
  return Array.isArray(values) && values.length ? values.join(", ") : "-";
}

function fixed(value, digits = 2) {
  return Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : "-";
}

const elementKo = {
  wood: "목",
  fire: "화",
  earth: "토",
  metal: "금",
  water: "수"
};

const bandKo = {
  lower: "하위권",
  "lower-middle": "중하위권",
  middle: "중위권",
  "middle-upper": "중상위권",
  upper: "상위권"
};

const relativeAgeKo = {
  younger: "연하",
  older: "연상",
  "same-age range": "동갑권",
  "same-age to slightly older": "동갑권-약간 연상",
  "same-age to slightly younger": "동갑권-약간 연하"
};

const nationalityKo = {
  Japanese: "일본인",
  Korean: "한국인",
  "East Asian": "동아시아권"
};

const countryKo = {
  Korea: "한국",
  Japan: "일본",
  "East Asian context": "동아시아권"
};

const confidenceKo = {
  high: "높음",
  moderate: "중간",
  low: "낮음",
  "moderate-high": "중상"
};

const calendarKo = {
  solar: "양력",
  lunar: "음력",
  unknown: "달력 미상"
};

const metricLabels = {
  attractiveness_score: "외모 점수",
  social_magnetism: "사회적 매력",
  relationship_stability: "관계 안정성",
  warmth: "따뜻함",
  sharpness: "선명함",
  softness: "부드러움"
};

const phraseKo = {
  "cool-refined first impression with quiet warmth underneath": "차분하고 세련된 첫인상, 안쪽에 조용한 온기",
  "visible, warm, socially noticeable, but not fully settled": "눈에 띄고 따뜻하지만 아직 완전히 안정되지는 않은 인상",
  "minimal, cool-toned, refined": "미니멀하고 차분한 쿨톤 세련미",
  "warm, visible, lightly refined": "따뜻하고 눈에 띄며 가볍게 정돈된 분위기",
  "careful but loyal once trust is built": "초반에는 신중하지만 신뢰가 쌓이면 충실한 관계형",
  "quickly noticeable, active, possibly transitional": "빠르게 눈에 띄고 활동적이지만 전환기적 성격이 있는 관계형",
  "reserved, observant, emotionally contained": "절제되고 관찰적이며 감정을 쉽게 드러내지 않는 편",
  "balanced oval": "균형 잡힌 계란형",
  "soft oval with gentle cheek volume": "부드러운 볼륨감이 있는 계란형",
  "clean oval with a defined jawline": "턱선이 정리된 깔끔한 계란형",
  "calm, even eyes": "차분하고 균형 잡힌 눈매",
  "clear, focused eyes with a refined line": "맑고 집중감 있는 정돈된 눈매",
  "deep, magnetic eyes with a slightly sharp outer line": "깊고 끌림이 있으며 바깥선이 살짝 선명한 눈매",
  "balanced, natural nose": "균형 잡힌 자연스러운 코",
  "straight, neat nose bridge": "곧고 단정한 콧대",
  "restrained, composed mouth line": "절제되고 단정한 입선",
  "warmer and more expressive lips": "따뜻하고 표현감이 있는 입술",
  "cool clean oval with a narrower cheek plane and a defined central line": "차갑고 깔끔한 긴 계란형 얼굴, 볼 폭은 좁고 중심선이 또렷한 인상",
  "calm almond eyes with a controlled refined outer line": "차분한 아몬드형 눈매, 바깥선이 정돈되어 세련된 인상",
  "cleaner defined nose bridge with natural width": "자연스러운 폭을 유지하면서 콧대가 비교적 정리된 코",
  "warmer long oval with a compact chin and a more open social impression": "따뜻한 긴 계란형 얼굴, 턱은 작고 사회적으로 열린 인상",
  "slightly wider-set approachable almond eyes with warmer eye contact": "약간 여유 있게 배치된 아몬드형 눈매, 시선이 따뜻하고 접근성 있는 인상",
  "balanced natural nose with a softer bridge": "전체 균형이 자연스럽고 콧대가 부드러운 코",
  "slightly warmer half-smile with a relaxed mouth line": "입선이 편안하고 살짝 따뜻한 반미소",
  "mature and composed": "성숙하고 침착한 인상",
  "fresh but self-possessed": "신선하지만 자기중심이 잡힌 인상",
  "expressive warmth over a refined core": "기본은 정돈되어 있지만 표현에서는 따뜻함이 더 드러나는 편",
  "discernment": "분별력",
  "stability": "안정성",
  "composed loyalty": "차분한 충실함",
  "distance": "거리감",
  "overthinking": "생각이 많아지는 경향",
  "slow emotional opening": "느린 감정 개방",
  "visibility": "가시성",
  "chemistry": "끌림",
  "social timing": "사회적 타이밍",
  "fast attraction": "빠른 끌림",
  "unclear continuity": "지속성 불명확",
  "silver spouse palace": "은빛 배우자궁 상징",
  "quiet water depth": "조용한 수기운의 깊이",
  "hidden earth warmth": "숨은 토기운의 온기",
  "composed gaze": "차분한 시선",
  "peach-blossom fire": "도화성의 화기운",
  "spring wood motion": "봄 목기운의 움직임",
  "noticeable gaze": "눈에 띄는 시선",
  "moving social light": "움직이는 사회적 빛"
  ,
  "금-수 dominant": "금-수 기운이 우세한 차분한 분위기",
  "화-목 dominant": "화-목 기운이 우세한 밝고 움직이는 분위기",
  "A natural portrait with cool refined framing, composed eye contact, and restrained warmth.": "차분하고 정제된 프레이밍, 안정된 시선, 절제된 온기를 가진 자연스러운 실사 초상",
  "A natural portrait with warmer light, clearer social presence, and slight motion in the background.": "따뜻한 빛, 더 분명한 사회적 존재감, 배경의 약한 움직임을 가진 자연스러운 실사 초상"
};

function ko(value) {
  if (Array.isArray(value)) return value.map(ko).join(", ");
  const text = String(value ?? "-");
  return phraseKo[text] || text;
}

function koList(values) {
  return Array.isArray(values) && values.length ? values.map(ko).join(", ") : "-";
}

function metricComment(key, value, band) {
  if (key === "attractiveness_score") {
    return `${bandKo[band] ?? band} 기준. 과장된 미화보다 실제 평균대에 가까운 얼굴 신호로 반영.`;
  }
  if (key === "relationship_stability") {
    if (value >= 75) return "신중하고 오래 가는 관계 신호가 강함.";
    if (value >= 60) return "지속 가능성은 있으나 속도 조절이 필요함.";
    return "끌림은 있어도 장기성은 더 확인해야 함.";
  }
  if (key === "social_magnetism") {
    if (value >= 75) return "주변에서 눈에 잘 띄는 편.";
    if (value >= 55) return "적당히 눈에 띄지만 과하게 화려하지 않음.";
    return "조용하고 자연스러운 인상 쪽.";
  }
  if (key === "warmth") return value >= 60 ? "표현과 접근성이 비교적 따뜻함." : "감정 표현이 절제되는 편.";
  if (key === "sharpness") return value >= 70 ? "눈매와 얼굴선이 또렷하게 잡힘." : "강한 인상보다는 균형감 위주.";
  if (key === "softness") return value >= 60 ? "둥글고 부드러운 인상이 일부 있음." : "부드러움보다 담백함이 우세.";
  return "";
}

function metricRows(profile) {
  const s = profile.statistical_indices;
  return [
    ["attractiveness_score", s.attractiveness_score],
    ["social_magnetism", s.social_magnetism],
    ["relationship_stability", s.relationship_stability],
    ["warmth", s.warmth],
    ["sharpness", s.sharpness],
    ["softness", s.softness]
  ].map(([key, value]) => ({
    key,
    label: metricLabels[key],
    value,
    comment: metricComment(key, value, s.attractiveness_band)
  }));
}

function appearanceLines(profile) {
  const a = profile.appearance_estimate;
  const age = profile.age_estimate;
  const nationality = profile.nationality_estimate;
  return [
    ["추정 국적", nationality ? `${nationalityKo[nationality.inferred_partner_nationality] ?? nationality.inferred_partner_nationality} / ${nationality.confidence_band}` : "-"],
    ["예상 연령", age ? `${age.estimated_age_min}-${age.estimated_age_max}세 / ${relativeAgeKo[age.relative_age] ?? age.relative_age}` : "-"],
    ["얼굴형", a.face_shape],
    ["눈매", a.eyes],
    ["코", a.nose],
    ["입", a.mouth],
    ["외모 밴드", bandKo[a.overall_attractiveness_band] ?? a.overall_attractiveness_band],
    ["시각적 연령감", a.visual_age_feel]
  ];
}

function detailedAppearanceBlock(profile) {
  const params = profile.image_parameters;
  if (!params) return "";
  const fields = ["전체신체", "얼굴전체", "눈", "눈썹", "코", "입과미소", "피부헤어스타일", "스타일촬영"];
  const rows = [];
  for (const name of fields) {
    const field = params[name];
    if (!field) continue;
    const measurements = Object.entries(field["세부수치"] || {})
      .map(([key, value]) => `${key}=${Array.isArray(value) ? value.join("/") : value}`)
      .join(", ");
    rows.push(`| ${name} | ${field["값"]} | ${measurements} | ${field["합의수준"]} / ${field["신뢰도"]} |`);
  }
  if (!rows.length) return "";
  return `### 세부 외모/신체 파라미터

| 필드 | 값 | 수치 | 합의/신뢰 |
|---|---|---|---:|
${rows.join("\n")}

> 위 cm/mm 값은 실제 인물 예측이 아니라 이미지 생성용 파라미터입니다.
`;
}

function table(headers, rows) {
  return [
    `| ${headers.join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
    ...rows.map((row) => `| ${row.map((cell) => String(cell ?? "-").replace(/\|/g, "/").replace(/\n/g, "; ")).join(" | ")} |`)
  ].join("\n");
}

function asParagraphs(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .flatMap((item) => asParagraphs(item))
      .filter(Boolean);
  }
  if (typeof value === "object") {
    return Object.values(value)
      .flatMap((item) => asParagraphs(item))
      .filter(Boolean);
  }
  return String(value)
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function paragraphBlock(paragraphs) {
  return asParagraphs(paragraphs).join("\n\n");
}

function llmTarget(reading, key) {
  if (!reading) return null;
  return reading[key] || reading.targets?.[key] || reading.sections?.[key] || null;
}

function llmValue(reading, pathParts, fallback = []) {
  let current = reading;
  for (const part of pathParts) {
    current = current?.[part];
    if (current === undefined || current === null) return fallback;
  }
  return asParagraphs(current).length ? current : fallback;
}

function simpleRelationshipTone(profile, kind) {
  const s = profile.statistical_indices;
  if (kind === "spouse") {
    if (s.relationship_stability >= 70) {
      return "이 사람은 처음부터 강하게 밀고 들어오는 타입이라기보다, 시간이 지나면서 신뢰가 쌓이는 쪽에 가깝습니다. 관계가 깊어질수록 말보다 태도와 꾸준함으로 확인되는 흐름이 강합니다.";
    }
    return "이 배우자상은 끌림과 신중함이 함께 보입니다. 초반의 설렘만으로 빠르게 결정하기보다, 서로의 생활 방식과 감정 속도를 맞추는 과정이 중요하게 읽힙니다.";
  }
  if (s.social_magnetism >= 60 || s.warmth >= 60) {
    return "최근 인연 쪽은 생활 속에서 눈에 들어오거나, 대화가 비교적 자연스럽게 열리는 타입에 가깝습니다. 다만 이 신호는 '반드시 이어진다'기보다 지금 시점에 접점이 생기기 쉬운 분위기로 보는 편이 좋습니다.";
  }
  return "최근 인연은 화려하게 튀는 만남보다는, 이미 가까운 생활권 안에서 천천히 감지되는 쪽에 가깝습니다. 확실한 사건보다 작은 접점과 반복되는 마주침을 더 중요하게 봅니다.";
}

function simpleAppearanceTone(profile) {
  const body = profile.image_parameters?.["전체신체"]?.["세부수치"] || {};
  const face = profile.image_parameters?.["얼굴전체"]?.["세부수치"] || {};
  const eyes = profile.image_parameters?.["눈"]?.["세부수치"] || {};
  const nose = profile.image_parameters?.["코"]?.["세부수치"] || {};
  const mouth = profile.image_parameters?.["입과미소"]?.["세부수치"] || {};
  const band = bandKo[profile.statistical_indices.attractiveness_band] ?? profile.statistical_indices.attractiveness_band;
  const faceRatio = Number(face["얼굴장폭비"]);
  const faceFlow = Number.isFinite(faceRatio) && faceRatio >= 1.4
    ? "얼굴의 세로 흐름이 비교적 길게 느껴지는 쪽"
    : "지나치게 길거나 둥글기보다 균형을 우선한 쪽";
  const eyeAngle = Number(eyes["눈꼬리각도"]);
  const eyeTone = Number.isFinite(eyeAngle) && eyeAngle >= 3
    ? "눈꼬리가 아주 살짝 올라가 시선이 흐릿하지 않고 정돈되어 보입니다"
    : "눈매의 기울기는 강하지 않아 부드럽고 안정적으로 보입니다";
  const smileAngle = Number(mouth["입꼬리각도"]);
  const smileTone = Number.isFinite(smileAngle) && smileAngle >= 4
    ? "표정은 닫힌 무표정보다 편안한 반미소에 가깝습니다"
    : "표정은 크게 웃는 쪽보다 절제된 반미소에 가깝습니다";
  return [
    `외모 이미지는 ${band}으로 잡았습니다. 이 값은 실제 인물의 외모를 맞힌다는 뜻이 아니라, 이미지 생성에서 어느 정도의 자연스러운 매력도로 표현할지 정한 내부 기준입니다.`,
    `얼굴은 ${ko(profile.appearance_estimate.face_shape)}으로 읽힙니다. 수치상 얼굴 길이 ${face["얼굴길이_mm"] ?? "-"}mm, 얼굴 폭 ${face["얼굴폭_mm"] ?? "-"}mm, 장폭비 ${face["얼굴장폭비"] ?? "-"}를 쓰기 때문에 ${faceFlow}입니다.`,
    `눈은 ${ko(profile.appearance_estimate.eyes)}입니다. 눈 크기는 ${eyes["눈가로_mm"] ?? "-"}x${eyes["눈세로_mm"] ?? "-"}mm, 눈 사이 거리는 ${eyes["눈사이거리_mm"] ?? "-"}mm로 두었고, ${eyeTone}.`,
    `코는 ${ko(profile.appearance_estimate.nose)}로 둡니다. 코 길이 ${nose["코길이_mm"] ?? "-"}mm, 콧볼 폭 ${nose["콧볼폭_mm"] ?? "-"}mm 정도라서 과하게 날카로운 조형보다 자연스러운 균형을 우선합니다.`,
    `입과 표정은 ${ko(profile.appearance_estimate.mouth)}입니다. 입가로 ${mouth["입가로_mm"] ?? "-"}mm, 입꼬리 각도 ${mouth["입꼬리각도"] ?? "-"}도 기준이라서 ${smileTone}.`,
    `신체 이미지는 키 ${body["키_cm"] ?? "-"}cm, 머리비율 ${body["머리비율"] ?? "-"}, 어깨 ${body["어깨너비_cm"] ?? "-"}cm, 허리 ${body["허리너비_cm"] ?? "-"}cm, 골반 ${body["골반너비_cm"] ?? "-"}cm 정도의 실루엣입니다. 이 수치는 실제 키나 체형 예측이 아니라, 이미지 프롬프트에서 체형 느낌을 고정하기 위한 파라미터입니다.`
  ];
}

function simpleMoneyCareerTone(profile) {
  const s = profile.statistical_indices;
  const stable = s.relationship_stability >= 70;
  const social = s.social_magnetism >= 60;
  if (stable && social) {
    return "생활 배경은 안정성과 사회성이 같이 보이는 편입니다. 실제 직업이나 재산을 단정할 수는 없지만, 이미지로는 자기 생활을 관리하면서도 사람들과의 접점이 있는 타입으로 표현하는 것이 자연스럽습니다.";
  }
  if (stable) {
    return "생활 배경은 안정성과 관리 성향 쪽에 더 무게가 있습니다. 화려한 소비나 과시보다 자기 기준, 루틴, 현실적인 생활감이 더 잘 어울립니다.";
  }
  if (social) {
    return "생활 배경은 사람들과의 접점, 취향, 활동성이 조금 더 살아 있습니다. 다만 재력이나 직업을 확정하는 해석은 아니며, 이미지에서는 분위기와 공간감 정도로만 표현합니다.";
  }
  return "생활 배경은 과하게 드러나는 타입보다 담백한 편으로 봅니다. 직업과 재력은 실제 정보 없이 단정하지 않고, 생활감과 태도만 조심스럽게 반영합니다.";
}

function simpleTimingTone(profile, kind, natal) {
  if (kind === "spouse") {
    return `배우자상은 특정 시점의 사건보다 기본 관계 성향을 더 우선해서 봅니다. 현재 대운 ${natal.current.current_da_yun?.gan_zhi ?? "-"}은 배경 흐름으로만 참고했고, 실제 만남 날짜를 단정하지 않습니다.`;
  }
  const activation = profile.basis.current_relationship_activation;
  const signals = [
    activation?.peach_blossom_active ? "도화 신호" : null,
    activation?.dayun_spouse_palace_clash ? "대운의 관계 변화 신호" : null,
    activation?.year_spouse_palace_clash ? "세운의 관계 자극 신호" : null
  ].filter(Boolean);
  if (signals.length) {
    return `최근 인연은 ${signals.join(", ")}가 같이 잡혀서, 완전히 닫힌 흐름이라기보다 접점이 생기기 쉬운 쪽으로 읽힙니다. 그래도 특정 날짜의 확정 사건으로 보지는 않습니다.`;
  }
  return "최근 인연은 강한 사건성보다 생활권 안의 자연스러운 접점으로 보는 편이 맞습니다. 갑작스러운 만남보다 반복되는 환경, 지인, 일상 동선이 더 중요합니다.";
}

function simpleMeetingTone(profile, kind) {
  const s = profile.statistical_indices;
  const social = s.social_magnetism >= 60;
  const stable = s.relationship_stability >= 65;
  if (kind === "recent-connection" && social) {
    return "만남 경로는 지인, 모임, 카페나 취미 공간처럼 대화가 자연스럽게 열리는 곳이 잘 맞습니다. 온라인이나 커뮤니티 접점도 완전히 배제하지 않습니다.";
  }
  if (stable) {
    return "만남 경로는 검증된 관계망, 직장/업무, 지인 소개처럼 신뢰가 먼저 쌓이는 환경이 더 잘 맞습니다.";
  }
  return "만남 경로는 넓게 열어두는 편이 좋습니다. 다만 강한 해외/이동 신호보다는 생활권 안의 반복 접점을 먼저 봅니다.";
}

function fallbackTargetReading(profile, kind, natal) {
  const label = koTarget(kind === "spouse" ? "spouse" : "recent");
  const nationality = profile.nationality_estimate
    ? nationalityKo[profile.nationality_estimate.inferred_partner_nationality] ?? profile.nationality_estimate.inferred_partner_nationality
    : "문화권 미상";
  const confidence = profile.nationality_estimate
    ? confidenceKo[profile.nationality_estimate.confidence_band] ?? profile.nationality_estimate.confidence_band
    : "미상";
  return {
    overview: [
      `${label}은 ${ageText(profile)} 정도의 ${nationality} 문화권 인상으로 정리됩니다. 문화권 신뢰도는 ${confidence}으로 두지만, 실제 국적을 단정하는 의미는 아닙니다.`,
      simpleRelationshipTone(profile, kind === "spouse" ? "spouse" : "recent")
    ],
    appearance: simpleAppearanceTone(profile),
    relationship: [
      `성격 흐름은 ${ko(profile.personality_estimate.emotional_tone)}으로 읽힙니다. 겉으로 보이는 반응만 빠르게 판단하기보다, 시간이 지나며 드러나는 태도와 감정 조절 방식을 같이 보는 쪽이 맞습니다.`,
      `관계에서 강점으로 반복되는 부분은 ${koList(profile.personality_estimate.strengths)}입니다. 반대로 주의해서 볼 부분은 ${koList(profile.personality_estimate.risks)}이므로, 초반 호감만으로 결론을 내리기보다는 감정 속도와 생활 리듬을 확인하는 편이 좋습니다.`
    ],
    money_career: [simpleMoneyCareerTone(profile)],
    timing: [simpleTimingTone(profile, kind === "spouse" ? "spouse" : "recent", natal)],
    meeting_path: [simpleMeetingTone(profile, kind)],
    cautions: [
      "이 내용은 실제 인물의 신상이나 미래 사건을 확정하는 풀이가 아닙니다.",
      "외모와 신체 수치는 이미지 생성을 위한 파라미터로만 봐야 합니다."
    ]
  };
}

function targetReadingFromLlmOrFallback(llmReading, key, profile, natal) {
  const llm = llmTarget(llmReading, key);
  const fallback = fallbackTargetReading(profile, key === "spouse" ? "spouse" : "recent-connection", natal);
  return {
    overview: llmValue(llm, ["overview"], fallback.overview),
    appearance: llmValue(llm, ["appearance"], fallback.appearance),
    relationship: llmValue(llm, ["relationship"], fallback.relationship),
    money_career: llmValue(llm, ["money_career"], fallback.money_career),
    timing: llmValue(llm, ["timing"], fallback.timing),
    meeting_path: llmValue(llm, ["meeting_path"], fallback.meeting_path),
    cautions: llmValue(llm, ["cautions"], fallback.cautions)
  };
}

function buildReadingSourceSummary(resultDir, natal, spouse, recent) {
  const target = (profile) => ({
    label: profile.target_label,
    age_estimate: profile.age_estimate,
    nationality_estimate: profile.nationality_estimate,
    statistical_indices: profile.statistical_indices,
    appearance_estimate: profile.appearance_estimate,
    shape_lock: profile.image_parameters?.["프롬프트조립"]?.["식별형상요약"],
    image_parameters: {
      body: profile.image_parameters?.["전체신체"]?.["세부수치"],
      face: profile.image_parameters?.["얼굴전체"]?.["세부수치"],
      eyes: profile.image_parameters?.["눈"]?.["세부수치"],
      nose: profile.image_parameters?.["코"]?.["세부수치"],
      mouth: profile.image_parameters?.["입과미소"]?.["세부수치"],
      skin_hair: profile.image_parameters?.["피부헤어스타일"]?.["세부수치"]
    },
    personality_estimate: profile.personality_estimate,
    atmosphere: profile.atmosphere,
    basis: profile.basis
  });
  return {
    schema_version: "2026-06-30",
    result_dir: path.relative(PROJECT_ROOT, resultDir).replaceAll("\\", "/"),
    input: natal.input,
    calculation_basis: {
      bazi_pillars: natal.bazi.pillars.map((p) => ({ key: p.key, gan_zhi: p.ganzhi })),
      day_master: natal.bazi.day_master,
      spouse_palace_branch: natal.bazi.spouse_palace_branch,
      element_profile: natal.element_profile,
      true_solar_time: natal.true_solar_sensitivity.true_solar_time,
      western_relationship: {
        venus: natal.western.planets.Venus.sign,
        mars: natal.western.planets.Mars.sign,
        moon: natal.western.planets.Moon.sign,
        descendant: natal.western.descendant.sign
      },
      current: natal.current
    },
    targets: {
      spouse: target(spouse),
      recent_connection: target(recent)
    }
  };
}

function buildKoreanReadingLlmPrompt(sourceSummary) {
  return `# 한국어 인연 분석서 자연어 풀이 생성 요청

아래 JSON은 계산 엔진과 이미지 파라미터가 만든 입력값입니다. 이 값을 바탕으로 일반 사용자가 바로 이해할 수 있는 한국어 풀이를 작성하세요.

## 작성 원칙

- 모든 출력은 한국어로 작성합니다.
- 대면 상담을 받는 듯한 자연스러운 어투를 사용합니다.
- 확정 예언처럼 말하지 말고, "이렇게 읽힙니다", "이 쪽에 가깝습니다", "보류합니다"처럼 표현합니다.
- 실제 인물의 외모, 국적, 직업, 재력, 미래 사건을 단정하지 않습니다.
- cm/mm 값은 실제 예측값이 아니라 이미지 생성용 파라미터라고 설명합니다.
- 표를 만들지 말고 문단으로 설명합니다.
- 너무 추상적으로 쓰지 말고, 사용자가 읽고 바로 이해할 수 있게 구체적으로 풀이합니다.
- 고정 템플릿 문장을 반복하지 말고, 아래 엔진 입력 JSON의 실제 수치와 키워드를 근거로 새 문장을 작성합니다.
- 각 배열 항목은 완성된 문단이어야 합니다. 단어 목록이나 짧은 라벨만 반환하지 마세요.
- summary는 2-4문단, comparison은 2-3문단으로 작성합니다.
- spouse와 recent_connection의 각 섹션은 2-4문단으로 작성합니다.
- appearance 섹션은 얼굴형, 눈, 코, 입, 표정, 신체 실루엣을 모두 포함하되, 수치가 실제 신체 예측이 아니라는 제한을 같이 설명합니다.
- relationship, money_career, timing, meeting_path 섹션은 사용자가 상담을 듣는 것처럼 해석을 풀어 쓰고, 단정할 수 없는 부분은 보류한다고 말합니다.

## 반환 형식

반드시 아래 JSON 형식만 반환하세요. 마크다운 설명을 앞뒤에 붙이지 마세요.

\`\`\`json
{
  "schema_version": "2026-06-30",
  "language": "ko",
  "summary": ["전체 요약 문단 1", "전체 요약 문단 2", "전체 요약 문단 3"],
  "comparison": ["배우자상과 최근 인연을 비교한 문단 1", "배우자상과 최근 인연을 비교한 문단 2"],
  "spouse": {
    "overview": ["배우자상 전체 풀이 문단 1", "배우자상 전체 풀이 문단 2"],
    "appearance": ["외모와 분위기 풀이 문단 1", "외모와 분위기 풀이 문단 2", "외모와 분위기 풀이 문단 3"],
    "relationship": ["성격과 관계 패턴 풀이 문단 1", "성격과 관계 패턴 풀이 문단 2"],
    "money_career": ["생활 배경/직업/재정 이미지 풀이 문단 1", "생활 배경/직업/재정 이미지 풀이 문단 2"],
    "timing": ["시기 흐름 풀이 문단 1", "시기 흐름 풀이 문단 2"],
    "meeting_path": ["만남 경로 풀이 문단 1", "만남 경로 풀이 문단 2"],
    "cautions": ["주의 문단 1", "주의 문단 2"]
  },
  "recent_connection": {
    "overview": ["최근 인연 전체 풀이 문단 1", "최근 인연 전체 풀이 문단 2"],
    "appearance": ["외모와 분위기 풀이 문단 1", "외모와 분위기 풀이 문단 2", "외모와 분위기 풀이 문단 3"],
    "relationship": ["성격과 관계 패턴 풀이 문단 1", "성격과 관계 패턴 풀이 문단 2"],
    "money_career": ["생활 배경/직업/재정 이미지 풀이 문단 1", "생활 배경/직업/재정 이미지 풀이 문단 2"],
    "timing": ["시기 흐름 풀이 문단 1", "시기 흐름 풀이 문단 2"],
    "meeting_path": ["만남 경로 풀이 문단 1", "만남 경로 풀이 문단 2"],
    "cautions": ["주의 문단 1", "주의 문단 2"]
  },
  "limits": ["해석 한계 문단 1", "해석 한계 문단 2"]
}
\`\`\`

## 엔진 입력 JSON

\`\`\`json
${JSON.stringify(sourceSummary, null, 2)}
\`\`\`
`;
}

function koTarget(kind) {
  return kind === "spouse" ? "배우자상" : "최근 인연";
}

function ageText(profile) {
  return profile.age_estimate
    ? `${profile.age_estimate.estimated_age_min}-${profile.age_estimate.estimated_age_max}세 (${relativeAgeKo[profile.age_estimate.relative_age] ?? profile.age_estimate.relative_age})`
    : "-";
}

function nationalityText(profile) {
  return profile.nationality_estimate
    ? `${nationalityKo[profile.nationality_estimate.inferred_partner_nationality] ?? profile.nationality_estimate.inferred_partner_nationality} / 신뢰 ${confidenceKo[profile.nationality_estimate.confidence_band] ?? profile.nationality_estimate.confidence_band}`
    : "-";
}

function paramValue(profile, section, key) {
  return profile.image_parameters?.[section]?.["세부수치"]?.[key] ?? "-";
}

function fieldValue(profile, section) {
  return profile.image_parameters?.[section]?.["값"] ?? "-";
}

function fieldPrompt(profile, section) {
  return profile.image_parameters?.[section]?.["프롬프트문장"] ?? "-";
}

function targetSummaryRows(spouse, recent) {
  return [
    ["인연 유형", "장기 배우자/관계 안정 프로필", "기준일 현재 가까운 접점 프로필"],
    ["추론 나이대", ageText(spouse), ageText(recent)],
    ["추론 문화권", nationalityText(spouse), nationalityText(recent)],
    ["첫인상", ko(spouse.atmosphere.first_impression), ko(recent.atmosphere.first_impression)],
    ["관계 속도", ko(spouse.personality_estimate.relationship_style), ko(recent.personality_estimate.relationship_style)],
    ["장기 관계 가능성", spouse.statistical_indices.relationship_stability, recent.statistical_indices.relationship_stability],
    ["외모 밴드", bandKo[spouse.statistical_indices.attractiveness_band] ?? spouse.statistical_indices.attractiveness_band, bandKo[recent.statistical_indices.attractiveness_band] ?? recent.statistical_indices.attractiveness_band]
  ];
}

function appearanceReport(profile) {
  return table(
    ["항목", "값"],
    [
      ["외모 매력도 밴드", `${bandKo[profile.statistical_indices.attractiveness_band] ?? profile.statistical_indices.attractiveness_band} / ${profile.statistical_indices.attractiveness_score}`],
      ["신체 실루엣", ko(fieldValue(profile, "전체신체"))],
      ["키/체형 파라미터", `${paramValue(profile, "전체신체", "키_cm")}cm, 머리비율 ${paramValue(profile, "전체신체", "머리비율")}, 어깨 ${paramValue(profile, "전체신체", "어깨너비_cm")}cm, 허리 ${paramValue(profile, "전체신체", "허리너비_cm")}cm, 골반 ${paramValue(profile, "전체신체", "골반너비_cm")}cm`],
      ["얼굴형/비율", `${ko(fieldValue(profile, "얼굴전체"))} / 얼굴 ${paramValue(profile, "얼굴전체", "얼굴길이_mm")}x${paramValue(profile, "얼굴전체", "얼굴폭_mm")}mm / 장폭비 ${paramValue(profile, "얼굴전체", "얼굴장폭비")}`],
      ["상중하 비율", `${paramValue(profile, "얼굴전체", "상정비율")}:${paramValue(profile, "얼굴전체", "중정비율")}:${paramValue(profile, "얼굴전체", "하정비율")}`],
      ["눈", `${ko(fieldValue(profile, "눈"))} / ${paramValue(profile, "눈", "눈가로_mm")}x${paramValue(profile, "눈", "눈세로_mm")}mm / 눈꼬리 ${paramValue(profile, "눈", "눈꼬리각도")}도`],
      ["눈썹", `${ko(fieldValue(profile, "눈썹"))} / 길이 ${paramValue(profile, "눈썹", "눈썹길이_mm")}mm / 두께 ${paramValue(profile, "눈썹", "눈썹두께_mm")}mm`],
      ["코", `${ko(fieldValue(profile, "코"))} / 길이 ${paramValue(profile, "코", "코길이_mm")}mm / 콧볼 ${paramValue(profile, "코", "콧볼폭_mm")}mm`],
      ["입/미소", `${ko(fieldValue(profile, "입과미소"))} / 입 ${paramValue(profile, "입과미소", "입가로_mm")}mm / 입꼬리 ${paramValue(profile, "입과미소", "입꼬리각도")}도`],
      ["피부/헤어", ko(fieldValue(profile, "피부헤어스타일"))],
      ["패션/촬영", ko(fieldValue(profile, "스타일촬영"))]
    ]
  );
}

function personalityReport(profile) {
  const stable = profile.statistical_indices.relationship_stability;
  const warmth = profile.statistical_indices.warmth;
  const social = profile.statistical_indices.social_magnetism;
  return table(
    ["항목", "해석"],
    [
      ["핵심 성격", ko(profile.personality_estimate.emotional_tone)],
      ["감정 표현", warmth >= 65 ? "감정을 비교적 따뜻하게 드러내는 편으로 구성합니다." : "감정 표현은 절제되고 관찰적인 편으로 구성합니다."],
      ["애정 표현", social >= 65 ? "눈에 보이는 표현과 사회적 접점이 상대적으로 살아 있습니다." : "빠른 표현보다 신뢰 확인 후 천천히 열리는 흐름입니다."],
      ["대화 방식", profile.statistical_indices.sharpness >= 65 ? "명료하고 기준이 분명한 대화상으로 해석합니다." : "부드럽고 과장 없는 대화상으로 해석합니다."],
      ["갈등 반응", stable >= 70 ? "관계를 오래 보며 조율하는 쪽입니다." : "초기 끌림은 있어도 속도와 기대치 조절이 필요합니다."],
      ["신뢰 형성", stable >= 70 ? "느리지만 누적형 신뢰에 강합니다." : "상황과 타이밍의 영향을 더 받습니다."],
      ["장기 관계 강점", koList(profile.personality_estimate.strengths)],
      ["장기 관계 주의점", koList(profile.personality_estimate.risks)]
    ]
  );
}

function careerMoneyReport(profile) {
  const stable = profile.statistical_indices.relationship_stability;
  const sharp = profile.statistical_indices.sharpness;
  const social = profile.statistical_indices.social_magnetism;
  const warm = profile.statistical_indices.warmth;
  const career = sharp >= 65
    ? "전문성, 분석, 기준 관리, 조직 내 책임 역할 이미지"
    : social >= 65
      ? "대외 접점, 영업/기획/콘텐츠/서비스 이미지"
      : "조용한 실무, 안정적 루틴, 생활 기반형 커리어 이미지";
  return table(
    ["항목", "해석"],
    [
      ["경제 안정성 이미지", stable >= 70 ? "안정성과 지속성을 중시하는 생활 배경으로 구성합니다." : "잠재력은 있으나 관계 단계에서 현실 조건 확인이 필요한 이미지입니다."],
      ["소비 성향", warm >= 65 || social >= 70 ? "관계와 경험에 쓰는 돈이 일부 살아 있는 타입으로 해석합니다." : "과시보다 관리와 절제를 우선하는 타입으로 해석합니다."],
      ["저축/관리 성향", stable >= 65 ? "관리 성향을 중간 이상으로 둡니다." : "흐름에 따라 변동 가능한 보통 수준으로 둡니다."],
      ["커리어 성향", career],
      ["생활 수준 이미지", "고정된 재산 예측이 아니라 옷차림, 공간, 소품에서 드러나는 생활감으로만 표현합니다."],
      ["결혼 후 재정 궁합", "상대 실제 정보가 없으므로 확정 점수화하지 않습니다. 추후 상대 입력이 있으면 재정관/소비관 비교로 확장합니다."]
    ]
  );
}

function timingReport(profile, natal, kind) {
  const activation = profile.basis.current_relationship_activation;
  const active = activation
    ? [
        activation.peach_blossom_active ? "도화 활성" : null,
        activation.dayun_spouse_palace_clash ? "대운 배우자궁 충" : null,
        activation.year_spouse_palace_clash ? "세운 배우자궁 충" : null
      ].filter(Boolean)
    : [];
  const base = kind === "spouse"
    ? "장기 배우자상은 현재 대운/세운보다 기본 배우자궁과 안정성 지표를 우선합니다."
    : active.length ? `현재 접점 신호: ${active.join(", ")}` : "최근 인연은 직접 활성 신호가 강하지 않아 생활권 접점을 우선합니다.";
  return table(
    ["항목", "해석"],
    [
      ["현재 인연 활성도", base],
      ["3개월 흐름", kind === "recent" ? "생활권, 지인, 업무 접점처럼 가까운 환경의 신호를 우선합니다." : "새 사건보다 관계 기준을 정리하는 구간으로 봅니다."],
      ["6개월 흐름", "사주 세운/월운과 자미 유년 신호가 추가되면 더 세분화할 수 있습니다. 현재 리포트는 기준일의 큰 흐름만 사용합니다."],
      ["1년 흐름", `기준 세운 ${natal.current.year_pillar}을 관계 배경 신호로 사용합니다.`],
      ["3년 흐름", `현재 대운 ${natal.current.current_da_yun?.gan_zhi ?? "-"}의 관계 테마를 장기 배경으로만 사용합니다.`],
      ["주의 시기", "특정 날짜 단정은 하지 않습니다. 충/화기/시간 미상 민감 구간은 보류 또는 주의로 표시합니다."]
    ]
  );
}

function meetingPathReport(profile, kind) {
  const foreign = profile.nationality_estimate?.foreign_connection_signal ?? "low";
  const social = profile.statistical_indices.social_magnetism;
  return table(
    ["경로", "가능성/해석"],
    [
      ["소개/지인", social >= 55 ? "지인, 커뮤니티, 자연스러운 사회적 접점 가능성을 중간 이상으로 둡니다." : "강한 주목성보다는 조용한 소개나 생활권 접점에 가깝습니다."],
      ["직장/업무", profile.statistical_indices.sharpness >= 60 || profile.statistical_indices.relationship_stability >= 65 ? "업무적 신뢰, 프로젝트, 조직 환경 접점이 어울립니다." : "업무보다는 사적인 생활권 접점이 더 자연스럽습니다."],
      ["온라인/커뮤니티", kind === "recent" ? "최근 인연 프로필에서는 온라인/커뮤니티 접점도 열어 둡니다." : "배우자상에서는 온라인보다 검증된 관계망을 우선합니다."],
      ["이동/여행/외국", foreign === "moderate" || foreign === "moderate-high" ? "이동/타문화권 신호가 일부 있으나 실제 국적 단정은 하지 않습니다." : "동일 문화권/생활권 baseline이 우선입니다."],
      ["반복 환경 키워드", koList(profile.symbols)]
    ]
  );
}

function compatibilityReport() {
  return table(
    ["항목", "상태"],
    [
      ["전체 궁합", "특정 상대의 생년월일/출생시/출생지/성별/이름 입력 후 계산"],
      ["감정 궁합", "상대 입력 필요"],
      ["대화 궁합", "상대 입력 필요"],
      ["생활 궁합", "상대 입력 필요"],
      ["성적 끌림", "상대 입력 필요. 단일 프로필에서는 점수화하지 않음"],
      ["결혼 궁합", "상대 입력 필요"],
      ["재정 궁합", "상대 입력 필요"],
      ["갈등 위험", "상대 입력 필요"]
    ]
  );
}

function engineBasisReport(natal, spouse, recent) {
  const bazi = natal.bazi;
  const western = natal.western;
  const vedic = natal.vedic;
  const aux = natal.auxiliary_layers;
  return table(
    ["엔진/레이어", "계산값", "리포트 사용 방식"],
    [
      ["사주명리", `${bazi.pillars.map((p) => p.ganzhi).join(" ")} / 일간 ${bazi.day_master.stem} / 배우자궁 ${bazi.spouse_palace_branch}`, "배우자궁, 오행 분포, 대운/세운, 도화/충 신호"],
      ["자미두수", `부부궁 ${natal.ziwei.spouse_palace?.earthly_branch ?? "-"} / 주요 별 ${list(natal.ziwei.spouse_palace?.major_stars)}`, "부부궁 분위기와 관계 이미지 보조"],
      ["서양 점성술", `Venus ${western.planets.Venus.sign}, Mars ${western.planets.Mars.sign}, Moon ${western.planets.Moon.sign}, Desc ${western.descendant.sign}`, "사랑 스타일, 관계축, 외형 분위기 보조"],
      ["베다 점성술", `${vedic?.calculation_status ?? "-"} / Moon ${vedic?.relationship_signals?.moon_nakshatra?.name ?? "-"} / Venus ${vedic?.relationship_signals?.venus_sign ?? "-"}`, "항성 황도 기반 보조. 현재는 근사값으로 낮은 가중치"],
      ["Human Design", `${aux?.human_design?.calculation_status ?? "-"} / Sun gate proxy ${aux?.human_design?.conscious_sun_gate_proxy ?? "-"}`, "정식 BodyGraph 전까지 proxy로만 표시"],
      ["Nine Star Ki", `${aux?.nine_star_ki?.annual_star_label ?? "-"}`, "오행/스타일 보조. 동아시아 공유 기원 감점 적용"],
      ["성명학", `${aux?.nameology?.calculation_status ?? "-"} / 한자 제공 ${aux?.nameology?.hanja_provided ? "예" : "아니오"}`, "한자 획수 사전 전까지 점수화 보류"],
      ["수비학", `생명수 ${aux?.numerology?.life_path_number ?? "-"} / 표현수 ${aux?.numerology?.expression_number ?? "-"}`, "낮은 가중치의 이름/생년 보조"],
      ["합의 요약", `배우자상 ${spouse.report_fields?.요약?.엔진합의도 ?? "-"} / 최근 인연 ${recent.report_fields?.요약?.엔진합의도 ?? "-"}`, "충돌 항목은 단정하지 않고 복합형으로 서술"]
    ]
  );
}

function imageBasisReport(spouse, recent) {
  return table(
    ["항목", "배우자상", "최근 인연"],
    [
      ["외모 수치 요약", `${paramValue(spouse, "전체신체", "키_cm")}cm / 얼굴 ${paramValue(spouse, "얼굴전체", "얼굴길이_mm")}x${paramValue(spouse, "얼굴전체", "얼굴폭_mm")}mm`, `${paramValue(recent, "전체신체", "키_cm")}cm / 얼굴 ${paramValue(recent, "얼굴전체", "얼굴길이_mm")}x${paramValue(recent, "얼굴전체", "얼굴폭_mm")}mm`],
      ["상징-이미지 매핑", ko(fieldPrompt(spouse, "스타일촬영")), ko(fieldPrompt(recent, "스타일촬영"))],
      ["색상 팔레트", list(spouse.palette), list(recent.palette)],
      ["의상/촬영", ko(spouse.composition), ko(recent.composition)],
      ["금지 조건", list(spouse.image_parameters?.["프롬프트조립"]?.["금지조건"]?.slice(0, 8)), list(recent.image_parameters?.["프롬프트조립"]?.["금지조건"]?.slice(0, 8))]
    ]
  );
}

function summaryText(profile, kind) {
  const label = kind === "spouse" ? "배우자상" : "최근 인연";
  return `${label}은 ${ageText(profile)}의 ${nationalityText(profile)} 이미지로 구성되며, 첫인상은 ${ko(profile.atmosphere.first_impression)}입니다. 관계 속도는 ${ko(profile.personality_estimate.relationship_style)}으로 해석합니다.`;
}

function score(profile, key) {
  if (key === "attractiveness_score") return Number(profile.statistical_indices.attractiveness_score || 0);
  return Number(profile.statistical_indices[key] || 0);
}

function metricLabel(key) {
  return READING_TEMPLATE.dashboard_metrics.find((item) => item.key === key)?.ko || metricLabels[key] || key;
}

function radarPoints(profile, keys, cx = 150, cy = 150, radius = 92) {
  return keys.map((key, index) => {
    const angle = -Math.PI / 2 + index * Math.PI * 2 / keys.length;
    const valueRadius = radius * Math.max(0, Math.min(100, score(profile, key))) / 100;
    return [
      Math.round((cx + Math.cos(angle) * valueRadius) * 10) / 10,
      Math.round((cy + Math.sin(angle) * valueRadius) * 10) / 10
    ];
  }).map((point) => point.join(",")).join(" ");
}

function radarAxis(keys, cx = 150, cy = 150, radius = 92) {
  return keys.map((key, index) => {
    const angle = -Math.PI / 2 + index * Math.PI * 2 / keys.length;
    const x = Math.round((cx + Math.cos(angle) * radius) * 10) / 10;
    const y = Math.round((cy + Math.sin(angle) * radius) * 10) / 10;
    const tx = Math.round((cx + Math.cos(angle) * (radius + 25)) * 10) / 10;
    const ty = Math.round((cy + Math.sin(angle) * (radius + 25)) * 10) / 10;
    return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" class="radar-axis"></line><text x="${tx}" y="${ty}" class="radar-label" text-anchor="middle">${escapeHtml(metricLabel(key))}</text>`;
  }).join("");
}

function radarGrid(cx = 150, cy = 150, radius = 92) {
  return [0.25, 0.5, 0.75, 1].map((scale) => {
    const r = radius * scale;
    const points = [0, 1, 2, 3, 4, 5].map((index) => {
      const angle = -Math.PI / 2 + index * Math.PI * 2 / 6;
      return `${Math.round((cx + Math.cos(angle) * r) * 10) / 10},${Math.round((cy + Math.sin(angle) * r) * 10) / 10}`;
    }).join(" ");
    return `<polygon points="${points}" class="radar-grid"></polygon>`;
  }).join("");
}

function radarSvg(profile, title, toneClass) {
  const keys = ["social_magnetism", "relationship_stability", "warmth", "sharpness", "softness", "attractiveness_score"];
  return `<figure class="radar-card ${toneClass}">
    <figcaption>${escapeHtml(title)}</figcaption>
    <svg viewBox="0 0 300 300" role="img" aria-label="${escapeHtml(title)} 레이더 차트">
      ${radarGrid()}
      ${radarAxis(keys)}
      <polygon points="${radarPoints(profile, keys)}" class="radar-fill"></polygon>
      <polyline points="${radarPoints(profile, keys)} ${radarPoints(profile, keys).split(" ")[0]}" class="radar-line"></polyline>
    </svg>
  </figure>`;
}

function kpiCard(label, value, note) {
  return `<div class="kpi-card"><div class="kpi-label">${escapeHtml(label)}</div><div class="kpi-value">${escapeHtml(value)}</div><div class="kpi-note">${escapeHtml(note)}</div></div>`;
}

function reportDashboardHtml(spouse, recent) {
  return `<section class="report-dashboard">
    <div class="dashboard-header">
      <p class="eyebrow">한눈에 보는 인연 지표</p>
      <h2>핵심 수치 요약</h2>
      <p>수치는 실제 예측 확률이 아니라, 엔진 합의와 상징 매핑을 이미지/리포트로 정리하기 위한 내부 지표입니다.</p>
    </div>
    <div class="kpi-grid">
      ${kpiCard("배우자상 나이대", ageText(spouse), "장기 관계 프로필")}
      ${kpiCard("최근 인연 나이대", ageText(recent), "기준일 접점 프로필")}
      ${kpiCard("배우자상 안정성", `${spouse.statistical_indices.relationship_stability}/100`, "관계 지속성 지표")}
      ${kpiCard("최근 인연 사회성", `${recent.statistical_indices.social_magnetism}/100`, "접점 가시성 지표")}
    </div>
    <div class="radar-grid-wrap">
      ${radarSvg(spouse, "배우자상 관계/인상 지표", "spouse-tone")}
      ${radarSvg(recent, "최근 인연 관계/인상 지표", "recent-tone")}
    </div>
  </section>`;
}

function relationshipReading(profile, kind) {
  const s = profile.statistical_indices;
  const p = profile.personality_estimate;
  const stable = s.relationship_stability >= 70;
  if (kind === "spouse") {
    return stable
      ? "배우자상은 빠르게 튀는 매력보다 신뢰와 지속성을 우선하는 타입으로 해석됩니다. 감정을 바로 드러내기보다는 관찰하고 판단한 뒤 천천히 열리는 흐름이 강합니다."
      : "배우자상은 끌림과 거리감이 함께 보이는 타입입니다. 관계가 자연스럽게 이어지려면 초반 속도보다 신뢰 형성이 더 중요합니다.";
  }
  const activation = profile.basis.current_relationship_activation;
  const clash = activation?.dayun_spouse_palace_clash ? "현재 대운에서 배우자궁 충돌 신호가 있어 관계 접점이나 변화성이 살아 있습니다." : "현재 대운에서 배우자궁 충돌 신호는 강하지 않습니다.";
  const peach = activation?.peach_blossom_active ? "도화성도 같이 켜져 있어 눈에 띄는 만남 신호가 더 강합니다." : "다만 직접적인 도화 활성은 강하게 잡히지 않아 과한 화려함보다는 생활권 안의 접점에 가깝습니다.";
  return `${clash} ${peach} ${p.relationship_style}로 요약됩니다.`;
}

function targetSection(profile, kind, imagePath) {
  const rows = metricRows(profile);
  const appearance = appearanceLines(profile);
  const title = kind === "spouse" ? "배우자상 풀이" : "최근 인연 풀이";
  const intro = kind === "spouse"
    ? "배우자상은 장기적으로 안정된 관계상에 더 가깝게 산출한 프로필입니다."
    : "최근 인연은 기준일 현재 가장 가까운 관계 활성 신호를 반영한 프로필이며, 특정 날짜나 실존 인물을 보장하지 않습니다.";

  const table = [
    "| 항목 | 값 | 해석 |",
    "|---|---:|---|",
    ...rows.map((row) => `| ${row.label} | ${row.value} | ${row.comment} |`)
  ].join("\n");

  const appearanceMd = appearance.map(([label, value]) => `- ${label}: ${value}`).join("\n");
  const ageBasis = profile.age_estimate?.basis?.length
    ? profile.age_estimate.basis.map((item) => `- ${item}`).join("\n")
    : "- 연령 근거 없음";
  const nationalityBasis = profile.nationality_estimate?.basis?.length
    ? profile.nationality_estimate.basis.map((item) => `- ${item}`).join("\n")
    : "- 국적 근거 없음";
  const renderPolicy = profile.render_policy
    ? [
        `- 모드: ${profile.render_policy.mode}`,
        `- 미화 정책: ${profile.render_policy.beautification_policy}`,
        `- 질감 정책: ${profile.render_policy.texture_policy}`
      ].join("\n")
    : "- 실사 렌더링, 외모 밴드 보존";

  return `## ${title}

${intro}

### 핵심 지표

${table}

### 외모와 분위기

${appearanceMd}
- 첫인상: ${profile.atmosphere.first_impression}
- 에너지: ${profile.atmosphere.energy}
- 스타일: ${profile.atmosphere.style}

${detailedAppearanceBlock(profile)}

### 연령 산출 근거

${ageBasis}

### 국적 산출 근거

${nationalityBasis}
- 외국/타문화권 접점 신호: ${profile.nationality_estimate?.foreign_connection_signal ?? "-"}

### 렌더링 정책

${renderPolicy}

### 성격과 관계 흐름

${relationshipReading(profile, kind)}

- 강점: ${list(profile.personality_estimate.strengths)}
- 주의점: ${list(profile.personality_estimate.risks)}

![${title}](${imagePath})
`;
}

function makeMarkdown(resultDir, natal, spouse, recent, llmReading = null) {
  const input = natal.input;
  const pillars = natal.bazi.pillars.map((p) => `${p.ganzhi}(${p.label})`).join(" ");
  const day = natal.bazi.day_master;
  const trueSolar = natal.true_solar_sensitivity.true_solar_time;
  const trueSolarPillars = natal.true_solar_sensitivity.pillars_at_true_solar_time.map((p) => p.gan_zhi).join(" ");
  const e = natal.element_profile;
  const current = natal.current;
  const resultPath = path.relative(process.cwd(), resultDir).replaceAll("\\", "/");
  const spouseReading = targetReadingFromLlmOrFallback(llmReading, "spouse", spouse, natal);
  const recentReading = targetReadingFromLlmOrFallback(llmReading, "recent_connection", recent, natal);
  const summary = llmValue(llmReading, ["summary"], [
    "먼저 전체 흐름부터 보면, 이 리포트는 실제 사람을 맞히는 문서가 아니라 여러 엔진에서 반복되는 관계 상징을 한글 풀이와 이미지 생성용 인물상으로 정리한 자료입니다.",
    `배우자상은 ${ageText(spouse)}의 ${nationalityText(spouse)} 이미지로 읽히며, ${ko(spouse.atmosphere.first_impression)} 쪽에 가깝습니다.`,
    `최근 인연은 ${ageText(recent)}의 ${nationalityText(recent)} 이미지로 읽히며, ${ko(recent.atmosphere.first_impression)} 쪽에 가깝습니다.`
  ]);
  const comparison = llmValue(llmReading, ["comparison"], [
    "두 인연상은 역할이 다릅니다. 배우자상은 장기적으로 안정된 관계 기준을 보는 쪽이고, 최근 인연은 기준일 현재 가까운 접점과 사회적 활성 신호를 보는 쪽입니다.",
    "따라서 두 이미지를 같은 사람처럼 비교하기보다, 한쪽은 오래 갈 관계의 기준, 다른 한쪽은 지금 들어오는 인연의 분위기로 나누어 읽는 것이 맞습니다."
  ]);
  const limits = llmValue(llmReading, ["limits"], [
    "이 문서는 상징 기반 풀이와 이미지 생성용 프로필입니다. 실제 인물의 외모, 국적, 직업, 재력, 미래 사건을 확정하지 않습니다.",
    "외모 점수와 cm/mm 수치는 실제 신체 예측값이 아니라 이미지 생성 모델이 참고할 수 있도록 만든 파라미터입니다.",
    "궁합은 특정 상대의 입력이 있을 때만 별도로 비교할 수 있습니다."
  ]);

  return `# ${input.name} 인연 분석서

- 기준 입력: ${input.name} / ${input.gender === "female" ? "여성" : "남성"} / ${calendarKo[input.calendar] ?? input.calendar ?? "양력"} ${input.birth_date} ${input.birth_time} / ${input.birth_place}
- 계산 적용 시간: ${input.birth_time_unknown ? `${input.effective_birth_time} 가정, 출생 시간 미상` : input.effective_birth_time}
- 네이티브 문화권: ${countryKo[input.native_context?.country_name] ?? input.native_context?.country_name ?? "-"} / ${nationalityKo[input.native_context?.nationality_adjective] ?? input.native_context?.nationality_adjective ?? "-"}
- 기준일: ${input.as_of_date}
- 결과 폴더: \`${resultPath}\`

이 문서는 사주명리, 자미두수, 점성술 보조 신호, 외모 파라미터 규칙을 종합한 상징 기반 풀이입니다. 일반 상담처럼 읽기 쉽도록 먼저 해석을 설명하고, 자세한 계산 근거는 뒤쪽 부록으로 따로 정리했습니다.

${reportDashboardHtml(spouse, recent)}

## 먼저 전체 흐름부터

${paragraphBlock(summary)}

## 두 인연상은 이렇게 다릅니다

${paragraphBlock(comparison)}

${table(
  ["구분", "배우자상", "최근 인연"],
  [
    ["읽는 기준", "오래 갈 관계의 기준점", "현재 가까운 접점과 분위기"],
    ["나이대", ageText(spouse), ageText(recent)],
    ["첫인상", ko(spouse.atmosphere.first_impression), ko(recent.atmosphere.first_impression)],
    ["관계 속도", ko(spouse.personality_estimate.relationship_style), ko(recent.personality_estimate.relationship_style)],
    ["관계 안정성", `${spouse.statistical_indices.relationship_stability}/100`, `${recent.statistical_indices.relationship_stability}/100`],
    ["외모 밴드", `${bandKo[spouse.statistical_indices.attractiveness_band] ?? spouse.statistical_indices.attractiveness_band}`, `${bandKo[recent.statistical_indices.attractiveness_band] ?? recent.statistical_indices.attractiveness_band}`]
  ]
)}

## 배우자상 풀이

![배우자상 이미지](../images/spouse/image.png)

### 어떤 사람으로 읽히나

${paragraphBlock(spouseReading.overview)}

### 외모와 분위기

${paragraphBlock(spouseReading.appearance)}

### 성격과 관계 패턴

${paragraphBlock(spouseReading.relationship)}

### 생활 배경과 경제 감각

${paragraphBlock(spouseReading.money_career)}

### 인연 시기와 만남 경로

${paragraphBlock(spouseReading.timing)}

${paragraphBlock(spouseReading.meeting_path)}

### 주의해서 볼 점

${paragraphBlock(spouseReading.cautions)}

## 최근 인연 풀이

![최근 인연 이미지](../images/recent-connection/image.png)

### 어떤 사람으로 읽히나

${paragraphBlock(recentReading.overview)}

### 외모와 분위기

${paragraphBlock(recentReading.appearance)}

### 성격과 관계 패턴

${paragraphBlock(recentReading.relationship)}

### 생활 배경과 경제 감각

${paragraphBlock(recentReading.money_career)}

### 인연 시기와 만남 경로

${paragraphBlock(recentReading.timing)}

${paragraphBlock(recentReading.meeting_path)}

### 주의해서 볼 점

${paragraphBlock(recentReading.cautions)}

## 궁합 확장 항목

현재 리포트는 사용자 한 명의 출생 정보로 생성한 인연 프로필입니다. 특정 상대의 이름, 생년월일, 출생시, 출생지, 성별이 들어오면 아래 항목을 별도 궁합 리포트로 계산합니다.

${compatibilityReport()}

## 이미지 생성에 실제로 쓴 핵심값

아래 표는 이미지 생성을 위한 요약입니다. 일반 풀이를 읽을 때는 위 문단만 보셔도 충분하고, 이미지를 다시 생성하거나 후보를 비교할 때만 참고하면 됩니다.

${table(
  ["항목", "배우자상", "최근 인연"],
  [
    ["키/체형", `${paramValue(spouse, "전체신체", "키_cm")}cm / 머리비율 ${paramValue(spouse, "전체신체", "머리비율")}`, `${paramValue(recent, "전체신체", "키_cm")}cm / 머리비율 ${paramValue(recent, "전체신체", "머리비율")}`],
    ["얼굴 비율", `${paramValue(spouse, "얼굴전체", "얼굴길이_mm")}x${paramValue(spouse, "얼굴전체", "얼굴폭_mm")}mm / 장폭비 ${paramValue(spouse, "얼굴전체", "얼굴장폭비")}`, `${paramValue(recent, "얼굴전체", "얼굴길이_mm")}x${paramValue(recent, "얼굴전체", "얼굴폭_mm")}mm / 장폭비 ${paramValue(recent, "얼굴전체", "얼굴장폭비")}`],
    ["눈", `${paramValue(spouse, "눈", "눈가로_mm")}x${paramValue(spouse, "눈", "눈세로_mm")}mm / 눈꼬리 ${paramValue(spouse, "눈", "눈꼬리각도")}도`, `${paramValue(recent, "눈", "눈가로_mm")}x${paramValue(recent, "눈", "눈세로_mm")}mm / 눈꼬리 ${paramValue(recent, "눈", "눈꼬리각도")}도`],
    ["코", `길이 ${paramValue(spouse, "코", "코길이_mm")}mm / 콧볼 ${paramValue(spouse, "코", "콧볼폭_mm")}mm`, `길이 ${paramValue(recent, "코", "코길이_mm")}mm / 콧볼 ${paramValue(recent, "코", "콧볼폭_mm")}mm`],
    ["입/미소", `입 ${paramValue(spouse, "입과미소", "입가로_mm")}mm / 입꼬리 ${paramValue(spouse, "입과미소", "입꼬리각도")}도`, `입 ${paramValue(recent, "입과미소", "입가로_mm")}mm / 입꼬리 ${paramValue(recent, "입과미소", "입꼬리각도")}도`],
    ["촬영 분위기", ko(spouse.composition), ko(recent.composition)]
  ]
)}

## 상세 근거 부록

여기부터는 계산값을 직접 확인하고 싶은 분을 위한 부록입니다. 풀이만 읽고 싶다면 이 부분은 건너뛰어도 됩니다.

### 엔진별 근거

${engineBasisReport(natal, spouse, recent)}

### 사주/만세력 원본 요약

- 사주: ${pillars}
- 일간: ${day.stem}${elementKo[day.element] ? ` / ${elementKo[day.element]}` : ""}
- 배우자궁: ${natal.bazi.spouse_palace_branch} / ${elementKo[spouse.basis.spouse_palace_element] ?? spouse.basis.spouse_palace_element}
- 진태양시 보정값: ${trueSolar.clock}, 보정 ${fixed(trueSolar.offset_minutes)}분
- 진태양시 기준 시주 민감도: ${trueSolarPillars}
- 오행 분포: 목 ${fixed(e.wood)} / 화 ${fixed(e.fire)} / 토 ${fixed(e.earth)} / 금 ${fixed(e.metal)} / 수 ${fixed(e.water)}
- 현재 대운: ${current.current_da_yun.gan_zhi} (${current.current_da_yun.start_year}-${current.current_da_yun.end_year})

### 이미지 생성 근거

${imageBasisReport(spouse, recent)}

### 배우자상 세부 파라미터

${appearanceReport(spouse)}

### 최근 인연 세부 파라미터

${appearanceReport(recent)}

## 해석 한계

${paragraphBlock(limits)}
`;
}

function markdownToHtml(markdown, title) {
  const lines = markdown.split(/\r?\n/);
  const body = [];
  let inTable = false;
  let tableRows = [];
  let inList = false;

  function closeList() {
    if (inList) {
      body.push("</ul>");
      inList = false;
    }
  }

  function flushTable() {
    if (!inTable) return;
    body.push("<table>");
    for (let i = 0; i < tableRows.length; i++) {
      const cells = tableRows[i].split("|").slice(1, -1).map((cell) => cell.trim());
      if (i === 1 && cells.every((cell) => /^:?-+:?$/.test(cell))) continue;
      const tag = i === 0 ? "th" : "td";
      body.push(`<tr>${cells.map((cell) => `<${tag}>${escapeHtml(cell)}</${tag}>`).join("")}</tr>`);
    }
    body.push("</table>");
    tableRows = [];
    inTable = false;
  }

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line.startsWith("|")) {
      closeList();
      inTable = true;
      tableRows.push(line);
      continue;
    }
    flushTable();

    if (!line.trim()) {
      closeList();
      continue;
    }
    if (/^<\/?(section|div|p|h2|figure|figcaption|svg|polygon|polyline|line|text)\b/i.test(line.trim())) {
      closeList();
      body.push(line);
    } else if (line.startsWith("# ")) {
      closeList();
      body.push(`<h1>${escapeHtml(line.slice(2))}</h1>`);
    } else if (line.startsWith("## ")) {
      closeList();
      body.push(`<h2>${escapeHtml(line.slice(3))}</h2>`);
    } else if (line.startsWith("### ")) {
      closeList();
      body.push(`<h3>${escapeHtml(line.slice(4))}</h3>`);
    } else if (line.startsWith("- ")) {
      if (!inList) {
        body.push("<ul>");
        inList = true;
      }
      body.push(`<li>${escapeHtml(line.slice(2))}</li>`);
    } else if (/^!\[.+\]\(.+\)$/.test(line)) {
      closeList();
      const match = line.match(/^!\[(.+)\]\((.+)\)$/);
      body.push(`<figure><img src="${escapeHtml(match[2])}" alt="${escapeHtml(match[1])}"><figcaption>${escapeHtml(match[1])}</figcaption></figure>`);
    } else {
      closeList();
      body.push(`<p>${escapeHtml(line)}</p>`);
    }
  }
  closeList();
  flushTable();

  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4; margin: 15mm; }
    body { font-family: "Malgun Gothic", "Apple SD Gothic Neo", Arial, sans-serif; color: #1d2329; line-height: 1.62; font-size: 13px; }
    h1 { font-size: 25px; margin: 0 0 14px; }
    h2 { font-size: 18px; margin: 30px 0 10px; border-bottom: 1px solid #d8dde3; padding-bottom: 5px; }
    h3 { font-size: 14px; margin: 18px 0 7px; }
    p { margin: 7px 0; }
    .report-dashboard { margin: 18px 0 24px; padding: 16px; border: 1px solid #d7dde2; background: #fbfcfd; page-break-inside: avoid; }
    .dashboard-header { border-left: 4px solid #23737a; padding-left: 12px; margin-bottom: 14px; }
    .dashboard-header .eyebrow { margin: 0 0 3px; color: #8b4d2f; font-size: 11px; letter-spacing: .04em; font-weight: 700; }
    .dashboard-header h2 { border: 0; margin: 0 0 4px; padding: 0; font-size: 20px; color: #142328; }
    .dashboard-header p { margin: 0; color: #5a646c; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 12px 0 16px; }
    .kpi-card { border: 1px solid #d9e0e5; background: #ffffff; padding: 10px; min-height: 62px; }
    .kpi-label { font-size: 11px; color: #63707a; margin-bottom: 3px; }
    .kpi-value { font-size: 16px; font-weight: 800; color: #18262b; line-height: 1.25; }
    .kpi-note { font-size: 10px; color: #8b4d2f; margin-top: 4px; }
    .radar-grid-wrap { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .radar-card { margin: 0; padding: 10px; border: 1px solid #d9e0e5; background: #ffffff; page-break-inside: avoid; }
    .radar-card figcaption { color: #27343a; font-size: 12px; font-weight: 800; margin: 0 0 4px; }
    .radar-card svg { display: block; width: 100%; height: auto; max-height: 112mm; }
    .radar-grid { fill: none; stroke: #d8e0e5; stroke-width: 1; }
    .radar-axis { stroke: #e3e8ec; stroke-width: 1; }
    .radar-label { fill: #4d5962; font-size: 10px; font-weight: 700; }
    .radar-fill { fill: rgba(35,115,122,.24); stroke: none; }
    .recent-tone .radar-fill { fill: rgba(170,88,48,.24); }
    .radar-line { fill: none; stroke: #23737a; stroke-width: 2.5; }
    .recent-tone .radar-line { stroke: #aa5830; }
    ul { margin: 6px 0 10px 20px; padding: 0; }
    li { margin: 3px 0; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0 14px; page-break-inside: auto; table-layout: fixed; }
    tr { page-break-inside: avoid; }
    th, td { border: 1px solid #d8dde3; padding: 6px 8px; vertical-align: top; word-break: keep-all; overflow-wrap: anywhere; }
    th { background: #f3f5f7; text-align: left; }
    td { text-align: left; }
    figure { margin: 14px 0 24px; page-break-inside: avoid; }
    img { display: block; width: 78%; max-height: 190mm; object-fit: contain; border: 1px solid #d8dde3; }
    figcaption { color: #5d6670; font-size: 12px; margin-top: 5px; }
  </style>
</head>
<body>
${body.join("\n")}
</body>
</html>
`;
}

const args = parseArgs(process.argv);
if (!args["result-dir"]) {
  throw new Error("Usage: node tools/Build-PartnerReading.mjs --result-dir <result-folder>");
}

const resultDir = path.resolve(args["result-dir"]);
const jsonDir = path.join(resultDir, "json");
const promptsDir = path.join(resultDir, "prompts");
const reportsDir = path.join(resultDir, "reports");
const natal = readFirstJson([
  path.join(jsonDir, "natal-chart.json"),
  path.join(resultDir, "natal-chart.json")
]);
const spouse = readFirstJson([
  path.join(jsonDir, "spouse-profile-expanded.json"),
  path.join(jsonDir, "spouse-profile.json"),
  path.join(resultDir, "spouse", "profile.json")
]);
const recent = readFirstJson([
  path.join(jsonDir, "recent-connection-profile-expanded.json"),
  path.join(jsonDir, "recent-connection-profile.json"),
  path.join(resultDir, "recent-connection", "profile.json")
]);
const sourceSummary = buildReadingSourceSummary(resultDir, natal, spouse, recent);
const sourceSummaryPath = path.join(jsonDir, "reading-source-summary.json");
const llmPromptPath = path.join(promptsDir, "reading-korean-llm-prompt.md");
const koreanReadingPath = path.join(jsonDir, "korean-reading.json");
writeUtf8(sourceSummaryPath, `${JSON.stringify(sourceSummary, null, 2)}\n`);
writeUtf8(llmPromptPath, buildKoreanReadingLlmPrompt(sourceSummary));

const llmReading = readOptionalJson([
  koreanReadingPath,
  path.join(jsonDir, "reading-korean.json"),
  path.join(resultDir, "korean-reading.json")
]);
const markdown = makeMarkdown(resultDir, natal, spouse, recent, llmReading);
const title = `${natal.input.name} 인연 분석서`;
const html = markdownToHtml(markdown, title);

const mdPath = path.join(reportsDir, "partner-reading.md");
const htmlPath = path.join(reportsDir, "partner-reading.html");
writeUtf8(mdPath, markdown);
writeUtf8(htmlPath, html);

const manifestPath = path.join(jsonDir, "manifest.json");
if (fs.existsSync(manifestPath)) {
  const manifest = readJson(manifestPath);
  manifest.reading_source_summary_json = path.relative(PROJECT_ROOT, sourceSummaryPath).replaceAll("\\", "/");
  manifest.reading_llm_prompt = path.relative(PROJECT_ROOT, llmPromptPath).replaceAll("\\", "/");
  manifest.korean_reading_json = path.relative(PROJECT_ROOT, koreanReadingPath).replaceAll("\\", "/");
  manifest.reading_uses_llm_korean_json = Boolean(llmReading);
  writeUtf8(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
}

console.log(`Wrote ${sourceSummaryPath}`);
console.log(`Wrote ${llmPromptPath}`);
console.log(`Wrote ${mdPath}`);
console.log(`Wrote ${htmlPath}`);
