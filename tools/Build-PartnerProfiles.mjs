#!/usr/bin/env node

import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
const fs = require("fs");
const path = require("path");
const { Solar } = require("lunar-javascript");
const { astro } = require("iztro");
const Astronomy = require("astronomy-engine");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");

function loadDataJson(fileName) {
  return JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "data", fileName), "utf8").replace(/^\uFEFF/, ""));
}

const APPEARANCE_RULES = loadDataJson("appearance-parameter-rules.json");
const REPORT_SECTION_SCHEMA = loadDataJson("report-section-schema.json");

const STEM_ELEMENT = {
  "甲": "wood", "乙": "wood",
  "丙": "fire", "丁": "fire",
  "戊": "earth", "己": "earth",
  "庚": "metal", "辛": "metal",
  "壬": "water", "癸": "water"
};

const BRANCH_ELEMENT = {
  "寅": "wood", "卯": "wood",
  "巳": "fire", "午": "fire",
  "辰": "earth", "戌": "earth", "丑": "earth", "未": "earth",
  "申": "metal", "酉": "metal",
  "亥": "water", "子": "water"
};

const ELEMENT_KO = {
  wood: "목",
  fire: "화",
  earth: "토",
  metal: "금",
  water: "수"
};

const SIGN_NAMES = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"
];

const NAKSHATRA_NAMES = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashirsha", "Ardra",
  "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni",
  "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta",
  "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"
];

const LOCATIONS = {
  "부산": { label: "부산광역시", latitude: 35.1796, longitude: 129.0756, timezone: "Asia/Seoul" },
  "부산광역시": { label: "부산광역시", latitude: 35.1796, longitude: 129.0756, timezone: "Asia/Seoul" },
  "서울": { label: "서울특별시", latitude: 37.5665, longitude: 126.9780, timezone: "Asia/Seoul" },
  "서울특별시": { label: "서울특별시", latitude: 37.5665, longitude: 126.9780, timezone: "Asia/Seoul" },
  "안산": { label: "경기도 안산시", latitude: 37.3219, longitude: 126.8309, timezone: "Asia/Seoul" },
  "안산시": { label: "경기도 안산시", latitude: 37.3219, longitude: 126.8309, timezone: "Asia/Seoul" },
  "경기도안산시": { label: "경기도 안산시", latitude: 37.3219, longitude: 126.8309, timezone: "Asia/Seoul" }
};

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

function required(args, key) {
  if (!args[key]) {
    throw new Error(`Missing required argument: --${key}`);
  }
  return args[key];
}

function normalizeDegrees(value) {
  let result = value % 360;
  if (result < 0) result += 360;
  return result;
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function round(value, digits = 2) {
  const factor = Math.pow(10, digits);
  return Math.round(value * factor) / factor;
}

function parseDate(dateText) {
  const [y, m, d] = dateText.split(/[-/.]/).map(Number);
  if (!y || !m || !d) throw new Error(`Invalid date: ${dateText}`);
  return { year: y, month: m, day: d };
}

function parseTime(timeText) {
  const [h, m = "0"] = timeText.split(":");
  const hour = Number(h);
  const minute = Number(m);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
    throw new Error(`Invalid time: ${timeText}`);
  }
  return { hour, minute };
}

function normalizeBirthTime(timeText) {
  const raw = String(timeText || "").trim();
  if (!raw || /^(x|unknown|timeunknown|noonunknown|미상|모름|시간x|시간미상)$/i.test(raw.replace(/\s+/g, ""))) {
    return {
      original: raw || "unknown",
      effective: "12:00",
      unknown: true,
      note: "Birth time is unknown; 12:00 local civil time is used only as a calculation placeholder."
    };
  }
  return {
    original: raw,
    effective: raw,
    unknown: false,
    note: "Birth time was provided by the user."
  };
}

function resolveLocation(place) {
  const normalized = (place || "").replace(/\s+/g, "");
  if (/(\uC0BF\uD3EC\uB85C|sapporo|hokkaido)/i.test(normalized)) {
    return { label: "\uC0BF\uD3EC\uB85C\uC2DC", latitude: 43.0618, longitude: 141.3545, timezone: "Asia/Tokyo", country_code: "JP", country_name: "Japan", nationality_adjective: "Japanese" };
  }
  if (/(\uAC15\uB0A8|gangnam)/i.test(normalized)) {
    return { label: "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC \uAC15\uB0A8\uAD6C", latitude: 37.5172, longitude: 127.0473, timezone: "Asia/Seoul", country_code: "KR", country_name: "Korea", nationality_adjective: "Korean" };
  }
  if (/(\uAD11\uC8FC|gwangju)/i.test(normalized)) {
    return { label: "\uAD11\uC8FC\uAD11\uC5ED\uC2DC", latitude: 35.1595, longitude: 126.8526, timezone: "Asia/Seoul", country_code: "KR", country_name: "Korea", nationality_adjective: "Korean" };
  }
  if (/(\uBD80\uC0B0|busan)/i.test(normalized)) {
    return { label: "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", latitude: 35.1796, longitude: 129.0756, timezone: "Asia/Seoul", country_code: "KR", country_name: "Korea", nationality_adjective: "Korean" };
  }
  if (/(\uC11C\uC6B8|seoul)/i.test(normalized)) {
    return { label: "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", latitude: 37.5665, longitude: 126.9780, timezone: "Asia/Seoul", country_code: "KR", country_name: "Korea", nationality_adjective: "Korean" };
  }
  if (/(\uC548\uC0B0|ansan)/i.test(normalized)) {
    return { label: "\uACBD\uAE30\uB3C4 \uC548\uC0B0\uC2DC", latitude: 37.3219, longitude: 126.8309, timezone: "Asia/Seoul", country_code: "KR", country_name: "Korea", nationality_adjective: "Korean" };
  }
  if (/(\uC804\uC8FC|jeonju)/i.test(normalized)) {
    return { label: "\uC804\uC8FC\uC2DC", latitude: 35.8242, longitude: 127.1480, timezone: "Asia/Seoul", country_code: "KR", country_name: "Korea", nationality_adjective: "Korean" };
  }
  if (/(\uC815\uC74D|jeongeup|jeongup)/i.test(normalized)) {
    return { label: "\uC815\uC74D\uC2DC", latitude: 35.5667, longitude: 126.8500, timezone: "Asia/Seoul", country_code: "KR", country_name: "Korea", nationality_adjective: "Korean" };
  }
  for (const [key, value] of Object.entries(LOCATIONS)) {
    if (normalized.includes(key)) return value;
  }
  return {
    label: place || "unknown",
    latitude: 35.1796,
    longitude: 129.0756,
    timezone: "Asia/Seoul",
    country_code: "KR",
    country_name: "Korea",
    nationality_adjective: "Korean",
    fallback: true
  };
}

function getHourBranchIndex(hour, minute) {
  const decimal = hour + minute / 60;
  if (decimal >= 23 || decimal < 1) return 0;
  return Math.floor((decimal + 1) / 2) % 12;
}

function getEquationOfTimeMinutes(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  const start = new Date(Date.UTC(year, 0, 0));
  const n = Math.floor((date - start) / 86400000);
  const b = 2 * Math.PI * (n - 81) / 364;
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

function getTrueSolarClock(date, time, location) {
  const standardMeridian = 135;
  const longitudeOffset = 4 * (location.longitude - standardMeridian);
  const equationOfTime = getEquationOfTimeMinutes(date.year, date.month, date.day);
  const totalOffset = longitudeOffset + equationOfTime;
  const local = new Date(Date.UTC(date.year, date.month - 1, date.day, time.hour, time.minute, 0));
  const adjusted = new Date(local.getTime() + totalOffset * 60000);
  return {
    offset_minutes: round(totalOffset, 2),
    clock: `${String(adjusted.getUTCHours()).padStart(2, "0")}:${String(adjusted.getUTCMinutes()).padStart(2, "0")}`,
    hour: adjusted.getUTCHours(),
    minute: adjusted.getUTCMinutes()
  };
}

function getSolar(date, time) {
  return Solar.fromYmdHms(date.year, date.month, date.day, time.hour, time.minute, 0);
}

function buildBazi(date, time, gender) {
  const solar = getSolar(date, time);
  const lunar = solar.getLunar();
  const eight = lunar.getEightChar();
  const pillars = [
    {
      key: "year",
      label: "year",
      ganzhi: eight.getYear(),
      stem: eight.getYearGan(),
      branch: eight.getYearZhi(),
      hidden_stems: eight.getYearHideGan(),
      ten_god_stem: eight.getYearShiShenGan(),
      ten_god_hidden: eight.getYearShiShenZhi(),
      wuxing: eight.getYearWuXing()
    },
    {
      key: "month",
      label: "month",
      ganzhi: eight.getMonth(),
      stem: eight.getMonthGan(),
      branch: eight.getMonthZhi(),
      hidden_stems: eight.getMonthHideGan(),
      ten_god_stem: eight.getMonthShiShenGan(),
      ten_god_hidden: eight.getMonthShiShenZhi(),
      wuxing: eight.getMonthWuXing()
    },
    {
      key: "day",
      label: "day",
      ganzhi: eight.getDay(),
      stem: eight.getDayGan(),
      branch: eight.getDayZhi(),
      hidden_stems: eight.getDayHideGan(),
      ten_god_stem: eight.getDayShiShenGan(),
      ten_god_hidden: eight.getDayShiShenZhi(),
      wuxing: eight.getDayWuXing()
    },
    {
      key: "time",
      label: "time",
      ganzhi: eight.getTime(),
      stem: eight.getTimeGan(),
      branch: eight.getTimeZhi(),
      hidden_stems: eight.getTimeHideGan(),
      ten_god_stem: eight.getTimeShiShenGan(),
      ten_god_hidden: eight.getTimeShiShenZhi(),
      wuxing: eight.getTimeWuXing()
    }
  ];

  const yun = eight.getYun(gender === "female" ? 0 : 1);
  const daYun = yun.getDaYun(10).map(d => ({
    start_year: d.getStartYear(),
    end_year: d.getEndYear(),
    start_age: d.getStartAge(),
    end_age: d.getEndAge(),
    gan_zhi: d.getGanZhi()
  }));

  return {
    solar_date: solar.toYmdHms(),
    lunar_date: lunar.toString(),
    pillars,
    day_master: {
      stem: eight.getDayGan(),
      element: STEM_ELEMENT[eight.getDayGan()],
      branch: eight.getDayZhi()
    },
    day_branch: eight.getDayZhi(),
    spouse_palace_branch: eight.getDayZhi(),
    luck: {
      direction: yun.isForward() ? "forward" : "backward",
      start_solar: yun.getStartSolar().toYmd(),
      start_years_months_days: {
        years: yun.getStartYear(),
        months: yun.getStartMonth(),
        days: yun.getStartDay()
      },
      da_yun: daYun
    }
  };
}

function calculateElementProfile(pillars) {
  const score = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const pillar of pillars) {
    score[STEM_ELEMENT[pillar.stem]] += 1.2;
    score[BRANCH_ELEMENT[pillar.branch]] += 0.7;
    pillar.hidden_stems.forEach((stem, index) => {
      score[STEM_ELEMENT[stem]] += index === 0 ? 0.7 : 0.35;
    });
  }
  const monthBranch = pillars.find(p => p.key === "month").branch;
  const seasonElement = BRANCH_ELEMENT[monthBranch];
  score[seasonElement] *= 1.35;
  const total = Object.values(score).reduce((sum, value) => sum + value, 0);
  return Object.fromEntries(Object.entries(score).map(([key, value]) => [key, round(value / total * 100, 2)]));
}

function controlledElement(dayMasterElement) {
  return {
    wood: "earth",
    fire: "metal",
    earth: "water",
    metal: "wood",
    water: "fire"
  }[dayMasterElement];
}

function controllingElement(dayMasterElement) {
  return {
    wood: "metal",
    fire: "water",
    earth: "wood",
    metal: "fire",
    water: "earth"
  }[dayMasterElement];
}

function getPeachBlossomBranch(branch) {
  if (["申", "子", "辰"].includes(branch)) return "酉";
  if (["寅", "午", "戌"].includes(branch)) return "卯";
  if (["亥", "卯", "未"].includes(branch)) return "子";
  return "午";
}

function isClash(a, b) {
  return ["子午", "午子", "丑未", "未丑", "寅申", "申寅", "卯酉", "酉卯", "辰戌", "戌辰", "巳亥", "亥巳"].includes(a + b);
}

function findCurrentLuck(bazi, asOfYear) {
  return bazi.luck.da_yun.find(d => d.start_year <= asOfYear && d.end_year >= asOfYear) || null;
}

function buildZiwei(date, time, gender) {
  const hourIndex = getHourBranchIndex(time.hour, time.minute);
  const astrolabe = astro.bySolar(`${date.year}-${date.month}-${date.day}`, hourIndex, gender === "female" ? "female" : "male", true, "en-US");
  const spouse = astrolabe.palaces.find(p => p.name === "spouse");
  return {
    solar_date: astrolabe.solarDate,
    lunar_date: astrolabe.lunarDate,
    time: astrolabe.time,
    sign: astrolabe.sign,
    zodiac: astrolabe.zodiac,
    five_elements_class: astrolabe.fiveElementsClass,
    spouse_palace: spouse ? {
      name: spouse.name,
      earthly_branch: spouse.earthlyBranch,
      heavenly_stem: spouse.heavenlyStem,
      major_stars: (spouse.majorStars || []).map(s => s.name),
      minor_stars: (spouse.minorStars || []).map(s => s.name),
      adjective_stars: (spouse.adjectiveStars || []).map(s => s.name)
    } : null
  };
}

function localToUtc(date, time) {
  return new Date(Date.UTC(date.year, date.month - 1, date.day, time.hour - 9, time.minute, 0));
}

function signFromLongitude(longitude) {
  return SIGN_NAMES[Math.floor(normalizeDegrees(longitude) / 30)];
}

function getPlanetLongitudes(date, time, location) {
  const utc = localToUtc(date, time);
  const t = Astronomy.MakeTime(utc);
  const planets = {};
  const sun = Astronomy.SunPosition(t);
  planets.Sun = { longitude: round(sun.elon, 3), sign: signFromLongitude(sun.elon) };
  for (const body of ["Moon", "Venus", "Mars", "Jupiter", "Saturn"]) {
    const vector = Astronomy.GeoVector(Astronomy.Body[body], t, true);
    const ecliptic = Astronomy.Ecliptic(vector);
    planets[body] = {
      longitude: round(ecliptic.elon, 3),
      latitude: round(ecliptic.elat, 3),
      sign: signFromLongitude(ecliptic.elon)
    };
  }
  const asc = calculateAscendant(utc, location.latitude, location.longitude);
  return {
    utc: utc.toISOString(),
    planets,
    ascendant: { longitude: round(asc, 3), sign: signFromLongitude(asc) },
    descendant: { longitude: round(normalizeDegrees(asc + 180), 3), sign: signFromLongitude(asc + 180) },
    note: "Western astrology values use geocentric tropical longitudes; ascendant is an approximate local calculation."
  };
}

function getApproxLahiriAyanamsa(date) {
  return round(23.85 + (date.year - 2000) * 0.01397, 3);
}

function nakshatraFromLongitude(longitude) {
  const normalized = normalizeDegrees(longitude);
  const size = 360 / 27;
  const index = Math.floor(normalized / size);
  const within = normalized - index * size;
  return {
    name: NAKSHATRA_NAMES[index],
    index: index + 1,
    pada: Math.floor(within / (size / 4)) + 1,
    degrees_in_nakshatra: round(within, 3)
  };
}

function buildVedicApproximation(date, western) {
  const ayanamsa = getApproxLahiriAyanamsa(date);
  const planets = {};
  for (const [name, value] of Object.entries(western.planets)) {
    const sidereal = normalizeDegrees(value.longitude - ayanamsa);
    planets[name] = {
      sidereal_longitude: round(sidereal, 3),
      sidereal_sign: signFromLongitude(sidereal),
      nakshatra: nakshatraFromLongitude(sidereal)
    };
  }
  const lagnaLongitude = normalizeDegrees(western.ascendant.longitude - ayanamsa);
  const seventhLongitude = normalizeDegrees(lagnaLongitude + 180);
  return {
    calculation_status: "approximate_sidereal_support",
    ayanamsa: {
      name: "approx_lahiri",
      degrees: ayanamsa,
      note: "Approximate Lahiri ayanamsa is used for symbolic support. This is not a full Jyotish engine."
    },
    lagna: {
      sidereal_longitude: round(lagnaLongitude, 3),
      sidereal_sign: signFromLongitude(lagnaLongitude),
      nakshatra: nakshatraFromLongitude(lagnaLongitude)
    },
    seventh_house: {
      sidereal_longitude: round(seventhLongitude, 3),
      sidereal_sign: signFromLongitude(seventhLongitude),
      nakshatra: nakshatraFromLongitude(seventhLongitude)
    },
    planets,
    relationship_signals: {
      moon_nakshatra: planets.Moon?.nakshatra,
      venus_sign: planets.Venus?.sidereal_sign,
      venus_nakshatra: planets.Venus?.nakshatra,
      mars_sign: planets.Mars?.sidereal_sign,
      seventh_sign: signFromLongitude(seventhLongitude)
    }
  };
}

function calculateAscendant(dateUtc, latitude, longitude) {
  const jd = dateUtc.getTime() / 86400000 + 2440587.5;
  const t = (jd - 2451545.0) / 36525;
  const gmst = normalizeDegrees(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * t * t - t * t * t / 38710000);
  const lst = normalizeDegrees(gmst + longitude);
  const eps = (23.439291 - 0.0130042 * t) * Math.PI / 180;
  const theta = lst * Math.PI / 180;
  const phi = latitude * Math.PI / 180;
  const y = -Math.cos(theta);
  const x = Math.sin(theta) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps);
  return normalizeDegrees(Math.atan2(y, x) * 180 / Math.PI);
}

function band(score) {
  if (score >= 82) return "upper";
  if (score >= 66) return "middle-upper";
  if (score >= 50) return "middle";
  if (score >= 36) return "lower-middle";
  return "lower";
}

function lerp(min, max, t) {
  return min + (max - min) * clamp(t, 0, 1);
}

function hashUnit(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
}

function rangeValue(key, presentation, t, digits = 0) {
  const source = APPEARANCE_RULES.numeric_ranges[key];
  if (!source) throw new Error(`Missing appearance numeric range: ${key}`);
  const range = Array.isArray(source)
    ? source
    : (source[presentation] || source.androgynous || source.feminine || source.masculine);
  return round(lerp(range[0], range[1], t), digits);
}

function confidenceFromScore(score) {
  if (score >= 0.74) return "높음";
  if (score >= 0.58) return "중간";
  return "낮음";
}

function agreementFromScore(score) {
  if (score >= 0.76) return "강한 합의";
  if (score >= 0.6) return "중간 합의";
  return "약한 합의";
}

function elementKo(element) {
  return APPEARANCE_RULES.element_visual_traits[element]?.ko || ELEMENT_KO[element] || element;
}

function joinNonEmpty(values) {
  return values.filter(Boolean).join(", ");
}

function detailedField({ value, measurements = {}, description, basis = [], confidence = 0.62, imageUse, prompt, cautions = [] }) {
  return {
    "값": value,
    "세부수치": measurements,
    "자연어묘사": description,
    "근거엔진": basis,
    "합의수준": agreementFromScore(confidence),
    "신뢰도": round(confidence, 2),
    "신뢰도라벨": confidenceFromScore(confidence),
    "이미지반영방식": imageUse,
    "프롬프트문장": prompt,
    "주의사항": cautions
  };
}

function getElementBias(context, element) {
  return clamp((context.elementProfile[element] || 0) / 100, 0, 1);
}

function buildEngineBasis(profile, context) {
  const baziElement = profile.basis.spouse_palace_element;
  const stars = profile.basis.ziwei_spouse_major_stars.concat(profile.basis.ziwei_spouse_minor_stars);
  const western = profile.basis.western_relationship_signals;
  const vedic = context.vedic?.relationship_signals;
  const nine = context.auxiliaryLayers?.nine_star_ki;
  const numerology = context.auxiliaryLayers?.numerology;
  const visualElements = profile.element_profile || context.elementProfile;
  return [
    `사주: 배우자궁 ${elementKo(baziElement)} 기운, 배우자성 ${elementKo(profile.basis.spouse_star_element)} 기운`,
    stars.length ? `자미두수: 부부궁 별 ${stars.join(", ")}` : "자미두수: 부부궁 별 정보 없음",
    `서양점성: Venus ${western.venus}, Mars ${western.mars}, Moon ${western.moon}, Descendant ${western.descendant}`,
    vedic ? `베다점성 근사: Venus ${vedic.venus_sign}, Mars ${vedic.mars_sign}, Moon Nakshatra ${vedic.moon_nakshatra?.name}, 7th ${vedic.seventh_sign}` : null,
    nine ? `구성기학: ${nine.annual_star_label}` : null,
    numerology ? `수비학: life path ${numerology.life_path_number}, expression ${numerology.expression_number}` : null,
    `이미지용 오행분포: 목 ${round(visualElements.wood, 1)} / 화 ${round(visualElements.fire, 1)} / 토 ${round(visualElements.earth, 1)} / 금 ${round(visualElements.metal, 1)} / 수 ${round(visualElements.water, 1)}`,
    `원국 오행분포: 목 ${round(context.elementProfile.wood, 1)} / 화 ${round(context.elementProfile.fire, 1)} / 토 ${round(context.elementProfile.earth, 1)} / 금 ${round(context.elementProfile.metal, 1)} / 수 ${round(context.elementProfile.water, 1)}`
  ].filter(Boolean);
}

function describeSilhouette(presentation, sharpness, softness, stability) {
  if (sharpness >= 70 && stability >= 62) return presentation === "masculine" ? "탄탄하고 선이 정돈된 균형형" : "슬림하지만 골격선이 또렷한 균형형";
  if (softness >= 66) return "부드러운 곡선이 있는 균형형";
  if (stability >= 72) return "안정감 있고 현실적인 균형형";
  return "과장되지 않은 자연스러운 균형형";
}

function describeBodyShapeLock({ height, headRatio, shoulderHipRatio, presentation }) {
  const heightText = presentation === "masculine"
    ? height >= 181 ? "visibly tall Korean male build" : height <= 171 ? "moderately compact Korean male build" : "average-tall Korean male build"
    : height >= 168 ? "visibly tall build" : height <= 158 ? "compact build" : "balanced height build";
  const ratioText = headRatio >= 7.55
    ? "longer vertical body proportion, smaller head impression"
    : headRatio <= 7.25
      ? "more compact body proportion, slightly larger head impression"
      : "balanced head-to-body proportion";
  const shoulderText = shoulderHipRatio >= 1.18
    ? "shoulders visibly broader than hips"
    : shoulderHipRatio <= 1.08
      ? "soft straight shoulder-to-hip line without broad shoulders"
      : "balanced shoulder-to-hip line";
  return `${heightText}; ${ratioText}; ${shoulderText}; keep the silhouette ordinary and measurable, not model-like`;
}

function describeFaceShapeLock({ faceLength, faceWidth, faceRatio, cheekboneWidth, jawWidth, chinWidth, upperThird, middleThird, lowerThird }) {
  const ratioText = faceRatio >= 1.46
    ? "visibly long and narrow face, clear vertical length"
    : faceRatio >= 1.38
      ? "long oval face, slightly narrower than average"
      : faceRatio <= 1.29
        ? "shorter and wider face, compact vertical length"
        : "balanced oval face, neither long nor wide";
  const widthText = faceWidth <= 136
    ? "narrow cheek plane"
    : faceWidth >= 150
      ? "broader cheek plane"
      : "moderate cheek width";
  const jawRatio = jawWidth / cheekboneWidth;
  const jawText = jawRatio <= 0.77
    ? "tapered lower jaw under wider cheekbones"
    : jawRatio >= 0.83
      ? "stable broader lower jaw"
      : "moderately tapered jaw";
  const chinText = chinWidth <= 39
    ? "compact narrow chin"
    : chinWidth >= 44
      ? "broader chin end"
      : "medium chin width";
  const thirdText = lowerThird >= 35
    ? "slightly longer lower third"
    : lowerThird <= 32.8
      ? "shorter lower third and softer chin area"
      : middleThird >= 35
        ? "middle third reads slightly longer"
        : upperThird >= 32.5
          ? "forehead third reads slightly longer"
          : "balanced facial thirds";
  return `${ratioText}; ${widthText}; ${jawText}; ${chinText}; ${thirdText}; do not collapse this into a generic average oval face`;
}

function describeEyeShapeLock({ eyeWidth, eyeHeight, eyeSlant, eyeDistance, pupilDistance }) {
  const aspect = eyeWidth / Math.max(eyeHeight, 1);
  const aspectText = aspect >= 3.35
    ? "long narrow eyes with restrained height"
    : aspect <= 2.7
      ? "rounder eyes with more vertical openness"
      : "balanced almond-like eyes";
  const slantText = eyeSlant >= 4.5
    ? "noticeably lifted outer eye corners"
    : eyeSlant <= 0
      ? "nearly level outer eye corners"
      : "slightly lifted outer eye corners";
  const spacingText = eyeDistance >= 35
    ? "slightly wider-set eyes"
    : eyeDistance <= 32
      ? "slightly closer-set eyes"
      : "balanced eye spacing";
  const pupilText = pupilDistance >= 65
    ? "wider interpupillary distance"
    : pupilDistance <= 61
      ? "narrower interpupillary distance"
      : "average interpupillary distance";
  return `${aspectText}; ${slantText}; ${spacingText}; ${pupilText}; keep natural Korean eyelids and realistic gaze`;
}

function describeNoseShapeLock({ noseLength, alarWidth, noseTip, bridgeScore }) {
  const lengthText = noseLength >= 57
    ? "slightly longer central nose line"
    : noseLength <= 49
      ? "shorter central nose line"
      : "medium nose length";
  const widthText = alarWidth <= 34
    ? "narrower alar base"
    : alarWidth >= 39
      ? "wider natural alar base"
      : "medium alar width";
  const tipText = noseTip >= 18
    ? "more projected nose tip"
    : noseTip <= 15
      ? "softer lower-projection nose tip"
      : "moderate nose tip projection";
  const bridgeText = bridgeScore >= 0.64
    ? "cleaner and more defined bridge"
    : bridgeScore <= 0.5
      ? "softer lower bridge definition"
      : "moderate natural bridge";
  return `${lengthText}; ${widthText}; ${tipText}; ${bridgeText}; avoid plastic-surgery sharpness`;
}

function describeMouthShapeLock({ mouthWidth, upperLip, lowerLip, mouthCorner, philtrum }) {
  const widthText = mouthWidth >= 51
    ? "wider mouth line"
    : mouthWidth <= 45
      ? "narrower mouth line"
      : "medium mouth width";
  const lipText = lowerLip - upperLip >= 2.8
    ? "lower lip visibly fuller than upper lip"
    : upperLip >= lowerLip - 0.5
      ? "upper and lower lips close in thickness"
      : "natural lower-lip emphasis";
  const cornerText = mouthCorner >= 4
    ? "soft upward mouth corners and approachable half-smile"
    : mouthCorner <= 0
      ? "level restrained mouth corners"
      : "slightly raised but restrained mouth corners";
  const philtrumText = philtrum >= 14
    ? "slightly longer philtrum"
    : philtrum <= 12
      ? "shorter philtrum"
      : "medium philtrum length";
  return `${widthText}; ${lipText}; ${cornerText}; ${philtrumText}; keep expression realistic and not influencer-like`;
}

function buildIdentityShapeSummary(parts) {
  return [
    `Body: ${parts.body}`,
    `Face: ${parts.face}`,
    `Eyes: ${parts.eyes}`,
    `Nose: ${parts.nose}`,
    `Mouth: ${parts.mouth}`
  ].join(" | ");
}

function buildDetailedAppearance(profile, context) {
  const presentation = profile.counterpart_gender_presentation;
  const stats = profile.statistical_indices;
  const seed = `${profile.render_traits.seed}|detailed-appearance`;
  const jitter = (salt, amount = 0.06) => (hashUnit(`${seed}|${salt}`) - 0.5) * amount;
  const visualElementProfile = profile.element_profile || context.elementProfile;
  const getVisualElementBias = (element) => clamp((visualElementProfile[element] || 0) / 100, 0, 1);
  const sharp = stats.sharpness / 100;
  const soft = stats.softness / 100;
  const warm = stats.warmth / 100;
  const social = stats.social_magnetism / 100;
  const stable = stats.relationship_stability / 100;
  const attractive = stats.attractiveness_score / 100;
  const wood = getVisualElementBias("wood");
  const fire = getVisualElementBias("fire");
  const earth = getVisualElementBias("earth");
  const metal = getVisualElementBias("metal");
  const water = getVisualElementBias("water");

  const heightT = clamp(0.48 + wood * 0.22 + stable * 0.08 - earth * 0.06 + jitter("height", 0.14), 0.12, 0.9);
  const height = rangeValue("height_cm", presentation, heightT, 1);
  const headRatio = round(7.15 + attractive * 0.55 + wood * 0.25 + sharp * 0.18 + jitter("head-ratio", 0.18), 2);
  const headHeight = round(height / headRatio, 1);
  const shoulderT = clamp(0.45 + metal * 0.24 + stable * 0.12 + sharp * 0.08 + jitter("shoulder", 0.12), 0.1, 0.92);
  const waistT = clamp(0.42 + earth * 0.16 + stable * 0.1 - wood * 0.05 + jitter("waist", 0.1), 0.08, 0.9);
  const hipT = clamp(0.44 + earth * 0.12 + soft * 0.12 + jitter("hip", 0.1), 0.08, 0.9);
  const shoulder = rangeValue("shoulder_width_cm", presentation, shoulderT, 1);
  const waist = rangeValue("waist_width_cm", presentation, waistT, 1);
  const hip = rangeValue("hip_width_cm", presentation, hipT, 1);
  const shoulderHipRatio = round(shoulder / hip, 2);

  const faceLengthT = clamp(0.42 + wood * 0.22 + sharp * 0.12 - soft * 0.05 + jitter("face-length", 0.12), 0.12, 0.9);
  const faceWidthT = clamp(0.42 + earth * 0.12 + soft * 0.16 - metal * 0.08 + jitter("face-width", 0.12), 0.1, 0.88);
  const faceLength = rangeValue("face_length_mm", null, faceLengthT, 0);
  const faceWidth = rangeValue("face_width_mm", null, faceWidthT, 0);
  const faceRatio = round(faceLength / faceWidth, 2);
  const upperThird = round(31 + wood * 1.8 - earth * 0.7 + jitter("upper-third", 1.2), 1);
  const middleThird = round(34 + metal * 2.1 + water * 0.9 + jitter("middle-third", 1.2), 1);
  const lowerThird = round(100 - upperThird - middleThird, 1);
  const cheekboneWidth = round(faceWidth * lerp(0.94, 1.01, soft + attractive * 0.2), 0);
  const jawWidth = round(faceWidth * lerp(0.72, 0.84, stable + earth * 0.3), 0);
  const chinWidth = round(faceWidth * lerp(0.24, 0.31, stable + metal * 0.2), 0);

  const eyeWidth = rangeValue("eye_width_mm", null, clamp(0.44 + sharp * 0.24 + attractive * 0.12 + jitter("eye-width", 0.1), 0.08, 0.92), 0);
  const eyeHeight = rangeValue("eye_height_mm", null, clamp(0.38 + soft * 0.14 + fire * 0.08 + jitter("eye-height", 0.1), 0.08, 0.9), 0);
  const eyeSlant = rangeValue("eye_outer_corner_degrees", null, clamp(0.45 + sharp * 0.35 - soft * 0.1 + jitter("eye-slant", 0.12), 0.05, 0.95), 1);
  const eyeDistance = round(31 + faceWidth * 0.02 + jitter("eye-distance", 3), 0);
  const pupilDistance = round(58 + faceWidth * 0.04 + jitter("pupil-distance", 3), 0);
  const browLength = round(42 + eyeWidth * 0.18 + sharp * 4 + jitter("brow-length", 3), 0);
  const browThickness = round(4.2 + stable * 1.6 + metal * 0.7 + jitter("brow-thickness", 0.8), 1);
  const browAngle = round(lerp(-1, 8, clamp(0.42 + sharp * 0.35 + jitter("brow-angle", 0.12), 0, 1)), 1);

  const noseLength = rangeValue("nose_length_mm", null, clamp(0.46 + metal * 0.18 + sharp * 0.14 + jitter("nose-length", 0.1), 0.08, 0.92), 0);
  const alarWidth = rangeValue("alar_width_mm", null, clamp(0.45 + earth * 0.16 - metal * 0.08 + jitter("alar-width", 0.1), 0.08, 0.9), 0);
  const noseTip = round(14 + sharp * 4 + stable * 2 + jitter("nose-tip", 2), 0);
  const bridgeScore = round(clamp(0.48 + metal * 0.28 + sharp * 0.18, 0, 1), 2);

  const mouthWidth = rangeValue("mouth_width_mm", null, clamp(0.42 + warm * 0.28 + fire * 0.15 + jitter("mouth-width", 0.1), 0.08, 0.92), 0);
  const upperLip = rangeValue("upper_lip_mm", null, clamp(0.36 + warm * 0.18 + soft * 0.12 + jitter("upper-lip", 0.1), 0.08, 0.9), 1);
  const lowerLip = rangeValue("lower_lip_mm", null, clamp(0.42 + warm * 0.2 + water * 0.08 + jitter("lower-lip", 0.1), 0.08, 0.9), 1);
  const mouthCorner = round(lerp(-2, 6, clamp(0.42 + warm * 0.32 + social * 0.12 + jitter("mouth-corner", 0.12), 0.05, 0.95)), 1);
  const philtrum = round(12 + stable * 3 - fire * 1 + jitter("philtrum", 1.4), 1);

  const hairLength = presentation === "masculine"
    ? round(4 + hashUnit(`${seed}|hair`) * 7, 1)
    : round(24 + hashUnit(`${seed}|hair`) * 28, 1);
  const skinTone = warm >= 0.64 ? "밝은 웜 뉴트럴" : water >= 0.22 ? "밝은 쿨 뉴트럴" : "맑은 뉴트럴";
  const hairStyle = presentation === "masculine"
    ? "자연스러운 다크 헤어, 짧고 단정한 질감"
    : water >= 0.22
      ? "다크브라운-블랙 계열, 중간 길이 이상의 부드러운 웨이브"
      : "다크브라운 계열, 자연스럽게 정돈된 헤어";
  const silhouette = describeSilhouette(presentation, stats.sharpness, stats.softness, stats.relationship_stability);
  const basis = buildEngineBasis(profile, context);
  const confidenceBase = clamp(0.52 + attractive * 0.16 + stable * 0.12 + (context.birthTimeUnknown ? -0.12 : 0), 0.38, 0.86);

  const shapeLocks = {
    body: describeBodyShapeLock({ height, headRatio, shoulderHipRatio, presentation }),
    face: describeFaceShapeLock({ faceLength, faceWidth, faceRatio, cheekboneWidth, jawWidth, chinWidth, upperThird, middleThird, lowerThird }),
    eyes: describeEyeShapeLock({ eyeWidth, eyeHeight, eyeSlant, eyeDistance, pupilDistance }),
    nose: describeNoseShapeLock({ noseLength, alarWidth, noseTip, bridgeScore }),
    mouth: describeMouthShapeLock({ mouthWidth, upperLip, lowerLip, mouthCorner, philtrum })
  };
  const identityShapeSummary = buildIdentityShapeSummary(shapeLocks);

  const bodyPrompt = `${height} cm tall, ${headRatio}-head body proportion, head height about ${headHeight} cm, shoulder width about ${shoulder} cm, waist width about ${waist} cm, hip width about ${hip} cm, shoulder-to-hip ratio about ${shoulderHipRatio}, ${silhouette}. Visible body shape lock: ${shapeLocks.body}`;
  const facePrompt = `${profile.appearance_estimate.face_shape}, face length about ${faceLength} mm, face width about ${faceWidth} mm, face length-to-width ratio ${faceRatio}, upper-middle-lower facial thirds about ${upperThird}:${middleThird}:${lowerThird}, cheekbone width about ${cheekboneWidth} mm, jaw width about ${jawWidth} mm, chin width about ${chinWidth} mm. Visible face shape lock: ${shapeLocks.face}`;
  const eyePrompt = `${profile.appearance_estimate.eyes}, eye width about ${eyeWidth} mm, eye height about ${eyeHeight} mm, outer corners tilted about ${eyeSlant} degrees, inner eye distance about ${eyeDistance} mm, interpupillary distance about ${pupilDistance} mm, calm realistic gaze. Visible eye shape lock: ${shapeLocks.eyes}`;
  const nosePrompt = `${profile.appearance_estimate.nose}, nose length about ${noseLength} mm, alar width about ${alarWidth} mm, nose tip projection about ${noseTip} mm, bridge definition score ${bridgeScore}, minimal nostril emphasis. Visible nose shape lock: ${shapeLocks.nose}`;
  const mouthPrompt = `${profile.appearance_estimate.mouth}, mouth width about ${mouthWidth} mm, upper lip about ${upperLip} mm, lower lip about ${lowerLip} mm, mouth corners tilted about ${mouthCorner} degrees, philtrum about ${philtrum} mm. Visible mouth shape lock: ${shapeLocks.mouth}`;

  return {
    "스키마버전": "2026-06-29",
    "수치정책": "cm/mm 값은 실제 인물 예측값이 아니라 이미지 생성용 파라미터입니다.",
    "전체신체": detailedField({
      value: silhouette,
      measurements: {
        "키_cm": height,
        "키_범위_cm": presentation === "masculine" ? "166-188" : presentation === "feminine" ? "154-174" : "158-182",
        "머리비율": headRatio,
        "머리높이_cm": headHeight,
        "어깨너비_cm": shoulder,
        "허리너비_cm": waist,
        "골반너비_cm": hip,
        "어깨골반비": shoulderHipRatio,
        "상하체비율": wood >= 0.22 ? "45:55" : "46:54"
      },
      description: `${silhouette}입니다. 과장된 모델 체형보다 현실적인 옷핏과 자세를 우선합니다.`,
      basis,
      confidence: confidenceBase,
      imageUse: `전신 또는 반신 이미지에서 키감, 어깨선, 옷핏, 자세를 제한합니다. 형상잠금: ${shapeLocks.body}`,
      prompt: bodyPrompt,
      cautions: ["실제 배우자의 키나 신체 치수를 예측한 값이 아닙니다."]
    }),
    "얼굴전체": detailedField({
      value: profile.appearance_estimate.face_shape,
      measurements: {
        "얼굴길이_mm": faceLength,
        "얼굴폭_mm": faceWidth,
        "얼굴장폭비": faceRatio,
        "상정비율": upperThird,
        "중정비율": middleThird,
        "하정비율": lowerThird,
        "광대폭_mm": cheekboneWidth,
        "턱폭_mm": jawWidth,
        "턱끝폭_mm": chinWidth,
        "대칭감점수": round(clamp(attractive + metal * 0.1, 0, 1), 2)
      },
      description: "얼굴은 상징 신호의 균형감과 선명도를 반영해 길이감, 폭, 하관 안정감을 함께 조정합니다.",
      basis,
      confidence: confidenceBase + 0.03,
      imageUse: `얼굴형, 여백, 광대와 하관의 비율을 프롬프트에서 고정합니다. 형상잠금: ${shapeLocks.face}`,
      prompt: facePrompt,
      cautions: ["관상학적 운명 판정이 아니라 얼굴 구조 생성 규칙입니다."]
    }),
    "눈": detailedField({
      value: profile.appearance_estimate.eyes,
      measurements: {
        "눈가로_mm": eyeWidth,
        "눈세로_mm": eyeHeight,
        "눈꼬리각도": eyeSlant,
        "눈사이거리_mm": eyeDistance,
        "동공간거리_mm": pupilDistance,
        "눈썹눈거리_mm": round(15 + sharp * 4 + jitter("brow-eye-distance", 2), 0),
        "쌍꺼풀인상": sharp >= 0.62 ? "또렷하지만 자연스러운 속쌍/얕은 쌍꺼풀" : "자연스럽고 과하지 않은 눈꺼풀"
      },
      description: "눈은 관계 신호의 선명함, 수기운의 깊이, 금성/도화 계열의 매력을 가장 직접적으로 반영하는 부위로 사용합니다.",
      basis,
      confidence: confidenceBase + 0.05,
      imageUse: `눈 크기를 과장하지 않고 가로 길이, 눈꼬리, 눈빛의 온도를 조정합니다. 형상잠금: ${shapeLocks.eyes}`,
      prompt: eyePrompt,
      cautions: ["과도한 유혹적 시선, 애니메이션식 큰 눈은 금지합니다."]
    }),
    "눈썹": detailedField({
      value: sharp >= 0.64 ? "정돈된 살짝 상승형 눈썹" : "부드럽게 정리된 자연형 눈썹",
      measurements: {
        "눈썹길이_mm": browLength,
        "눈썹두께_mm": browThickness,
        "눈썹각도": browAngle,
        "밀도": stable >= 0.65 ? "중간 이상" : "중간",
        "곡률": soft >= 0.62 ? "부드러운 아치" : "낮은 아치"
      },
      description: "눈썹은 형제궁/사회적 인상보다 이미지에서는 지적 정돈감과 인상 강도를 조절하는 장치로 씁니다.",
      basis,
      confidence: confidenceBase,
      imageUse: "눈매와 함께 첫인상의 선명도와 부드러움을 조절합니다.",
      prompt: `eyebrows about ${browLength} mm long and ${browThickness} mm thick, angle about ${browAngle} degrees, natural density, clean but not overdrawn`,
      cautions: ["문신눈썹처럼 보이지 않게 합니다."]
    }),
    "코": detailedField({
      value: profile.appearance_estimate.nose,
      measurements: {
        "코길이_mm": noseLength,
        "콧볼폭_mm": alarWidth,
        "코끝돌출_mm": noseTip,
        "콧대선명도": bridgeScore,
        "콧구멍노출도": "낮음-중간"
      },
      description: "코는 재백궁 상징을 직접 재력 판정으로 쓰지 않고, 안정감과 얼굴 중앙 균형을 만드는 시각 요소로 씁니다.",
      basis,
      confidence: confidenceBase - 0.01,
      imageUse: `콧대, 코끝, 콧볼 폭을 균형형으로 제한해 플라스틱 성형 인상을 피합니다. 형상잠금: ${shapeLocks.nose}`,
      prompt: nosePrompt,
      cautions: ["재력이나 성격을 코 모양으로 단정하지 않습니다."]
    }),
    "입과미소": detailedField({
      value: profile.appearance_estimate.mouth,
      measurements: {
        "입가로_mm": mouthWidth,
        "윗입술_mm": upperLip,
        "아랫입술_mm": lowerLip,
        "입꼬리각도": mouthCorner,
        "인중길이_mm": philtrum,
        "미소노출도": warm >= 0.66 ? "약한 반미소" : "절제된 미소"
      },
      description: "입은 화기운, 금성 신호, 사회적 매력 지표를 반영하되 과한 모델식 표정은 피합니다.",
      basis,
      confidence: confidenceBase + 0.02,
      imageUse: `따뜻함과 접근성을 반미소, 입꼬리, 입술 두께로 조절합니다. 형상잠금: ${shapeLocks.mouth}`,
      prompt: mouthPrompt,
      cautions: ["과도한 치아 노출이나 선정적 입술 표현을 피합니다."]
    }),
    "피부헤어스타일": detailedField({
      value: `${skinTone}, ${hairStyle}`,
      measurements: {
        "피부톤": skinTone,
        "피부질감": "자연 피부결, 약한 모공, 과한 보정 없음",
        "혈색": warm >= 0.63 ? "따뜻한 혈색" : "차분한 혈색",
        "헤어길이_cm": hairLength,
        "헤어질감": water >= 0.22 ? "부드럽고 윤기 있음" : "단정하고 자연스러움",
        "메이크업강도": "낮음-중간"
      },
      description: "피부와 헤어는 문화권, 오행 온도, 금성/달 계열 신호를 시각적으로 연결하는 보조 필드입니다.",
      basis,
      confidence: confidenceBase,
      imageUse: "피부 보정 과잉을 막고 현실적인 인물감을 유지합니다.",
      prompt: `${skinTone} skin tone with realistic texture and healthy subtle blood color, ${hairStyle}, hair length about ${hairLength} cm, understated contemporary styling`,
      cautions: ["국적/문화권 이미지는 스타일 맥락이며 실제 국적 단정이 아닙니다."]
    }),
    "스타일촬영": detailedField({
      value: profile.atmosphere.style,
      measurements: {
        "색상팔레트": profile.palette,
        "상징물": profile.symbols,
        "렌즈": "50mm-85mm realistic portrait",
        "조명": profile.target === "recent-connection" ? "따뜻한 자연광" : "차분한 자연광",
        "배경": "현대적 생활 공간, 과한 장식 없음"
      },
      description: "스타일은 엔진 합의가 만든 분위기를 옷, 조명, 배경 색감으로 변환합니다.",
      basis,
      confidence: confidenceBase + 0.04,
      imageUse: "최종 프롬프트의 의상, 조명, 배경, 카메라 문장을 구성합니다.",
      prompt: `${profile.composition} ${profile.palette.join(", ")} color palette, understated contemporary clothing, realistic portrait photography, no text, no watermark`,
      cautions: ["민족의상 고정관념이나 과한 판타지 소품은 금지합니다."]
    }),
    "프롬프트조립": {
      "기본문장": [
        bodyPrompt,
        facePrompt,
        eyePrompt,
        nosePrompt,
        mouthPrompt
      ],
      "식별형상요약": identityShapeSummary,
      "금지조건": APPEARANCE_RULES.negative_prompt,
      "최종프롬프트용요약": joinNonEmpty([
        `Strict visible identity shape lock: ${identityShapeSummary}. The generated person must visibly follow these shape differences and must not become a generic average face.`,
        bodyPrompt,
        facePrompt,
        eyePrompt,
        nosePrompt,
        mouthPrompt,
        `${skinTone} skin tone, ${hairStyle}`,
        profile.composition
      ])
    }
  };
}

function buildReportFields(profile, context) {
  const activation = profile.basis.current_relationship_activation;
  const activeSignals = activation
    ? [
        activation.peach_blossom_active ? "도화 활성" : null,
        activation.dayun_spouse_palace_clash ? "대운 배우자궁 충" : null,
        activation.year_spouse_palace_clash ? "세운 배우자궁 충" : null
      ].filter(Boolean)
    : [];
  return {
    "스키마버전": REPORT_SECTION_SCHEMA.schema_version,
    "요약": {
      "최종인연상요약": `${profile.age_estimate.visual_age_phrase} ${profile.nationality_estimate.inferred_partner_nationality} ${profile.counterpart_gender_presentation} profile with ${profile.atmosphere.first_impression}`,
      "입력신뢰도": context.birthTimeUnknown ? "중간 이하: 출생시 미상으로 시간 민감 항목 감점" : "중간 이상: 출생시 제공, 좌표 보정 적용",
      "엔진합의도": agreementFromScore(profile.image_parameters ? profile.image_parameters["얼굴전체"].신뢰도 : 0.62),
      "주의문구": "상징 기반 인연 프로필이며 실제 인물의 신상, 외모, 재력, 미래 사건을 보장하지 않습니다."
    },
    "인연기본프로필": {
      "추론나이대": `${profile.age_estimate.estimated_age_min}-${profile.age_estimate.estimated_age_max}세`,
      "상대나이감": profile.age_estimate.relative_age,
      "추론문화권": profile.nationality_estimate.visual_ethnocultural_context,
      "인연유형": profile.target_label,
      "첫인상": profile.atmosphere.first_impression,
      "관계속도": profile.personality_estimate.relationship_style,
      "장기관계가능성": profile.statistical_indices.relationship_stability
    },
    "외모신체": {
      "외모밴드": profile.statistical_indices.attractiveness_band,
      "외모점수": profile.statistical_indices.attractiveness_score,
      "얼굴형": profile.appearance_estimate.face_shape,
      "눈": profile.appearance_estimate.eyes,
      "코": profile.appearance_estimate.nose,
      "입": profile.appearance_estimate.mouth,
      "상세파라미터위치": "profile.image_parameters"
    },
    "성격관계패턴": {
      "정서톤": profile.personality_estimate.emotional_tone,
      "강점": profile.personality_estimate.strengths,
      "주의점": profile.personality_estimate.risks,
      "신뢰형성": profile.statistical_indices.relationship_stability >= 70 ? "천천히 깊어지는 안정형" : "끌림과 검증이 함께 필요한 조정형"
    },
    "인연시기": {
      "기준일": context.current.as_of_date,
      "현재대운": context.current.current_da_yun?.gan_zhi || "unknown",
      "현재세운": context.current.year_pillar,
      "활성신호": activeSignals,
      "해석": activeSignals.length ? "관계 접점 또는 변화 신호가 활성화된 구간입니다." : "직접적 관계 활성 신호는 강하지 않아 생활권/소개 흐름을 우선합니다."
    },
    "이미지생성근거": {
      "수치정책": "cm/mm 값은 이미지 생성용 파라미터입니다.",
      "색상팔레트": profile.palette,
      "상징물": profile.symbols,
      "금지조건": APPEARANCE_RULES.negative_prompt
    }
  };
}

function buildCurrentContext(asOfDateText, bazi) {
  const asOf = parseDate(asOfDateText);
  const lunar = Solar.fromYmdHms(asOf.year, asOf.month, asOf.day, 12, 0, 0).getLunar();
  const currentLuck = findCurrentLuck(bazi, asOf.year);
  return {
    as_of_date: asOfDateText,
    year_pillar: lunar.getYearInGanZhi(),
    month_pillar: lunar.getMonthInGanZhi(),
    day_pillar: lunar.getDayInGanZhi(),
    current_da_yun: currentLuck
  };
}

function getInternationalAge(birthDateText, asOfDateText) {
  const birth = parseDate(birthDateText);
  const asOf = parseDate(asOfDateText);
  let age = asOf.year - birth.year;
  if (asOf.month < birth.month || (asOf.month === birth.month && asOf.day < birth.day)) {
    age -= 1;
  }
  return Math.max(0, age);
}

function reduceNumber(value) {
  let n = Math.abs(Number(value) || 0);
  while (n > 9 && ![11, 22, 33].includes(n)) {
    n = String(n).split("").reduce((sum, digit) => sum + Number(digit), 0);
  }
  return n;
}

function reduceToNine(value) {
  let n = Math.abs(Number(value) || 0);
  while (n > 9) {
    n = String(n).split("").reduce((sum, digit) => sum + Number(digit), 0);
  }
  return n || 9;
}

function buildNumerology(name, birthDateText) {
  const digits = birthDateText.replace(/\D/g, "");
  const lifePath = reduceNumber(digits.split("").reduce((sum, digit) => sum + Number(digit), 0));
  const chars = Array.from(String(name || "").replace(/\s+/g, ""));
  const nameValues = chars.map((char) => {
    const upper = char.toUpperCase();
    const code = upper.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      return ((code - 65) % 9) + 1;
    }
    return (char.codePointAt(0) % 9) + 1;
  });
  const expression = reduceNumber(nameValues.reduce((sum, value) => sum + value, 0));
  const vowels = new Set(["A", "E", "I", "O", "U"]);
  const soulValues = chars.map((char) => char.toUpperCase()).filter((char) => vowels.has(char)).map((char) => ((char.charCodeAt(0) - 65) % 9) + 1);
  const soul = soulValues.length ? reduceNumber(soulValues.reduce((sum, value) => sum + value, 0)) : null;
  return {
    calculation_status: "deterministic_name_date_support",
    system: "pythagorean_for_latin_codepoint_fallback_for_non_latin",
    life_path_number: lifePath,
    expression_number: expression,
    soul_urge_number: soul,
    personality_number: soul ? reduceNumber(Math.max(1, expression + lifePath - soul)) : null,
    name_values: nameValues,
    limitations: [
      "Korean/Hanja names need a dedicated nameology dictionary for traditional stroke analysis.",
      "Non-Latin name numerology uses a deterministic codepoint fallback and should be weighted lightly."
    ]
  };
}

function buildNineStarKi(date) {
  const yearDigits = String(date.year).split("").reduce((sum, digit) => sum + Number(digit), 0);
  const reduced = reduceToNine(yearDigits);
  let star = 11 - reduced;
  while (star > 9) star -= 9;
  while (star < 1) star += 9;
  const element = {
    1: "water",
    2: "earth",
    3: "wood",
    4: "wood",
    5: "earth",
    6: "metal",
    7: "metal",
    8: "earth",
    9: "fire"
  }[star];
  return {
    calculation_status: "deterministic_annual_star",
    annual_star_number: star,
    annual_star_element: element,
    annual_star_label: `${star}${elementKo(element)}성`,
    note: "Annual Nine Star Ki support value. Month/day star expansion can be added later."
  };
}

function buildMingGua(date, gender) {
  const lastTwo = date.year % 100;
  const reduced = reduceToNine(lastTwo);
  const isAfter2000 = date.year >= 2000;
  let kua;
  if (gender === "female") {
    kua = reduceToNine((isAfter2000 ? 6 : 5) + reduced);
    if (kua === 5) kua = 8;
  } else {
    kua = (isAfter2000 ? 9 : 10) - reduced;
    while (kua < 1) kua += 9;
    kua = reduceToNine(kua);
    if (kua === 5) kua = 2;
  }
  const group = [1, 3, 4, 9].includes(kua) ? "east" : "west";
  return {
    calculation_status: "deterministic_kua_number",
    kua_number: kua,
    group,
    note: "Ming Gua/Kua is used as weak direction and style support, not a relationship prediction."
  };
}

function buildNameology(name, hanjaName, bazi) {
  const hasHanja = Boolean(String(hanjaName || "").trim());
  return {
    calculation_status: hasHanja ? "hanja_provided_stroke_dictionary_required" : "hanja_missing_phonetic_only",
    original_name: name,
    hanja_name: hasHanja ? hanjaName : null,
    hanja_provided: hasHanja,
    enabled_modes: hasHanja ? ["hanja_candidate_storage", "phonetic_element_support"] : ["phonetic_element_support"],
    disabled_modes: hasHanja ? ["stroke_count_until_dictionary_added"] : ["hanja_stroke_analysis", "hanja_radical_elements", "five_grid_nameology"],
    saju_support_elements: [controlledElement(bazi.day_master.element), controllingElement(bazi.day_master.element)],
    confidence_band: hasHanja ? "medium_pending_stroke_dictionary" : "low",
    note: hasHanja
      ? "Hanja was provided, but exact stroke/radical analysis requires a stroke dictionary before scoring."
      : "Hanja was not provided; do not infer Hanja from Hangul."
  };
}

function buildHumanDesignProxy(date, time, western) {
  const sunGate = Math.floor(normalizeDegrees(western.planets.Sun.longitude) / (360 / 64)) + 1;
  const earthGate = ((sunGate + 31) % 64) + 1;
  return {
    calculation_status: "proxy_not_canonical_bodygraph",
    conscious_sun_gate_proxy: sunGate,
    conscious_earth_gate_proxy: earthGate,
    note: "This is only a 64-segment symbolic proxy. Add a canonical Human Design ephemeris before treating it as a true BodyGraph field."
  };
}

function buildAuxiliaryLayers({ name, hanjaName, date, time, gender, bazi, western }) {
  return {
    human_design: buildHumanDesignProxy(date, time, western),
    nine_star_ki: buildNineStarKi(date),
    ming_gua: buildMingGua(date, gender),
    nameology: buildNameology(name, hanjaName, bazi),
    numerology: buildNumerology(name, `${date.year}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`)
  };
}

function ageDescriptor(min, max) {
  if (min >= 20 && max <= 24) return "early 20s";
  if (min >= 22 && max <= 27) return "mid 20s";
  if (min >= 24 && max <= 29) return "mid-to-late 20s";
  if (min >= 27 && max <= 32) return "late 20s to early 30s";
  if (min >= 30 && max <= 34) return "early 30s";
  if (min >= 32 && max <= 37) return "early-to-mid 30s";
  if (min >= 35 && max <= 39) return "mid-to-late 30s";
  if (min >= 38 && max <= 44) return "early 40s";
  return `${min} to ${max} years old`;
}

function relativeAgeDescriptor(nativeAge, min, center, max) {
  if (max <= nativeAge - 2) return "younger";
  if (min >= nativeAge + 2) return "older";
  if (center > nativeAge && max >= nativeAge + 2) return "same-age to slightly older";
  if (center < nativeAge && min <= nativeAge - 2) return "same-age to slightly younger";
  return "same-age range";
}

function buildAgeEstimate(target, context, signals) {
  const nativeAge = getInternationalAge(context.birthDate, context.current.as_of_date);
  const reasons = [`native international age at 기준일: ${nativeAge}`];
  let offset = target === "spouse" ? 2 : 0;

  if (target === "spouse") {
    if (signals.palaceElement === "earth") {
      offset += 1;
      reasons.push("earth spouse palace: mature/stable counterpart tendency");
    }
    if (signals.palaceElement === "metal") {
      offset += 1;
      reasons.push("metal spouse palace: composed/settled impression");
    }
    if (signals.stability >= 72) {
      offset += 1;
      reasons.push("high relationship stability index: older or settled presentation");
    }
    if (["Capricorn", "Saturn", "Virgo"].includes(signals.descSign)) {
      offset += 1;
      reasons.push("descendant support: mature partner signal");
    }
    if (signals.warmth >= 70 || signals.social >= 78) {
      offset -= 1;
      reasons.push("warm/social signal: slightly younger or more accessible presentation");
    }
  } else {
    if (signals.peachActive) {
      offset -= 1;
      reasons.push("peach-blossom activation: fresher/socially immediate contact");
    }
    if (signals.dayunClash) {
      offset += 1;
      reasons.push("da yun spouse-palace clash: active adult relationship contact");
    }
    if (signals.yearClash) {
      offset += 1;
      reasons.push("year spouse-palace clash: near-term relationship movement");
    }
    if (signals.social >= 70 || signals.warmth >= 68) {
      offset -= 1;
      reasons.push("high social/warmth signal: younger-looking or more approachable presentation");
    }
    if (signals.stability >= 65) {
      offset += 1;
      reasons.push("recent connection stability is not low: same-age to older range");
    }
  }

  const center = clamp(nativeAge + offset, 20, 55);
  const spread = target === "spouse"
    ? (signals.stability >= 70 ? 2 : 3)
    : (signals.stability >= 62 ? 2 : 3);
  const min = Math.max(20, center - spread);
  const max = Math.max(min, center + spread);
  const relativeAge = relativeAgeDescriptor(nativeAge, min, center, max);

  return {
    native_age_at_as_of: nativeAge,
    estimated_age_min: min,
    estimated_age_center: center,
    estimated_age_max: max,
    relative_age: relativeAge,
    prompt_age: `around ${min} to ${max} years old`,
    visual_age_phrase: ageDescriptor(min, max),
    basis: reasons
  };
}

function inferNativeContext(name, birthPlace, location) {
  const text = `${name || ""} ${birthPlace || ""} ${location.label || ""}`.replace(/\s+/g, "");
  if (location.country_code === "JP" || /(\u65E5\u672C|\uC0BF\uD3EC\uB85C|sapporo|hokkaido|yamada)/i.test(text)) {
    return {
      country_code: "JP",
      country_name: "Japan",
      nationality_adjective: "Japanese",
      cultural_style: "contemporary Japanese",
      basis: ["birthplace/name context points to Japan"]
    };
  }
  if (location.country_code === "KR" || /(\uD55C\uAD6D|\uC11C\uC6B8|\uAC15\uB0A8|\uBD80\uC0B0|\uAD11\uC8FC|\uC804\uC8FC|korea|seoul|gangnam|busan|gwangju|jeonju)/i.test(text)) {
    return {
      country_code: "KR",
      country_name: "Korea",
      nationality_adjective: "Korean",
      cultural_style: "contemporary Korean",
      basis: ["birthplace/name context points to Korea"]
    };
  }
  return {
    country_code: "EA",
    country_name: "East Asian context",
    nationality_adjective: "East Asian",
    cultural_style: "contemporary East Asian",
    basis: ["birthplace context is not specific enough for a narrower nationality"]
  };
}

function buildNationalityEstimate(target, context, signals) {
  const native = context.nativeContext;
  let foreignSignal = 0;
  const basis = [
    `native context: ${native.country_name}`,
    "same-cultural partner baseline unless relationship/travel indicators strongly override"
  ];

  for (const sign of [signals.venusSign, signals.marsSign, signals.moonSign, signals.descSign]) {
    if (["Sagittarius", "Gemini", "Aquarius"].includes(sign)) foreignSignal += 1;
  }
  if (target === "recent-connection" && signals.dayunClash) foreignSignal += 1;
  if (target === "recent-connection" && signals.yearClash) foreignSignal += 1;
  if (foreignSignal >= 3) {
    basis.push("mobile/foreign-contact indicators are present, but not strong enough to replace the visual nationality without direct evidence");
  }

  return {
    native_country: native.country_name,
    inferred_partner_nationality: native.nationality_adjective,
    visual_ethnocultural_context: native.cultural_style,
    confidence_band: foreignSignal >= 3 ? "moderate" : "high",
    foreign_connection_signal: foreignSignal >= 4 ? "moderate-high" : foreignSignal >= 2 ? "moderate" : "low",
    basis
  };
}

function elementDominance(profile) {
  return Object.entries(profile).sort((a, b) => b[1] - a[1]).map(([element]) => element);
}

function getStarInfluence(ziwei) {
  const stars = ziwei.spouse_palace ? ziwei.spouse_palace.major_stars.concat(ziwei.spouse_palace.minor_stars) : [];
  return {
    has_wolf: stars.includes("wolf"),
    has_moon: stars.includes("moon"),
    has_emperor: stars.includes("emperor"),
    has_scholar: stars.includes("scholar"),
    has_spark: stars.includes("spark"),
    stars
  };
}

function buildAppearance(target, context) {
  const { bazi, elementProfile, ziwei, western, current } = context;
  const star = getStarInfluence(ziwei);
  const spouseElement = controlledElement(bazi.day_master.element);
  const officerElement = controllingElement(bazi.day_master.element);
  const spouseElementScore = elementProfile[spouseElement] || 0;
  const palaceElement = BRANCH_ELEMENT[bazi.spouse_palace_branch];
  const peach = getPeachBlossomBranch(bazi.day_branch);
  const currentYearBranch = current.year_pillar.slice(1);
  const currentMonthBranch = current.month_pillar.slice(1);
  const peachActive = currentYearBranch === peach || currentMonthBranch === peach;
  const dayunBranch = current.current_da_yun?.gan_zhi?.slice(1) || "";
  const dayunClash = isClash(dayunBranch, bazi.day_branch);
  const yearClash = isClash(currentYearBranch, bazi.day_branch);

  const venusSign = western.planets.Venus.sign;
  const moonSign = western.planets.Moon.sign;
  const marsSign = western.planets.Mars.sign;
  const descSign = western.descendant.sign;
  const vedicVenusSign = context.vedic?.relationship_signals?.venus_sign;
  const vedicSeventhSign = context.vedic?.relationship_signals?.seventh_sign;
  const nineStarElement = context.auxiliaryLayers?.nine_star_ki?.annual_star_element;
  const numerologyLifePath = context.auxiliaryLayers?.numerology?.life_path_number;

  let attractiveness = 52;
  let social = 50;
  let stability = 52;
  let warmth = 50;
  let sharpness = 50;
  let softness = 50;

  if (palaceElement === "metal") sharpness += 16;
  if (palaceElement === "water") softness += 10;
  if (palaceElement === "earth") stability += 12;
  if (spouseElement === "earth") stability += 8;
  if (spouseElementScore < 10) stability -= 5;
  if (spouseElementScore >= 12) stability += 4;

  if (star.has_wolf) {
    attractiveness += 14;
    social += 16;
    warmth += 5;
  }
  if (star.has_scholar) {
    sharpness += 4;
    attractiveness += 3;
  }
  if (star.has_spark) {
    warmth += 8;
    social += 5;
  }

  if (venusSign === "Scorpio") {
    attractiveness += 7;
    sharpness += 5;
    softness -= 2;
  }
  if (marsSign === "Virgo") {
    sharpness += 8;
  }
  if (moonSign === "Aquarius") {
    sharpness += 5;
    warmth -= 3;
  }
  if (["Taurus", "Libra"].includes(descSign)) attractiveness += 5;
  if (["Capricorn", "Virgo"].includes(descSign)) stability += 5;
  if (["Taurus", "Libra"].includes(vedicVenusSign)) {
    attractiveness += 4;
    softness += 3;
  }
  if (["Capricorn", "Virgo", "Taurus"].includes(vedicSeventhSign)) stability += 3;
  if (nineStarElement === "metal") sharpness += 3;
  if (nineStarElement === "fire") warmth += 3;
  if (nineStarElement === "water") softness += 3;
  if ([2, 4, 6].includes(numerologyLifePath)) stability += 2;

  if (target === "recent-connection") {
    if (peachActive) {
      attractiveness += 13;
      social += 13;
      warmth += 8;
    }
    if (dayunClash) {
      social += 6;
      stability -= 8;
      sharpness += 4;
    }
    if (yearClash) {
      warmth += 4;
      stability -= 4;
    }
    if (current.year_pillar.includes("午")) warmth += 8;
    if (current.current_da_yun?.gan_zhi?.includes("卯")) softness += 5;
  } else {
    if (spouseElementScore < 10) attractiveness -= 3;
    if (dayunClash) sharpness += 3;
    stability += 5;
  }

  attractiveness = clamp(attractiveness);
  social = clamp(social);
  stability = clamp(stability);
  warmth = clamp(warmth);
  sharpness = clamp(sharpness);
  softness = clamp(softness);

  const ageEstimate = buildAgeEstimate(target, context, {
    palaceElement,
    descSign,
    peachActive,
    dayunClash,
    yearClash,
    social,
    stability,
    warmth
  });
  const nationalityEstimate = buildNationalityEstimate(target, context, {
    venusSign,
    marsSign,
    moonSign,
    descSign,
    dayunClash,
    yearClash
  });

  const targetKo = target === "spouse" ? "배우자" : "최근 들어오는 인연";
  const visualElementProfile = target === "recent-connection"
    ? rebalanceElements({ wood: 28, fire: 34, earth: 13, metal: 10, water: 15 })
    : rebalanceElements({ wood: 12, fire: 14, earth: Math.max(14, spouseElementScore), metal: 32, water: 28 });
  const rankedVisualElements = rankElements(visualElementProfile);
  const dominant = rankedVisualElements[0] || (target === "recent-connection" ? "fire" : palaceElement);
  const secondary = rankedVisualElements[1] || (target === "recent-connection" ? "wood" : "water");

  const faceShape = dominant === "metal"
    ? "cool clean oval with a narrower cheek plane and a defined central line"
    : dominant === "fire"
      ? "warmer long oval with a compact chin and a more open social impression"
      : sharpness >= 66
        ? "clean oval with a defined jawline"
        : softness >= 62
          ? "soft oval with gentle cheek volume"
          : "balanced oval";
  const eyes = dominant === "fire"
    ? "slightly wider-set approachable almond eyes with warmer eye contact"
    : star.has_wolf || venusSign === "Scorpio"
      ? "deep, magnetic eyes with a slightly sharp outer line"
      : sharpness >= 65 || dominant === "metal"
        ? "calm almond eyes with a controlled refined outer line"
        : "calm, even eyes";
  const nose = dominant === "metal"
    ? "cleaner defined nose bridge with natural width"
    : dominant === "fire"
      ? "balanced natural nose with a softer bridge"
      : sharpness >= 64
        ? "straight, neat nose bridge"
        : "balanced, natural nose";
  const mouth = dominant === "fire" || warmth >= 62
    ? "slightly warmer half-smile with a relaxed mouth line"
    : "restrained, composed mouth line";
  const atmosphere = target === "recent-connection"
    ? "visible, warm, socially noticeable, but not fully settled"
    : "cool-refined first impression with quiet warmth underneath";

  const profile = {
    target,
    target_label: targetKo,
    counterpart_gender_presentation: context.gender === "male" ? "feminine" : context.gender === "female" ? "masculine" : "androgynous",
    basis: {
      spouse_star_element: spouseElement,
      officer_element: officerElement,
      spouse_palace_branch: bazi.spouse_palace_branch,
      spouse_palace_element: palaceElement,
      ziwei_spouse_major_stars: ziwei.spouse_palace?.major_stars || [],
      ziwei_spouse_minor_stars: ziwei.spouse_palace?.minor_stars || [],
      western_relationship_signals: {
        venus: venusSign,
        mars: marsSign,
        moon: moonSign,
        descendant: descSign
      },
      vedic_relationship_signals: context.vedic?.relationship_signals,
      auxiliary_layer_signals: {
        nine_star_ki: context.auxiliaryLayers?.nine_star_ki,
        ming_gua: context.auxiliaryLayers?.ming_gua,
        nameology: context.auxiliaryLayers?.nameology,
        numerology: context.auxiliaryLayers?.numerology
      },
      current_relationship_activation: target === "recent-connection" ? {
        as_of_date: current.as_of_date,
        da_yun: current.current_da_yun?.gan_zhi,
        year_pillar: current.year_pillar,
        month_pillar: current.month_pillar,
        peach_blossom_branch: peach,
        peach_blossom_active: peachActive,
        dayun_spouse_palace_clash: dayunClash,
        year_spouse_palace_clash: yearClash
      } : undefined
    },
    statistical_indices: {
      attractiveness_score: round(attractiveness, 1),
      attractiveness_band: band(attractiveness),
      social_magnetism: round(social, 1),
      relationship_stability: round(stability, 1),
      warmth: round(warmth, 1),
      sharpness: round(sharpness, 1),
      softness: round(softness, 1)
    },
    appearance_estimate: {
      face_shape: faceShape,
      eyes,
      nose,
      mouth,
      overall_attractiveness_band: band(attractiveness),
      visual_age_feel: target === "spouse" ? "mature and composed" : "fresh but self-possessed"
    },
    age_estimate: ageEstimate,
    nationality_estimate: nationalityEstimate,
    render_policy: {
      mode: "photorealistic_unfiltered",
      realism_is_not_a_score: true,
      beautification_policy: "preserve the inferred attractiveness band; do not upgrade the face into idol/model beauty",
      texture_policy: "real skin texture, natural asymmetry, ordinary human proportions",
      negative_constraints: ["no AI beauty filter", "no airbrushing", "no CGI", "no cartoon", "no fantasy"]
    },
    atmosphere: {
      first_impression: atmosphere,
      energy: `${ELEMENT_KO[dominant]}-${ELEMENT_KO[secondary]} dominant`,
      style: target === "recent-connection" ? "warm, visible, lightly refined" : "minimal, cool-toned, refined"
    },
    personality_estimate: {
      relationship_style: target === "recent-connection" ? "quickly noticeable, active, possibly transitional" : "careful but loyal once trust is built",
      emotional_tone: warmth >= 65 ? "expressive warmth over a refined core" : "reserved, observant, emotionally contained",
      strengths: target === "recent-connection" ? ["visibility", "chemistry", "social timing"] : ["discernment", "stability", "composed loyalty"],
      risks: target === "recent-connection" ? ["fast attraction", "unclear continuity"] : ["distance", "overthinking", "slow emotional opening"]
    },
    element_profile: visualElementProfile,
    dominant_element: dominant,
    secondary_element: secondary,
    palette: target === "recent-connection"
      ? ["warm coral", "jade green", "soft gold", "deep navy accent"]
      : ["moonlit silver", "deep navy", "cool ivory", "muted clay warmth"],
    symbols: target === "recent-connection"
      ? ["peach-blossom fire", "spring wood motion", "noticeable gaze", "moving social light"]
      : ["silver spouse palace", "quiet water depth", "hidden earth warmth", "composed gaze"],
    composition: target === "recent-connection"
      ? "A natural portrait with warmer light, clearer social presence, and slight motion in the background."
      : "A natural portrait with cool refined framing, composed eye contact, and restrained warmth.",
    render_traits: {
      seed: `${context.name}|${target}|${bazi.pillars.map(p => p.ganzhi).join("")}`,
      face_width: target === "recent-connection" ? 0.93 : 0.9,
      face_height: sharpness >= 66 ? 1.08 : 1.02,
      jaw_width: sharpness >= 66 ? 0.86 : 0.92,
      eye_size: star.has_wolf ? 1.08 : 1.0,
      eye_slant: clamp((sharpness - 50) / 50, -0.2, 0.7),
      eye_spacing: 1.0,
      brow_angle: clamp((sharpness - 45) / 60, 0, 0.65),
      nose_length: marsSign === "Virgo" ? 1.08 : 1.0,
      nose_width: palaceElement === "metal" ? 0.88 : 1.0,
      mouth_width: warmth >= 65 ? 1.08 : 0.96,
      mouth_fullness: warmth >= 65 ? 1.08 : 0.92,
      symmetry: clamp(attractiveness / 100, 0.42, 0.9),
      softness: softness / 100,
      warmth: warmth / 100,
      sharpness: sharpness / 100,
      hair_volume: target === "recent-connection" ? 1.05 : 0.92
    }
  };
  profile.image_parameters = buildDetailedAppearance(profile, context);
  profile.report_fields = buildReportFields(profile, context);
  profile.photo_prompt = buildPhotoPrompt(profile);
  profile.photo_prompt_candidates = buildPhotoPromptCandidates(profile);
  return profile;
}

function rebalanceElements(values) {
  const total = Object.values(values).reduce((sum, value) => sum + value, 0);
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, round(value / total * 100, 2)]));
}

function rankElements(values) {
  return Object.entries(values)
    .sort((a, b) => b[1] - a[1])
    .map(([element]) => element);
}

function buildPhotoPrompt(profile) {
  const isRecent = profile.target === "recent-connection";
  const genderPresentation = profile.counterpart_gender_presentation;
  const nationality = profile.nationality_estimate?.inferred_partner_nationality || "East Asian";
  const culturalStyle = profile.nationality_estimate?.visual_ethnocultural_context || "contemporary East Asian";
  const subject = genderPresentation === "masculine"
    ? `${nationality} man`
    : genderPresentation === "feminine"
      ? `${nationality} woman`
      : `${nationality} person`;
  const age = profile.age_estimate?.prompt_age || (isRecent ? "late 20s" : "late 20s to early 30s");
  const hairStyle = genderPresentation === "masculine"
    ? `natural dark short hair, understated ${culturalStyle} menswear`
    : "natural dark hair";
  const styling = isRecent
    ? `warm coral and soft gold lighting with subtle jade green accents, ${culturalStyle} casual styling, ${hairStyle} with a little more volume`
    : `minimal cool-toned styling, ${hairStyle}, understated ${culturalStyle} clothing in cool ivory, deep navy, and muted gray`;
  const expression = isRecent ? "slight approachable smile" : "calm composed expression";
  const detailedPrompt = profile.image_parameters?.["프롬프트조립"]?.["최종프롬프트용요약"];
  const identityShape = profile.image_parameters?.["프롬프트조립"]?.["식별형상요약"];
  const negative = profile.image_parameters?.["프롬프트조립"]?.["금지조건"]?.join(", ");
  return [
    `Photorealistic portrait of a fictional adult ${subject}, ${age}`,
    identityShape ? `STRICT IDENTITY SHAPE LOCK: ${identityShape}` : null,
    identityShape ? `The face must visibly follow this shape lock; do not average the person into a generic ${nationality} ${genderPresentation === "masculine" ? "male" : genderPresentation === "feminine" ? "female" : "person"} face; preserve the specific face width, jaw taper, eye spacing, nose width, mouth line, and body silhouette described here.` : null,
    `visual age phrase: ${profile.age_estimate?.visual_age_phrase || age}`,
    `relative age to native: ${profile.age_estimate?.relative_age || "unknown"}`,
    `inferred partner nationality: ${nationality}`,
    `visual cultural context: ${culturalStyle}`,
    `derived from a symbolic ${profile.target_label} relationship profile`,
    "natural human realism before beautification",
    `attractiveness band: ${profile.statistical_indices.attractiveness_band}`,
    "believable ordinary person, not idol-like, not airbrushed",
    "subtle natural asymmetry and real skin texture",
    profile.appearance_estimate.face_shape,
    profile.appearance_estimate.eyes,
    profile.appearance_estimate.nose,
    profile.appearance_estimate.mouth,
    detailedPrompt,
    profile.atmosphere.first_impression,
    styling,
    expression,
    "50mm realistic portrait photography, shallow depth of field, realistic proportions",
    `negative constraints: ${negative || "no text, no watermark, no fantasy, no illustration, no CGI, no cartoon, no national costume stereotype unless everyday clothing naturally fits the scene"}`
  ].filter(Boolean).join(", ");
}

function buildPhotoPromptCandidates(profile) {
  const identityShape = profile.image_parameters?.["프롬프트조립"]?.["식별형상요약"];
  const common = [
    profile.photo_prompt,
    "candidate generation policy: keep the same symbolic profile and attractiveness band, but make the measurable shape lock visible enough to distinguish this person from other generated portraits"
  ];
  const variants = [
    {
      id: "01-front-measurement",
      title: "정면 계측형",
      instruction: "front-facing bust portrait, camera at eye level, both sides of the jaw and cheekbone plane visible, ears only subtly visible, neutral mouth line, minimal background distractions"
    },
    {
      id: "02-three-quarter-face",
      title: "3/4 얼굴형 강조형",
      instruction: "three-quarter portrait at eye level, cheekbone-to-jaw taper and nose projection clearly visible, natural head turn, realistic asymmetry, shallow depth of field"
    },
    {
      id: "03-upper-body-silhouette",
      title: "상반신 체형 강조형",
      instruction: "upper-body portrait from mid-torso upward, shoulder width and head-to-body proportion visible, natural posture, understated clothing that reveals silhouette without tight styling"
    },
    {
      id: "04-social-context",
      title: "생활 맥락형",
      instruction: profile.target === "recent-connection"
        ? "natural social setting with warm light, approachable but not polished expression, background motion kept soft, face shape still clearly visible"
        : "quiet indoor setting with cool refined light, composed expression, restrained styling, face shape still clearly visible"
    }
  ];
  return variants.map((variant) => ({
    id: variant.id,
    title: variant.title,
    shape_lock: identityShape,
    prompt: [...common, `candidate emphasis: ${variant.instruction}`].filter(Boolean).join(", ")
  }));
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

function writeText(filePath, text) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, text, "utf8");
}

function removePathIfExists(filePath) {
  fs.rmSync(filePath, { recursive: true, force: true });
}

function removeLegacyPartnerArtifacts({ jsonDir, promptsDir, reportsDir }) {
  [
    path.join(jsonDir, "render-list.json"),
    path.join(jsonDir, "spouse-profile.json"),
    path.join(jsonDir, "recent-connection-profile.json"),
    path.join(promptsDir, "spouse-image-prompt.md"),
    path.join(promptsDir, "recent-connection-image-prompt.md"),
    path.join(reportsDir, "report.md")
  ].forEach(removePathIfExists);

  [
    path.join(promptsDir, "spouse-photo-candidates"),
    path.join(promptsDir, "recent-connection-photo-candidates")
  ].forEach(removePathIfExists);
}

function buildVisualIdentityContract(outputDir, promptsDir, imagesDir, spouse, recent) {
  const targetContract = (profile) => {
    const promptBase = profile.target === "spouse" ? "spouse" : "recent-connection";
    return {
      target: profile.target,
      target_label: profile.target_label,
      counterpart_gender_presentation: profile.counterpart_gender_presentation,
      age_estimate: profile.age_estimate,
      nationality_estimate: profile.nationality_estimate,
      statistical_indices: profile.statistical_indices,
      visual_identity: {
        face: profile.appearance_estimate.face_shape,
        eyes: profile.appearance_estimate.eyes,
        nose: profile.appearance_estimate.nose,
        mouth: profile.appearance_estimate.mouth,
        shape_lock: profile.image_parameters?.["프롬프트조립"]?.["식별형상요약"],
        appearance_parameters: profile.image_parameters
      },
      prompt_files: {
        primary_photo_prompt: path.join(promptsDir, `${promptBase}-photo-prompt.md`),
        candidate_prompts_dir: path.join(promptsDir, `${promptBase}-photo-candidates`)
      },
      final_image_png: path.join(imagesDir, promptBase, "image.png")
    };
  };

  return {
    schema_version: "2026-06-30",
    contract_name: "shape_locked_photorealistic_partner_profile_v2",
    output_dir: outputDir,
    authoritative_prompt_policy: "Use only photo-prompt.md and photo-candidates/*.md for partner/person image generation.",
    deprecated_outputs_not_created: [
      "prompts/spouse-image-prompt.md",
      "prompts/recent-connection-image-prompt.md",
      "json/render-list.json",
      "reports/report.md"
    ],
    targets: {
      spouse: targetContract(spouse),
      recent_connection: targetContract(recent)
    }
  };
}

function main() {
  const args = parseArgs(process.argv);
  const input = args["input-json"]
    ? JSON.parse(fs.readFileSync(args["input-json"], "utf8").replace(/^\uFEFF/, ""))
    : {};
  const name = args.name || input.name || required(args, "name");
  const gender = (args.gender || input.gender || "male").toLowerCase();
  const hanjaName = args["hanja-name"] || input.hanja_name || input.hanja || "";
  const birthDate = args["birth-date"] || input.birth_date || required(args, "birth-date");
  const birthTimeOriginal = args["birth-time"] || input.birth_time || required(args, "birth-time");
  const birthTimeInfo = normalizeBirthTime(birthTimeOriginal);
  const birthTime = birthTimeInfo.effective;
  const calendar = args.calendar || input.calendar || "solar";
  const birthPlace = args["birth-place"] || input.birth_place || "부산광역시";
  const outputDir = args["output-dir"] || input.output_dir || required(args, "output-dir");
  const asOfDate = args["as-of-date"] || input.as_of_date || "2026-06-28";

  const date = parseDate(birthDate);
  const time = parseTime(birthTime);
  const location = resolveLocation(birthPlace);
  const nativeContext = inferNativeContext(name, birthPlace, location);
  const trueSolar = getTrueSolarClock(date, time, location);
  const bazi = buildBazi(date, time, gender);
  const trueSolarBazi = buildBazi(date, { hour: trueSolar.hour, minute: trueSolar.minute }, gender);
  const elementProfile = calculateElementProfile(bazi.pillars);
  const ziwei = buildZiwei(date, time, gender);
  const western = getPlanetLongitudes(date, time, location);
  const vedic = buildVedicApproximation(date, western);
  const auxiliaryLayers = buildAuxiliaryLayers({ name, hanjaName, date, time, gender, bazi, western });
  const current = buildCurrentContext(asOfDate, bazi);

  const context = {
    name,
    gender,
    hanjaName,
    birthDate,
    birthTime: birthTimeInfo.original,
    effectiveBirthTime: birthTime,
    birthTimeUnknown: birthTimeInfo.unknown,
    birthTimeNote: birthTimeInfo.note,
    calendar,
    birthPlace,
    location,
    nativeContext,
    trueSolar,
    true_solar_pillars: trueSolarBazi.pillars,
    bazi,
    elementProfile,
    ziwei,
    western,
    vedic,
    auxiliaryLayers,
    current
  };

  const spouse = buildAppearance("spouse", context);
  const recent = buildAppearance("recent-connection", context);

  const natalChart = {
    generated_at: new Date().toISOString(),
    input: {
      name,
      gender,
      hanja_name: hanjaName || null,
      hanja_provided: Boolean(hanjaName),
      birth_date: birthDate,
      birth_time: birthTimeInfo.original,
      effective_birth_time: birthTime,
      birth_time_unknown: birthTimeInfo.unknown,
      birth_time_note: birthTimeInfo.note,
      calendar,
      birth_place: birthPlace,
      native_context: nativeContext,
      as_of_date: asOfDate
    },
    calculation_basis: {
      saju_library: "lunar-javascript",
      ziwei_library: "iztro",
      western_astronomy_library: "astronomy-engine",
      timezone: location.timezone,
      note: "Civil local time is used as the primary birth time; local true solar time is recorded for sensitivity. Unknown birth time uses 12:00 as a placeholder."
    },
    bazi,
    true_solar_sensitivity: {
      true_solar_time: trueSolar,
      pillars_at_true_solar_time: trueSolarBazi.pillars.map(p => ({ key: p.key, gan_zhi: p.ganzhi }))
    },
    element_profile: elementProfile,
    ziwei,
    western,
    vedic,
    auxiliary_layers: auxiliaryLayers,
    current
  };

  const partnerProfile = {
    name,
    generated_at: new Date().toISOString(),
    profile_basis: "accurate_calendar_plus_symbolic_statistical_indices",
    caution: "The calculations are used as symbolic/statistical image-generation indicators, not as a guaranteed prediction or factual description of a real person.",
    natal_chart: natalChart,
    targets: {
      spouse,
      recent_connection: recent
    }
  };

  const jsonDir = path.join(outputDir, "json");
  const promptsDir = path.join(outputDir, "prompts");
  const imagesDir = path.join(outputDir, "images");
  const reportsDir = path.join(outputDir, "reports");

  fs.mkdirSync(outputDir, { recursive: true });
  fs.mkdirSync(jsonDir, { recursive: true });
  fs.mkdirSync(promptsDir, { recursive: true });
  fs.mkdirSync(path.join(imagesDir, "spouse"), { recursive: true });
  fs.mkdirSync(path.join(imagesDir, "recent-connection"), { recursive: true });
  fs.mkdirSync(reportsDir, { recursive: true });
  removeLegacyPartnerArtifacts({ jsonDir, promptsDir, reportsDir });

  writeJson(path.join(jsonDir, "input.json"), natalChart.input);
  writeJson(path.join(jsonDir, "natal-chart.json"), natalChart);
  writeJson(path.join(jsonDir, "partner-profile.json"), partnerProfile);
  writeJson(path.join(jsonDir, "report-section-schema.json"), REPORT_SECTION_SCHEMA);
  writeJson(path.join(jsonDir, "visual-identity-contract.json"), buildVisualIdentityContract(outputDir, promptsDir, imagesDir, spouse, recent));

  for (const profile of [spouse, recent]) {
    const promptBase = profile.target === "spouse" ? "spouse" : "recent-connection";
    writeJson(path.join(jsonDir, `${promptBase}-profile-expanded.json`), {
      ...profile,
      name,
      birth_date: birthDate,
      birth_time: birthTimeInfo.original,
      effective_birth_time: birthTime,
      birth_time_unknown: birthTimeInfo.unknown,
      calendar,
      natal_pillars: bazi.pillars.map(p => p.ganzhi),
      visual_identity_contract_json: path.join(jsonDir, "visual-identity-contract.json")
    });
    writeText(path.join(promptsDir, `${promptBase}-photo-prompt.md`), `${profile.photo_prompt}\n`);
    const candidateDir = path.join(promptsDir, `${promptBase}-photo-candidates`);
    fs.mkdirSync(candidateDir, { recursive: true });
    for (const candidate of profile.photo_prompt_candidates || []) {
      writeText(
        path.join(candidateDir, `${candidate.id}.md`),
        `# ${profile.target_label} ${candidate.title}\n\n${candidate.prompt}\n`
      );
    }
  }

  writeJson(path.join(jsonDir, "manifest.json"), {
    output_dir: outputDir,
    json_dir: jsonDir,
    prompts_dir: promptsDir,
    images_dir: imagesDir,
    reports_dir: reportsDir,
    input_json: path.join(jsonDir, "input.json"),
    natal_chart_json: path.join(jsonDir, "natal-chart.json"),
    partner_profile_json: path.join(jsonDir, "partner-profile.json"),
    visual_identity_contract_json: path.join(jsonDir, "visual-identity-contract.json"),
    spouse_profile_json: path.join(jsonDir, "spouse-profile-expanded.json"),
    recent_connection_profile_json: path.join(jsonDir, "recent-connection-profile-expanded.json"),
    spouse_photo_prompt: path.join(promptsDir, "spouse-photo-prompt.md"),
    recent_connection_photo_prompt: path.join(promptsDir, "recent-connection-photo-prompt.md"),
    spouse_photo_candidate_prompts_dir: path.join(promptsDir, "spouse-photo-candidates"),
    recent_connection_photo_candidate_prompts_dir: path.join(promptsDir, "recent-connection-photo-candidates"),
    spouse_image_png: path.join(imagesDir, "spouse", "image.png"),
    recent_connection_image_png: path.join(imagesDir, "recent-connection", "image.png"),
    reading_markdown: path.join(reportsDir, "partner-reading.md"),
    reading_html: path.join(reportsDir, "partner-reading.html"),
    reading_pdf: path.join(reportsDir, "partner-reading.pdf"),
    summary_markdown: path.join(outputDir, "summary.md")
  });

  console.log(`Partner profiles written: ${outputDir}`);
}

main();
