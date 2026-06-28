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

## Privacy

Personal inputs, generated images, reports, and run logs should stay local. The repository ignores `result/`, `outputs/`, `.codex-runs/`, `node_modules/`, and `.env*` files.

## Tools

- `tools/New-MyeongriImage.ps1`
- `tools/New-PartnerImages.ps1`
- `tools/Build-PartnerReading.mjs`
- `tools/Export-PartnerReadingPdf.ps1`

Project scripts do not call the OpenAI Images API.
