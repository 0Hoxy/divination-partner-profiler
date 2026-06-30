---
name: myeongri-image
description: Generate local symbolic image files through Codex CLI from Korean saju palja, myeongri, five-element profiles, zi wei dou shu, astrology-like birth chart symbolism, and statistical element balances. Use when the user wants Codex to reason over birth data or element hints, produce a visual profile and prompt, and save image assets under a result/name.birthdate.time folder without calling the OpenAI Images API.
---

# Myeongri Image

## Workflow

1. For spouse or relationship-partner images, prefer `tools/New-PartnerImages.ps1`.
2. Read the run manifest created by `tools/New-MyeongriImage.ps1` only for the older single-symbol workflow.
3. Read only the exact `input_json` and output paths from the manifest. Do not glob or search `result` folders.
4. Build a symbolic visual profile from birth data and any `element_hint`.
   - If an exact chart engine is not available, create a transparent heuristic profile from month, season, hour, and supplied hints.
   - Mark the profile as `symbolic_prototype`; do not present it as a precise saju calculation.
5. Map the profile to visual language using `references/visual-symbols.md`.
6. Write the manifest `profile_json` file.
7. Write the manifest `image_prompt` file.
8. Generate a real local image by running `tools/Render-MyeongriImage.ps1` with `profile_json`.
9. Verify that the manifest `image_png` exists and has non-zero size.

## Partner Image Workflow

Use this for requests about spouse images, recent incoming relationship images, appearance, facial features, atmosphere, or personality.

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\New-PartnerImages.ps1 -Name "NAME" -Gender "male" -BirthDate "YYYY-MM-DD" -BirthTime "HH:mm" -Calendar "solar" -BirthPlace "부산광역시"
```

This writes photorealistic generation prompts:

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

The calculation layer uses:

- `lunar-javascript` for saju/manse and da yun.
- `iztro` for zi wei dou shu spouse-palace indicators.
- `astronomy-engine` for western astrology support indicators.
- `json/visual-identity-contract.json` as the authoritative shape-lock contract for image prompts.

Do not beautify by default. Prioritize chart-derived partner plausibility, natural asymmetry, ordinary human realism, and the inferred attractiveness band.

Partner/person profiles should include:

- `age_estimate`: target age range, center, relative-age label, and basis.
- `nationality_estimate`: inferred partner nationality, visual cultural context, confidence band, foreign/intercultural signal, and basis.
- `render_policy`: realism and anti-beautification constraints.

Do not represent realism as a statistical score. The measurable appearance score is `attractiveness_score`; realism is a fixed output policy used to keep the face photorealistic and prevent AI beauty-filter drift.

For partner/person images, do not create or rely on the deprecated `spouse-image-prompt.md`, `recent-connection-image-prompt.md`, `json/render-list.json`, or vector-preview output. Use only `*-photo-prompt.md` and `*-photo-candidates/*.md`.

After final photorealistic images are generated externally, finalize the result folder:

```bash
node tools/Finalize-PartnerResult.mjs --result-dir "result/NAME.DATE.TIME" --spouse-image "/path/to/spouse.png" --recent-image "/path/to/recent-connection.png"
```

This copies the images into `images/`, rebuilds `reports/partner-reading.md` and `reports/partner-reading.html`, and exports `reports/partner-reading.pdf`.

For a fully natural Korean reading, run `tools/Build-PartnerReading.mjs` once, use `prompts/reading-korean-llm-prompt.md` to obtain JSON-only Korean prose from the selected LLM, save it as `json/korean-reading.json`, then run `tools/Finalize-PartnerResult.mjs` again. The report builder should use that JSON for the main user-facing interpretation and keep raw engine values in the appendix.

## Result Folder Contract

Every run must save files under:

```text
result/<name>.<yyyymmdd>.<hhmm>/
```

Required files:

- `input.json`: Original user/run input.
- `task.md`: Prompt passed to Codex CLI.
- `profile.json`: Interpreted symbolic profile used by the renderer.
- `image-prompt.md`: Human-readable visual prompt.
- `image.png`: Final generated local image.
- `codex-final.md`: Final Codex CLI response.

## Local Rendering

Use the project renderer instead of any image API:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\Render-MyeongriImage.ps1 -InputJson ".\result\NAME.DATE.TIME\profile.json" -OutputDir ".\result\NAME.DATE.TIME" -FileName "image.png"
```

The renderer creates a symbolic PNG from the element profile and visual fields in `profile.json`.

## Profile Schema

Write `profile.json` with this shape:

```json
{
  "name": "string",
  "birth_date": "YYYY-MM-DD or original input",
  "birth_time": "HH:mm or original input",
  "calendar": "solar|lunar|unknown",
  "style": "ink-card",
  "profile_basis": "symbolic_prototype",
  "element_profile": {
    "wood": 20,
    "fire": 20,
    "earth": 20,
    "metal": 20,
    "water": 20
  },
  "dominant_element": "water",
  "secondary_element": "metal",
  "weakest_element": "fire",
  "palette": ["deep navy", "silver white"],
  "symbols": ["river", "moonlit metal"],
  "composition": "slow curves and reflective depth",
  "prompt": "final image prompt"
}
```

Element values should be numeric and sum roughly to 100.

## Resources

- Read `references/visual-symbols.md` before designing the visual system.
- Read `references/prompt-patterns.md` before writing `image-prompt.md`.
- Read `references/safety.md` before describing interpretation quality.
- Use `assets/style-presets.json` for supported style names and defaults.
