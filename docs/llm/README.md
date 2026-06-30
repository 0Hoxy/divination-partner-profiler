# LLM Execution README

이 문서는 LLM/Codex가 이 프로젝트에서 인연 이미지와 분석서를 생성할 때 따라야 하는 실행 계약이다. 목적은 LLM이 임의로 계산하거나 상상하지 않고, 로컬 계산 엔진, 규칙 JSON, RAG용 규칙 문서, 결과 폴더 계약을 그대로 따라 산출물을 만드는 것이다.

## 절대 원칙

- 프로젝트 스크립트에서 OpenAI Images API를 호출하지 않는다.
- 사주, 명리, 자미두수, 점성술, 관상학, 수비학 결과는 상징 기반 해석이다.
- 실제 인물의 외모, 국적, 재력, 직업, 미래 사건을 확정하지 않는다.
- cm/mm 외모 수치는 실제 예측값이 아니라 이미지 생성용 파라미터다.
- LLM은 계산 엔진이 만든 JSON과 `data/`, `docs/rules/`의 규칙만 사용한다.
- LLM은 빈 필드를 그럴듯하게 채우지 않는다. 근거가 부족하면 `보류`, `입력 필요`, `낮은 신뢰`로 표시한다.
- 한글 이름만으로 한자를 추정하지 않는다.
- 출생시/출생지 좌표가 없거나 낮은 정확도면 시간 민감 항목을 감점한다.

## LLM의 역할

LLM이 할 일:

- 사용자의 입력을 실행 명령에 맞게 정리한다.
- 생성된 JSON 결과를 읽고 요약한다.
- 규칙 문서를 근거로 엔진 간 합의와 충돌을 설명한다.
- 이미지 프롬프트를 검토하고 누락된 금지 조건을 확인한다.
- 최종 리포트가 정해진 섹션을 포함하는지 검수한다.

LLM이 하면 안 되는 일:

- 사주팔자, 자미두수, 점성술 위치를 직접 암산하거나 임의 생성.
- 외모 수치를 실제 배우자 예측값처럼 설명.
- 상대 입력이 없는데 궁합 점수를 확정.
- 한자 미제공 상태에서 성명학 오격/획수 점수 확정.
- `result/`를 glob으로 뒤져 임의 폴더를 선택.

## 참조해야 할 파일

항상 먼저 읽을 파일:

- `AGENTS.md`
- `README.md`
- `data/result-layout.json`
- `data/report-section-schema.json`
- `data/partner-reading-template.json`
- `data/appearance-parameter-rules.json`
- `docs/rules/pipeline-contract.md`
- `docs/rules/engine-consensus-and-weighting.md`
- `docs/rules/appearance-parameter-mapping.md`
- `docs/templates/partner-reading-template.md`

엔진/레이어 해석이 필요할 때 읽을 파일:

- `docs/rules/bazi-relationship-rules.md`
- `docs/rules/ziwei-relationship-rules.md`
- `docs/rules/astrology-relationship-rules.md`
- `docs/rules/human-design-layer-rules.md`
- `docs/rules/nine-star-ki-layer-rules.md`
- `docs/rules/nameology-numerology-rules.md`
- `docs/rules/auxiliary-layer-rules.md`

## 입력 수집

필수 입력:

- 이름
- 성별
- 생년월일
- 출생시각
- 출생지

선택 입력:

- 한자 이름
- 달력 종류
- 기준일
- 외부에서 생성한 배우자 이미지 파일 경로
- 외부에서 생성한 최근 인연 이미지 파일 경로

한자가 없으면 성명학 한자 획수 분석은 비활성화한다. 출생시각이 미상이면 시간 민감 계산은 낮은 신뢰로 표시한다.

## 기본 실행 순서

### 1. 프로필과 프롬프트 생성

PowerShell 환경:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\New-PartnerImages.ps1 `
  -Name "NAME" `
  -Gender "male" `
  -HanjaName "金瑞姸" `
  -BirthDate "1993-09-18" `
  -BirthTime "14:35" `
  -Calendar "solar" `
  -BirthPlace "서울"
```

Node 직접 실행:

```bash
node tools/Build-PartnerProfiles.mjs \
  --name "NAME" \
  --gender male \
  --hanja-name "金瑞姸" \
  --birth-date "1993-09-18" \
  --birth-time "14:35" \
  --calendar solar \
  --birth-place "서울" \
  --as-of-date "2026-06-29" \
  --output-dir "result/NAME.19930918.1435"
```

### 2. 프롬프트 확인

이미지 생성용 프롬프트:

- `result/<run>/prompts/spouse-photo-prompt.md`
- `result/<run>/prompts/spouse-photo-candidates/*.md`
- `result/<run>/prompts/recent-connection-photo-prompt.md`
- `result/<run>/prompts/recent-connection-photo-candidates/*.md`

형상 잠금과 프롬프트 경로의 권위 파일:

- `result/<run>/json/visual-identity-contract.json`

프롬프트에는 다음이 있어야 한다.

- 추론 나이
- 추론 문화권
- 외모 밴드
- 얼굴/눈/코/입/신체 수치
- 수치를 눈에 보이는 형태로 번역한 `STRICT IDENTITY SHAPE LOCK`
- 피부/헤어/의상/조명
- negative constraints

### 3. 외부 이미지 생성

이미지는 프로젝트 스크립트가 API로 생성하지 않는다. 사용자가 별도 이미지 도구로 생성한 뒤 파일 경로를 제공한다.

### 4. 결과 폴더 최종화

```bash
node tools/Finalize-PartnerResult.mjs \
  --result-dir "result/NAME.19930918.1435" \
  --spouse-image "/path/to/spouse.png" \
  --recent-image "/path/to/recent-connection.png"
```

이 명령은 다음을 수행한다.

- 배우자 이미지를 `images/spouse/image.png`에 복사.
- 최근 인연 이미지를 `images/recent-connection/image.png`에 복사.
- `reports/partner-reading.md` 재생성.
- `reports/partner-reading.html` 재생성.
- `reports/partner-reading.pdf` 재생성.
- `summary.md` 갱신.

### 4-1. 한국어 자연어 풀이 JSON

`tools/Build-PartnerReading.mjs`는 리포트를 만들 때 항상 아래 두 파일을 먼저 만든다.

- `json/reading-source-summary.json`: 엔진 결과, 이미지 파라미터, 관계 지표를 LLM이 읽기 좋게 압축한 근거 JSON.
- `prompts/reading-korean-llm-prompt.md`: 위 JSON을 기반으로 한국어 상담문을 생성하게 하는 프롬프트.

고정 문구가 아닌 LLM 해석 리포트가 필요하면 이 순서로 처리한다.

```bash
node tools/Build-PartnerReading.mjs --result-dir "result/NAME.19930918.1435"
```

1. `prompts/reading-korean-llm-prompt.md`를 LLM에 전달한다.
2. LLM은 마크다운 없이 JSON만 반환해야 한다.
3. 반환값을 `json/korean-reading.json`에 저장한다.
4. `tools/Finalize-PartnerResult.mjs`를 다시 실행해 Markdown/HTML/PDF를 재생성한다.

`json/korean-reading.json`이 있으면 사용자-facing 본문은 이 한국어 JSON을 우선 사용한다. 없으면 deterministic fallback 문장을 쓰지만, 이 경우에도 원시 엔진값은 부록으로 내려가고 본문은 일반 사용자가 읽을 수 있는 한국어 설명으로 작성한다.

## 결과 폴더 계약

최종 결과 폴더는 반드시 아래 구조를 가진다.

```text
result/<name>.<yyyymmdd>.<hhmm>/
  summary.md
  json/
    input.json
    natal-chart.json
    partner-profile.json
    visual-identity-contract.json
    spouse-profile-expanded.json
    recent-connection-profile-expanded.json
    reading-source-summary.json
    korean-reading.json            # 선택 사항. 있으면 본문 풀이에 우선 사용.
    manifest.json
  prompts/
    reading-korean-llm-prompt.md
    spouse-photo-prompt.md
    spouse-photo-candidates/
    recent-connection-photo-prompt.md
    recent-connection-photo-candidates/
  images/
    spouse/image.png
    recent-connection/image.png
  reports/
    partner-reading.md
    partner-reading.html
    partner-reading.pdf
```

LLM은 사용자가 결과를 확인할 때 `summary.md`, `reports/partner-reading.pdf`, `images/`를 먼저 안내한다. `json/korean-reading.json`을 사용한 경우에는 `json/manifest.json`의 `reading_uses_llm_korean_json`이 `true`인지 확인한다.

## 리포트 필수 섹션

PDF/HTML/Markdown 리포트에는 최소 다음 섹션이 있어야 한다.

- 요약
- 인연의 기본 프로필
- 외모와 신체 이미지
- 성격과 관계 패턴
- 재력/직업/생활 배경
- 인연 시기
- 만남 경로
- 궁합 확장 항목
- 엔진별 근거
- 이미지 생성 근거
- 해석 한계

궁합 확장 항목은 특정 상대 입력이 없으면 점수화하지 않는다. 대신 “상대 입력 필요”로 표시한다.

## 완료 검증

완료 전 반드시 확인한다.

```bash
node --check tools/Build-PartnerProfiles.mjs
node --check tools/Build-PartnerReading.mjs
node --check tools/Export-PartnerReadingPdf.mjs
node --check tools/Finalize-PartnerResult.mjs
```

결과 폴더 검증:

```bash
node -e "const fs=require('fs');const m=JSON.parse(fs.readFileSync('result/NAME.19930918.1435/json/manifest.json','utf8')); for (const k of ['visual_identity_contract_json','spouse_photo_prompt','recent_connection_photo_prompt','spouse_image_png','recent_connection_image_png','reading_pdf']) console.log(k, fs.existsSync(m[k]) && fs.statSync(m[k]).size>0)"
```

모든 항목이 `true`여야 한다.

LLM 한국어 풀이까지 적용한 결과라면 아래도 확인한다.

```bash
node -e "const fs=require('fs');const m=JSON.parse(fs.readFileSync('result/NAME.19930918.1435/json/manifest.json','utf8')); console.log('reading_uses_llm_korean_json', m.reading_uses_llm_korean_json); console.log('reading_llm_prompt', fs.existsSync(m.reading_llm_prompt));"
```
