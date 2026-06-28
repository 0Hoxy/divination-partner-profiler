param(
  [Parameter(Mandatory = $true)]
  [string]$Name,
  [Parameter(Mandatory = $true)]
  [string]$BirthDate,
  [Parameter(Mandatory = $true)]
  [string]$BirthTime,
  [string]$Calendar = "solar",
  [string]$Elements = "",
  [ValidateSet("ink-card", "symbolic-portrait", "talisman-abstract", "data-mandala")]
  [string]$Style = "ink-card",
  [string]$ResultRoot = "result",
  [switch]$DryRun
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Convert-SafeSegment {
  param([string]$Value, [string]$Fallback)

  if ([string]::IsNullOrWhiteSpace($Value)) {
    return $Fallback
  }

  $invalid = [Regex]::Escape(([IO.Path]::GetInvalidFileNameChars() -join ""))
  $safe = [Regex]::Replace($Value.Trim(), "[$invalid]", "_")
  $safe = [Regex]::Replace($safe, "\s+", "")
  if ([string]::IsNullOrWhiteSpace($safe)) {
    return $Fallback
  }
  return $safe
}

function Convert-DateToken {
  param([string]$Value)

  $digits = [Regex]::Replace($Value, "\D", "")
  if ($digits.Length -ge 8) {
    return $digits.Substring(0, 8)
  }
  return (Convert-SafeSegment -Value $Value -Fallback "unknown-date")
}

function Convert-TimeToken {
  param([string]$Value)

  $digits = [Regex]::Replace($Value, "\D", "")
  if ($digits.Length -ge 4) {
    return $digits.Substring(0, 4)
  }
  if ($digits.Length -gt 0) {
    return $digits.PadLeft(4, "0")
  }
  return "unknown-time"
}

$projectRoot = Split-Path -Parent $PSScriptRoot
$resultRootPath = Join-Path $projectRoot $ResultRoot
$runId = "run-{0}-{1}" -f (Get-Date -Format "yyyyMMdd-HHmmss"), ([Guid]::NewGuid().ToString("N").Substring(0, 8))
$runWorkDir = Join-Path $projectRoot (Join-Path ".codex-runs" $runId)
$folderName = "{0}.{1}.{2}" -f `
  (Convert-SafeSegment -Value $Name -Fallback "unknown-name"), `
  (Convert-DateToken -Value $BirthDate), `
  (Convert-TimeToken -Value $BirthTime)
$outputDir = Join-Path $resultRootPath $folderName

New-Item -ItemType Directory -Force -Path $outputDir | Out-Null
New-Item -ItemType Directory -Force -Path $runWorkDir | Out-Null

$inputPath = Join-Path $outputDir "input.json"
$taskPath = Join-Path $outputDir "task.md"
$finalPath = Join-Path $outputDir "codex-final.md"
$profilePath = Join-Path $outputDir "profile.json"
$promptPath = Join-Path $outputDir "image-prompt.md"
$imagePath = Join-Path $outputDir "image.png"
$manifestPath = Join-Path $runWorkDir "manifest.json"
$runFinalPath = Join-Path $runWorkDir "codex-final.md"

$input = [ordered]@{
  name = $Name
  birth_date = $BirthDate
  birth_time = $BirthTime
  calendar = $Calendar
  style = $Style
  element_hint = $Elements
  output_dir = $outputDir
  required_files = @(
    $profilePath,
    $promptPath,
    $imagePath,
    $finalPath
  )
}

$input | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $inputPath -Encoding UTF8

$manifest = [ordered]@{
  run_id = $runId
  input_json = $inputPath
  output_dir = $outputDir
  profile_json = $profilePath
  image_prompt = $promptPath
  image_png = $imagePath
  codex_final = $finalPath
}

$manifest | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $manifestPath -Encoding UTF8

$relativeManifest = Resolve-Path -LiteralPath $manifestPath -Relative
$relativeRunFinal = Resolve-Path -LiteralPath $runWorkDir -Relative
$relativeRunFinal = Join-Path $relativeRunFinal "codex-final.md"

$task = @"
Use `$myeongri-image for this task.

Run manifest:
$relativeManifest

Requirements:
1. Read the manifest JSON first. Use only the exact paths inside the manifest. Do not glob or search result folders.
2. Read .agents/skills/myeongri-image/SKILL.md and the relevant reference files.
3. Read input_json from the manifest.
4. Create a symbolic myeongri/saju visual profile from the input. If element_hint is empty, infer a transparent symbolic prototype from birth month, season, and birth time; do not claim exact saju calculation.
5. Write profile_json from the manifest. It must include element_profile, dominant_element, secondary_element, weakest_element, palette, symbols, composition, and prompt.
6. Write image_prompt from the manifest.
7. Generate the actual local PNG by running tools/Render-MyeongriImage.ps1 with the manifest profile_json, manifest output_dir, and file name image.png.
8. Verify manifest image_png exists and is non-empty.
9. Do not call the OpenAI Images API. Do not require OPENAI_API_KEY.
10. Final response must list the created folder and files.
"@.Trim()

$task | Set-Content -LiteralPath $taskPath -Encoding UTF8
Copy-Item -LiteralPath $taskPath -Destination (Join-Path $runWorkDir "task.md") -Force

Write-Host "Prepared Codex image task:"
  Write-Host "  Folder: $outputDir"
  Write-Host "  Input:  $inputPath"
  Write-Host "  Manifest: $manifestPath"
  Write-Host "  Task:   $taskPath"

if ($DryRun) {
  Write-Host "Dry run only. Remove -DryRun to execute codex exec."
  exit 0
}

$codex = Get-Command codex.cmd -ErrorAction SilentlyContinue
if (-not $codex) {
  $codex = Get-Command codex -ErrorAction SilentlyContinue
}
if (-not $codex) {
  throw "codex CLI was not found in PATH. Install/login to Codex CLI, then rerun this script."
}

$codexExitCode = 0
Push-Location $projectRoot
try {
  Get-Content -LiteralPath $taskPath -Raw -Encoding UTF8 | & $codex.Source exec `
    --skip-git-repo-check `
    --sandbox workspace-write `
    --output-last-message $relativeRunFinal `
    -
  $codexExitCode = $LASTEXITCODE
} finally {
  Pop-Location
}

if ($codexExitCode -ne 0) {
  throw "codex exec failed with exit code $codexExitCode. See task file: $taskPath"
}

if (Test-Path -LiteralPath $runFinalPath) {
  Copy-Item -LiteralPath $runFinalPath -Destination $finalPath -Force
}

if (-not (Test-Path -LiteralPath $imagePath)) {
  throw "Codex run finished, but image was not created: $imagePath"
}

$imageInfo = Get-Item -LiteralPath $imagePath
if ($imageInfo.Length -le 0) {
  throw "Codex run created an empty image file: $imagePath"
}

Write-Host "Image created: $imagePath"
