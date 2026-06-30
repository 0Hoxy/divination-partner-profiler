# Repository Instructions

This project generates symbolic Myeongri/Saju image assets through Codex CLI.

- Store generated runs under `result/<name>.<yyyymmdd>.<hhmm>/`.
- Do not call the OpenAI Images API from project scripts.
- Use `tools/New-MyeongriImage.ps1` to launch a non-interactive `codex exec` run.
- The Codex run should use `$myeongri-image`, read the generated manifest, write `profile.json` and `image-prompt.md`, then run `tools/Render-MyeongriImage.ps1` to create `image.png`.
- Use only exact paths from the run manifest; do not glob `result` folders.
- Treat astrology, saju, and myeongri output as symbolic visual interpretation, not prediction or scientific analysis.
- For partner/person images, use `tools/New-PartnerImages.ps1`; it computes a natal chart, `json/visual-identity-contract.json`, and spouse/recent-connection shape-locked photorealistic prompts. Do not use vector-preview output for partner/person images.
- After partner/person images are generated externally, prefer `tools/Finalize-PartnerResult.mjs` to copy them to `images/spouse/image.png` and `images/recent-connection/image.png`, then write `reports/partner-reading.md`, `reports/partner-reading.html`, and `reports/partner-reading.pdf` in the same result folder.
- `tools/Build-PartnerReading.mjs` writes `json/reading-source-summary.json` and `prompts/reading-korean-llm-prompt.md`. If `json/korean-reading.json` exists, use it as the user-facing Korean report prose; keep raw engine tables in the appendix.
- Partner/person profiles must include inferred age and nationality fields. Use them in the final photorealistic prompt. Do not expose "realism" as a statistical score; keep realism as a fixed render policy that preserves the inferred attractiveness band.
