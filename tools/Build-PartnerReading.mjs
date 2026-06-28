#!/usr/bin/env node

import { createRequire } from "module";

const require = createRequire(import.meta.url);
const fs = require("fs");
const path = require("path");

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

function writeUtf8(filePath, text) {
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

const metricLabels = {
  attractiveness_score: "외모 점수",
  social_magnetism: "사회적 매력",
  relationship_stability: "관계 안정성",
  warmth: "따뜻함",
  sharpness: "선명함",
  softness: "부드러움"
};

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

function makeMarkdown(resultDir, natal, spouse, recent) {
  const input = natal.input;
  const pillars = natal.bazi.pillars.map((p) => `${p.ganzhi}(${p.label})`).join(" ");
  const day = natal.bazi.day_master;
  const trueSolar = natal.true_solar_sensitivity.true_solar_time;
  const trueSolarPillars = natal.true_solar_sensitivity.pillars_at_true_solar_time.map((p) => p.gan_zhi).join(" ");
  const e = natal.element_profile;
  const current = natal.current;
  const ziwei = natal.ziwei.spouse_palace;
  const western = natal.western;

  return `# ${input.name} 인연 이미지 리포트

- 기준 입력: ${input.name} / ${input.gender === "female" ? "여성" : "남성"} / 양력 ${input.birth_date} ${input.birth_time} / ${input.birth_place}
- 계산 적용 시간: ${input.birth_time_unknown ? `${input.effective_birth_time} 가정, 출생 시간 미상` : input.effective_birth_time}
- 네이티브 문화권: ${input.native_context?.country_name ?? "-"} / ${input.native_context?.nationality_adjective ?? "-"}
- 기준일: ${input.as_of_date}
- 결과 폴더: \`${path.relative(process.cwd(), resultDir).replaceAll("\\", "/")}\`

이 문서는 저장된 배우자상 및 최근 인연 프로필을 바탕으로 만든 리포트입니다. 해석은 확정 예언이 아니라 사주/자미두수/서양점성 보조값을 이미지 생성용 지표로 변환한 상징적·통계적 추론입니다.

## 산출 근거 요약

### 사주/만세력 요약

- 사주: ${pillars}
- 일간: ${day.stem}${elementKo[day.element] ? ` / ${elementKo[day.element]}` : ""}
- 배우자궁: ${natal.bazi.spouse_palace_branch} / ${elementKo[spouse.basis.spouse_palace_element] ?? spouse.basis.spouse_palace_element}
- 진태양시 보정값: ${trueSolar.clock}, 보정 ${fixed(trueSolar.offset_minutes)}분
- 진태양시 기준 시주 민감도: ${trueSolarPillars}
- 오행 분포: 목 ${fixed(e.wood)} / 화 ${fixed(e.fire)} / 토 ${fixed(e.earth)} / 금 ${fixed(e.metal)} / 수 ${fixed(e.water)}
- 현재 대운: ${current.current_da_yun.gan_zhi} (${current.current_da_yun.start_year}-${current.current_da_yun.end_year})

### 자미두수 및 점성 보조값

- 자미두수 배우자궁: ${ziwei.earthly_branch}
- 주요 별: ${list(ziwei.major_stars)}
- 보조 별: ${list(ziwei.minor_stars)}
- 서양점성 보조값: Sun ${western.planets.Sun.sign} / Moon ${western.planets.Moon.sign} / Venus ${western.planets.Venus.sign} / Mars ${western.planets.Mars.sign} / Descendant ${western.descendant.sign}

${targetSection(spouse, "spouse", "spouse/image.png")}

${targetSection(recent, "recent", "recent-connection/image.png")}

## 배우자상과 최근 인연 비교

| 구분 | 배우자상 | 최근 인연 |
|---|---:|---:|
| 추정 국적 | ${nationalityKo[spouse.nationality_estimate?.inferred_partner_nationality] ?? spouse.nationality_estimate?.inferred_partner_nationality ?? "-"} | ${nationalityKo[recent.nationality_estimate?.inferred_partner_nationality] ?? recent.nationality_estimate?.inferred_partner_nationality ?? "-"} |
| 예상 연령 | ${spouse.age_estimate ? `${spouse.age_estimate.estimated_age_min}-${spouse.age_estimate.estimated_age_max}세` : "-"} | ${recent.age_estimate ? `${recent.age_estimate.estimated_age_min}-${recent.age_estimate.estimated_age_max}세` : "-"} |
| 상대 나이 | ${relativeAgeKo[spouse.age_estimate?.relative_age] ?? spouse.age_estimate?.relative_age ?? "-"} | ${relativeAgeKo[recent.age_estimate?.relative_age] ?? recent.age_estimate?.relative_age ?? "-"} |
| 외모 점수 | ${spouse.statistical_indices.attractiveness_score} | ${recent.statistical_indices.attractiveness_score} |
| 매력 밴드 | ${bandKo[spouse.statistical_indices.attractiveness_band] ?? spouse.statistical_indices.attractiveness_band} | ${bandKo[recent.statistical_indices.attractiveness_band] ?? recent.statistical_indices.attractiveness_band} |
| 사회적 매력 | ${spouse.statistical_indices.social_magnetism} | ${recent.statistical_indices.social_magnetism} |
| 관계 안정성 | ${spouse.statistical_indices.relationship_stability} | ${recent.statistical_indices.relationship_stability} |
| 따뜻함 | ${spouse.statistical_indices.warmth} | ${recent.statistical_indices.warmth} |
| 선명함 | ${spouse.statistical_indices.sharpness} | ${recent.statistical_indices.sharpness} |
| 부드러움 | ${spouse.statistical_indices.softness} | ${recent.statistical_indices.softness} |

요약하면, 두 프로필 모두 외모 밴드는 중위권으로 산출됐습니다. 배우자상은 안정성과 절제감이 더 강하고, 최근 인연은 따뜻함과 사회적 노출이 조금 더 살아 있지만 둘 다 과도한 미화보다는 현실적인 인상에 가깝게 생성했습니다.

## 해석 한계

- 이 문서는 실제 인물의 외모를 보장하지 않습니다.
- 외모 점수는 프로젝트 내부 산출식의 상징적 지표입니다.
- 실제 만남은 환경, 사회적 노출, 선택, 행동, 상대방의 상황에 크게 좌우됩니다.
- 이미지는 통계·상징 지표를 실사 초상으로 변환한 결과이며, 특정 실존 인물을 지칭하지 않습니다.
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
    if (line.startsWith("# ")) {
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
    ul { margin: 6px 0 10px 20px; padding: 0; }
    li { margin: 3px 0; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0 14px; page-break-inside: avoid; }
    th, td { border: 1px solid #d8dde3; padding: 6px 8px; vertical-align: top; }
    th { background: #f3f5f7; text-align: left; }
    td:nth-child(2), th:nth-child(2) { text-align: right; width: 72px; }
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
const natal = readJson(path.join(resultDir, "natal-chart.json"));
const spouse = readJson(path.join(resultDir, "spouse", "profile.json"));
const recent = readJson(path.join(resultDir, "recent-connection", "profile.json"));
const markdown = makeMarkdown(resultDir, natal, spouse, recent);
const title = `${natal.input.name} 인연 이미지 리포트`;
const html = markdownToHtml(markdown, title);

const mdPath = path.join(resultDir, "partner-reading.md");
const htmlPath = path.join(resultDir, "partner-reading.html");
writeUtf8(mdPath, markdown);
writeUtf8(htmlPath, html);

console.log(`Wrote ${mdPath}`);
console.log(`Wrote ${htmlPath}`);
