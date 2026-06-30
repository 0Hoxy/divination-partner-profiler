# Pipeline Contract

## 목표

CLI 입력 한 번으로 계산 JSON, 프롬프트, 이미지, 리포트가 한 결과 폴더에 정리되어야 한다.

## 입력

필수:

- 이름.
- 성별.
- 생년월일.
- 출생시각.
- 출생지.

선택:

- 한자 이름.
- 달력 종류.
- 기준일.
- 이미지 생성 대상.
- 결과 루트.

## 산출물 구조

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
    manifest.json
  prompts/
    spouse-photo-prompt.md
    spouse-photo-candidates/
      01-front-measurement.md
      02-three-quarter-face.md
      03-upper-body-silhouette.md
      04-social-context.md
    recent-connection-photo-prompt.md
    recent-connection-photo-candidates/
      01-front-measurement.md
      02-three-quarter-face.md
      03-upper-body-silhouette.md
      04-social-context.md
  images/
    spouse/
      image.png
    recent-connection/
      image.png
  reports/
    partner-reading.md
    partner-reading.html
    partner-reading.pdf
```

## 마무리 단계

외부 이미지 생성 도구로 `prompts/spouse-photo-prompt.md`, `prompts/recent-connection-photo-prompt.md`, 또는 각 `photo-candidates/*.md`를 사용해 이미지를 만든 뒤, 다음 명령으로 결과 폴더를 완성한다.

```bash
node tools/Finalize-PartnerResult.mjs \
  --result-dir "result/NAME.DATE.TIME" \
  --spouse-image "/path/to/spouse.png" \
  --recent-image "/path/to/recent-connection.png"
```

이 명령은 이미지를 `images/spouse/image.png`, `images/recent-connection/image.png`로 복사하고, `reports/partner-reading.md`, `reports/partner-reading.html`, `reports/partner-reading.pdf`를 다시 생성한다.

## 폐기된 구버전 산출물

partner/person 워크플로에서는 다음 파일을 더 이상 만들지 않는다.

- `json/render-list.json`
- `prompts/spouse-image-prompt.md`
- `prompts/recent-connection-image-prompt.md`
- `reports/report.md`

새 산출물의 권위 경로는 `json/visual-identity-contract.json`, `prompts/*-photo-prompt.md`, `prompts/*-photo-candidates/*.md`, `images/`, `reports/partner-reading.*`다.

## 리포트 주의문

모든 리포트는 다음 의미를 포함해야 한다.

- 본 결과는 상징 기반 해석이다.
- 실제 인물의 외모, 국적, 재력, 미래 사건을 보장하지 않는다.
- cm/mm 값은 이미지 생성용 파라미터다.
- 중요한 관계 판단은 현실의 대화와 상호 존중을 기준으로 해야 한다.
