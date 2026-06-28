---
name: myeongri-image
description: Deprecated compatibility pointer for the project Myeongri image skill. Use the repository-scoped skill at .agents/skills/myeongri-image for Codex CLI runs that create local result/name.birthdate.time image folders without calling the OpenAI Images API.
---

# Myeongri Image

The active Codex CLI skill lives at:

```text
.agents/skills/myeongri-image
```

Use `tools/New-MyeongriImage.ps1` from the project root. It prepares a run manifest, invokes `codex exec`, and writes generated assets under `result/<name>.<yyyymmdd>.<hhmm>/`.
