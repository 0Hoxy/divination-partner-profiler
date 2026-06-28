#!/usr/bin/env node

import { createRequire } from "module";

const require = createRequire(import.meta.url);
const fs = require("fs");
const path = require("path");
const { Solar } = require("lunar-javascript");
const { astro } = require("iztro");
const Astronomy = require("astronomy-engine");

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

const LOCATIONS = {
  "부산": { label: "부산광역시", latitude: 35.1796, longitude: 129.0756, timezone: "Asia/Seoul" },
  "부산광역시": { label: "부산광역시", latitude: 35.1796, longitude: 129.0756, timezone: "Asia/Seoul" },
  "서울": { label: "서울특별시", latitude: 37.5665, longitude: 126.9780, timezone: "Asia/Seoul" },
  "서울특별시": { label: "서울특별시", latitude: 37.5665, longitude: 126.9780, timezone: "Asia/Seoul" }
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
  const dominant = target === "recent-connection" ? "fire" : palaceElement;
  const secondary = target === "recent-connection" ? "wood" : (spouseElementScore >= 10 ? spouseElement : "water");

  const faceShape = sharpness >= 66
    ? "clean oval with a defined jawline"
    : softness >= 62
      ? "soft oval with gentle cheek volume"
      : "balanced oval";
  const eyes = star.has_wolf || venusSign === "Scorpio"
    ? "deep, magnetic eyes with a slightly sharp outer line"
    : sharpness >= 65
      ? "clear, focused eyes with a refined line"
      : "calm, even eyes";
  const mouth = warmth >= 65 ? "warmer and more expressive lips" : "restrained, composed mouth line";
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
      nose: sharpness >= 64 ? "straight, neat nose bridge" : "balanced, natural nose",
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
    element_profile: target === "recent-connection"
      ? rebalanceElements({ wood: 28, fire: 34, earth: 13, metal: 10, water: 15 })
      : rebalanceElements({ wood: 12, fire: 14, earth: Math.max(14, spouseElementScore), metal: 32, water: 28 }),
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
    },
    prompt: buildImagePrompt(targetKo, band(attractiveness), ageEstimate, nationalityEstimate, faceShape, eyes, mouth, atmosphere)
  };
  profile.photo_prompt = buildPhotoPrompt(profile);
  return profile;
}

function rebalanceElements(values) {
  const total = Object.values(values).reduce((sum, value) => sum + value, 0);
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, round(value / total * 100, 2)]));
}

function buildImagePrompt(targetLabel, attrBand, ageEstimate, nationalityEstimate, faceShape, eyes, mouth, atmosphere) {
  return [
    `${targetLabel} portrait, natural human realism before beautification`,
    `inferred partner nationality: ${nationalityEstimate.inferred_partner_nationality}`,
    `visual cultural context: ${nationalityEstimate.visual_ethnocultural_context}`,
    `estimated age: ${ageEstimate.prompt_age}`,
    `relative age: ${ageEstimate.relative_age}`,
    `attractiveness band: ${attrBand}`,
    `${faceShape}`,
    `${eyes}`,
    `${mouth}`,
    atmosphere,
    "subtle East Asian contemporary styling",
    "ordinary believable person, not idolized, no text, no watermark"
  ].join(", ");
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
  return [
    `Photorealistic portrait of a fictional adult ${subject}, ${age}`,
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
    profile.atmosphere.first_impression,
    styling,
    expression,
    "50mm realistic portrait photography, shallow depth of field, realistic proportions",
    "no text, no watermark, no fantasy, no illustration, no CGI, no cartoon, no national costume stereotype unless everyday clothing naturally fits the scene"
  ].join(", ");
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

function writeText(filePath, text) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, text, "utf8");
}

function renderMarkdown(profile) {
  return `# ${profile.target_label} Image Prompt

${profile.prompt}

## Photorealistic Prompt

${profile.photo_prompt}

## Appearance

- Inferred partner nationality: ${profile.nationality_estimate.inferred_partner_nationality} (${profile.nationality_estimate.confidence_band})
- Estimated age: ${profile.age_estimate.estimated_age_min}-${profile.age_estimate.estimated_age_max} (${profile.age_estimate.relative_age})
- Face: ${profile.appearance_estimate.face_shape}
- Eyes: ${profile.appearance_estimate.eyes}
- Nose: ${profile.appearance_estimate.nose}
- Mouth: ${profile.appearance_estimate.mouth}
- Attractiveness band: ${profile.statistical_indices.attractiveness_band} (${profile.statistical_indices.attractiveness_score})

## Age Basis

${profile.age_estimate.basis.map(item => `- ${item}`).join("\n")}

## Nationality Basis

${profile.nationality_estimate.basis.map(item => `- ${item}`).join("\n")}
- Foreign/intercultural signal: ${profile.nationality_estimate.foreign_connection_signal}

## Atmosphere

- ${profile.atmosphere.first_impression}
- Energy: ${profile.atmosphere.energy}
- Style: ${profile.atmosphere.style}

## Basis

This is a symbolic and statistical visual profile derived from saju, zi wei dou shu, and western astrology indicators. It is not a factual prediction or identification of a real person.
`;
}

function renderReport(context, spouse, recent) {
  const pillars = context.bazi.pillars.map(p => `${p.ganzhi}(${p.key})`).join(" ");
  const elementLines = Object.entries(context.elementProfile).map(([k, v]) => `- ${ELEMENT_KO[k]} / ${k}: ${v}`).join("\n");
  return `# Partner Image Report

## Input

- Name: ${context.name}
- Gender assumption: ${context.gender}
- Birth: ${context.birthDate} ${context.birthTime} ${context.calendar}
- Birth place: ${context.location.label} (${context.location.latitude}, ${context.location.longitude})
- Native cultural context: ${context.nativeContext.country_name} / ${context.nativeContext.nationality_adjective}
- Birth time precision: ${context.birthTimeUnknown ? `unknown; effective placeholder ${context.effectiveBirthTime}` : "provided"}
- As of: ${context.current.as_of_date}

## Saju / Manse

- Four pillars: ${pillars}
- Day master: ${context.bazi.day_master.stem} / ${ELEMENT_KO[context.bazi.day_master.element]}
- Spouse palace: ${context.bazi.spouse_palace_branch} / ${ELEMENT_KO[BRANCH_ELEMENT[context.bazi.spouse_palace_branch]]}
- True solar time estimate: ${context.trueSolar.clock}, offset ${context.trueSolar.offset_minutes} minutes

## Element Profile

${elementLines}

## Luck Context

- Current da yun: ${context.current.current_da_yun?.gan_zhi || "unknown"} (${context.current.current_da_yun?.start_year || "?"}-${context.current.current_da_yun?.end_year || "?"})
- Current year pillar: ${context.current.year_pillar}
- Current month pillar: ${context.current.month_pillar}

## Zi Wei Dou Shu

- Spouse palace branch: ${context.ziwei.spouse_palace?.earthly_branch || "unknown"}
- Major stars: ${(context.ziwei.spouse_palace?.major_stars || []).join(", ")}
- Minor stars: ${(context.ziwei.spouse_palace?.minor_stars || []).join(", ")}

## Western Astrology

- Sun: ${context.western.planets.Sun.sign} ${context.western.planets.Sun.longitude}
- Moon: ${context.western.planets.Moon.sign} ${context.western.planets.Moon.longitude}
- Venus: ${context.western.planets.Venus.sign} ${context.western.planets.Venus.longitude}
- Mars: ${context.western.planets.Mars.sign} ${context.western.planets.Mars.longitude}
- Descendant: ${context.western.descendant.sign} ${context.western.descendant.longitude}

## Generated Profiles

- Spouse attractiveness band: ${spouse.statistical_indices.attractiveness_band} (${spouse.statistical_indices.attractiveness_score})
- Spouse estimated age: ${spouse.age_estimate.estimated_age_min}-${spouse.age_estimate.estimated_age_max} (${spouse.age_estimate.relative_age})
- Spouse inferred nationality: ${spouse.nationality_estimate.inferred_partner_nationality} (${spouse.nationality_estimate.confidence_band})
- Recent connection attractiveness band: ${recent.statistical_indices.attractiveness_band} (${recent.statistical_indices.attractiveness_score})
- Recent connection estimated age: ${recent.age_estimate.estimated_age_min}-${recent.age_estimate.estimated_age_max} (${recent.age_estimate.relative_age})
- Recent connection inferred nationality: ${recent.nationality_estimate.inferred_partner_nationality} (${recent.nationality_estimate.confidence_band})

These outputs are symbolic inference artifacts for image generation, not claims about a guaranteed real person.
`;
}

function main() {
  const args = parseArgs(process.argv);
  const input = args["input-json"]
    ? JSON.parse(fs.readFileSync(args["input-json"], "utf8").replace(/^\uFEFF/, ""))
    : {};
  const name = args.name || input.name || required(args, "name");
  const gender = (args.gender || input.gender || "male").toLowerCase();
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
  const current = buildCurrentContext(asOfDate, bazi);

  const context = {
    name,
    gender,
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
    current
  };

  const spouse = buildAppearance("spouse", context);
  const recent = buildAppearance("recent-connection", context);

  const natalChart = {
    generated_at: new Date().toISOString(),
    input: {
      name,
      gender,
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

  fs.mkdirSync(outputDir, { recursive: true });
  writeJson(path.join(outputDir, "input.json"), natalChart.input);
  writeJson(path.join(outputDir, "natal-chart.json"), natalChart);
  writeJson(path.join(outputDir, "partner-profile.json"), partnerProfile);
  writeText(path.join(outputDir, "report.md"), renderReport(context, spouse, recent));

  for (const profile of [spouse, recent]) {
    const targetDir = path.join(outputDir, profile.target);
    writeJson(path.join(targetDir, "profile.json"), {
      ...profile,
      name,
      birth_date: birthDate,
      birth_time: birthTimeInfo.original,
      effective_birth_time: birthTime,
      birth_time_unknown: birthTimeInfo.unknown,
      calendar,
      natal_pillars: bazi.pillars.map(p => p.ganzhi),
      source_report: path.join(outputDir, "report.md")
    });
    writeText(path.join(targetDir, "image-prompt.md"), renderMarkdown(profile));
    writeText(path.join(targetDir, "photo-prompt.md"), `${profile.photo_prompt}\n`);
  }

  writeJson(path.join(outputDir, "render-list.json"), [
    {
      target: "spouse",
      profile_json: path.join(outputDir, "spouse", "profile.json"),
      output_dir: path.join(outputDir, "spouse"),
      file_name: "image.png"
    },
    {
      target: "recent-connection",
      profile_json: path.join(outputDir, "recent-connection", "profile.json"),
      output_dir: path.join(outputDir, "recent-connection"),
      file_name: "image.png"
    }
  ]);

  console.log(`Partner profiles written: ${outputDir}`);
}

main();
