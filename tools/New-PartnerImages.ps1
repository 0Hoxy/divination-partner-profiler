param(
  [Parameter(Mandatory = $true)]
  [string]$Name,
  [string]$Gender = "male",
  [Parameter(Mandatory = $true)]
  [string]$BirthDate,
  [Parameter(Mandatory = $true)]
  [string]$BirthTime,
  [string]$Calendar = "solar",
  [Parameter(Mandatory = $true)]
  [string]$BirthPlace,
  [string]$AsOfDate = "2026-06-28",
  [string]$ResultRoot = "result",
  [switch]$RenderVectorPreview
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
$runId = "partner-{0}-{1}" -f (Get-Date -Format "yyyyMMdd-HHmmss"), ([Guid]::NewGuid().ToString("N").Substring(0, 8))
$runWorkDir = Join-Path $projectRoot (Join-Path ".codex-runs" $runId)
$folderName = "{0}.{1}.{2}" -f `
  (Convert-SafeSegment -Value $Name -Fallback "unknown-name"), `
  (Convert-DateToken -Value $BirthDate), `
  (Convert-TimeToken -Value $BirthTime)
$outputDir = Join-Path $resultRootPath $folderName
$builderInputPath = Join-Path $runWorkDir "partner-input.json"

New-Item -ItemType Directory -Force -Path $outputDir | Out-Null
New-Item -ItemType Directory -Force -Path $runWorkDir | Out-Null

$builderInput = [ordered]@{
  name = $Name
  gender = $Gender
  birth_date = $BirthDate
  birth_time = $BirthTime
  calendar = $Calendar
  birth_place = $BirthPlace
  as_of_date = $AsOfDate
  output_dir = $outputDir
}

$builderInput | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $builderInputPath -Encoding UTF8

Push-Location $projectRoot
try {
  node .\tools\Build-PartnerProfiles.mjs `
    --input-json $builderInputPath

  if ($RenderVectorPreview) {
    $renderListPath = Join-Path $outputDir "render-list.json"
    $renderList = Get-Content -LiteralPath $renderListPath -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach ($item in $renderList) {
      powershell -ExecutionPolicy Bypass -File .\tools\Render-PartnerPortrait.ps1 `
        -InputJson $item.profile_json `
        -OutputDir $item.output_dir `
        -FileName "vector-preview.png"
    }
  }

  $summaryPath = Join-Path $outputDir "summary.md"
  $spousePrompt = Join-Path (Join-Path $outputDir "spouse") "photo-prompt.md"
  $recentPrompt = Join-Path (Join-Path $outputDir "recent-connection") "photo-prompt.md"
  @"
# Generated Partner Photo Prompts

- Folder: $outputDir
- Spouse photo prompt: $spousePrompt
- Recent connection photo prompt: $recentPrompt
- Natal chart: $(Join-Path $outputDir "natal-chart.json")
- Partner profile: $(Join-Path $outputDir "partner-profile.json")
- Report: $(Join-Path $outputDir "report.md")

Use the photo prompts with the image generation tool. The old System.Drawing portrait renderer is only a vector preview and is disabled by default.
After final images are copied to spouse/image.png and recent-connection/image.png, run:
node .\tools\Build-PartnerReading.mjs --result-dir "$outputDir"
powershell -ExecutionPolicy Bypass -File .\tools\Export-PartnerReadingPdf.ps1 -ResultDir "$outputDir"
"@.Trim() | Set-Content -LiteralPath $summaryPath -Encoding UTF8

  Get-Item -LiteralPath $spousePrompt, $recentPrompt | Select-Object FullName, Length
} finally {
  Pop-Location
}
