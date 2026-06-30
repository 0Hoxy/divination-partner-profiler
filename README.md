# Divination Partner Profiler

Symbolic partner appearance profiler that synthesizes Myeongri/Saju, Zi Wei Dou Shu, astrology-style chart signals, physiognomy-oriented face description, and statistical heuristics into detailed partner profiles and portrait prompts.

This project treats divination output as symbolic visual interpretation, not prediction, diagnosis, or scientific analysis.

## What It Generates

- Structured partner/person profile JSON
- Detailed face and appearance descriptions
- Symbolic image prompts
- Photorealistic portrait prompts
- Local reading reports for generated result folders

Generated runs are written under `result/<name>.<yyyymmdd>.<hhmm>/` and are intentionally excluded from Git.

Current partner/person runs are organized so the single result folder is the only folder the user needs to inspect:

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
    korean-reading.json            # optional LLM-authored Korean prose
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

The `json/` folder is the authoritative machine-readable folder. `json/visual-identity-contract.json` is the authoritative bridge between engine results, shape locks, and image-generation prompts. `json/reading-source-summary.json` is the compact source payload for Korean report narration. If `json/korean-reading.json` exists, `tools/Build-PartnerReading.mjs` uses that LLM-authored Korean prose as the main report interpretation; otherwise it falls back to deterministic Korean explanatory text. The `reports/` folder is the authoritative reading/report folder. The `images/` folder is where final generated portraits should be placed.

## Privacy

Personal inputs, generated images, reports, and run logs should stay local. The repository ignores `result/`, `outputs/`, `.codex-runs/`, `node_modules/`, and `.env*` files.

## Tools

- `tools/New-MyeongriImage.ps1`
- `tools/New-PartnerImages.ps1`
- `tools/Build-PartnerReading.mjs`
- `tools/Finalize-PartnerResult.mjs`
- `tools/Export-PartnerReadingPdf.ps1`
- `tools/Export-PartnerReadingPdf.mjs`

Project scripts do not call the OpenAI Images API.

Example partner/person run:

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

On systems without PowerShell, the generated HTML report can be exported to PDF with:

```bash
node tools/Export-PartnerReadingPdf.mjs --result-dir "result/NAME.19930918.1435"
```

After photorealistic images have been generated from the prompt files, finalize the result folder:

```bash
node tools/Finalize-PartnerResult.mjs \
  --result-dir "result/NAME.19930918.1435" \
  --spouse-image "/path/to/spouse.png" \
  --recent-image "/path/to/recent-connection.png"
```

This copies the two image files into `images/`, rebuilds `reports/partner-reading.md` and `reports/partner-reading.html`, exports `reports/partner-reading.pdf`, and refreshes `summary.md`.

For a fully non-template reading, run `tools/Build-PartnerReading.mjs` once after profile generation, send `prompts/reading-korean-llm-prompt.md` to the selected LLM, save the JSON-only response as `json/korean-reading.json`, then run `tools/Finalize-PartnerResult.mjs`. The report builder will preserve the calculated engine data but render the user-facing interpretation from the Korean LLM JSON.

## Rule Data and RAG Corpus

- `docs/llm/README.md`: execution contract for LLM/Codex runs.
- `data/appearance-parameter-rules.json`: deterministic symbolic-to-image parameter ranges and negative prompt policy.
- `data/report-section-schema.json`: canonical report sections and fields.
- `data/result-layout.json`: shape-locked result folder contract.
- `docs/rules/`: engine/layer rule documents intended for local RAG or prompt grounding.

The CLI pipeline should keep deterministic calculation and rule-table mapping separate from LLM narration. LLM output should summarize, compare, and write Korean report prose from provided engine results and local rule documents only. Do not let the LLM invent factual certainty, real-person identity, occupation, wealth, nationality, or future events.
