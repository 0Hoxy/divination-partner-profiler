# Repository Instructions

This project generates symbolic Myeongri/Saju image assets through Codex CLI.

- Store generated runs under `result/<name>.<yyyymmdd>.<hhmm>/`.
- Do not call the OpenAI Images API from project scripts.
- Use `tools/New-MyeongriImage.ps1` to launch a non-interactive `codex exec` run.
- The Codex run should use `$myeongri-image`, read the generated manifest, write `profile.json` and `image-prompt.md`, then run `tools/Render-MyeongriImage.ps1` to create `image.png`.
- Use only exact paths from the run manifest; do not glob `result` folders.
- Treat astrology, saju, and myeongri output as symbolic visual interpretation, not prediction or scientific analysis.
- For partner/person images, use `tools/New-PartnerImages.ps1`; it computes a natal chart and spouse/recent-connection photorealistic prompts. Do not treat `Render-PartnerPortrait.ps1` vector output as a final image.
- After partner/person images are saved, use `tools/Build-PartnerReading.mjs` and `tools/Export-PartnerReadingPdf.ps1` to write `partner-reading.md`, `partner-reading.html`, and `partner-reading.pdf` in the same result folder.
- Partner/person profiles must include inferred age and nationality fields. Use them in the final photorealistic prompt. Do not expose "realism" as a statistical score; keep realism as a fixed render policy that preserves the inferred attractiveness band.
