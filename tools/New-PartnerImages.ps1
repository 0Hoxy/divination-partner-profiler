param(
  [Parameter(Mandatory = $true)]
  [string]$Name,
  [string]$Gender = "male",
  [string]$HanjaName = "",
  [Parameter(Mandatory = $true)]
  [string]$BirthDate,
  [Parameter(Mandatory = $true)]
  [string]$BirthTime,
  [string]$Calendar = "solar",
  [Parameter(Mandatory = $true)]
  [string]$BirthPlace,
  [string]$AsOfDate = "2026-06-28",
  [string]$ResultRoot = "result"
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
  hanja_name = $HanjaName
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

  $summaryPath = Join-Path $outputDir "summary.md"
  $jsonDir = Join-Path $outputDir "json"
  $promptsDir = Join-Path $outputDir "prompts"
  $imagesDir = Join-Path $outputDir "images"
  $reportsDir = Join-Path $outputDir "reports"
  $spousePrompt = Join-Path $promptsDir "spouse-photo-prompt.md"
  $recentPrompt = Join-Path $promptsDir "recent-connection-photo-prompt.md"
  $spouseCandidates = Join-Path $promptsDir "spouse-photo-candidates"
  $recentCandidates = Join-Path $promptsDir "recent-connection-photo-candidates"
@"
# Generated Shape-Locked Partner Photo Prompts

- Folder: $outputDir
- JSON folder: $jsonDir
- Prompt folder: $promptsDir
- Image folder: $imagesDir
- Report folder: $reportsDir
- Visual identity contract: $(Join-Path $jsonDir "visual-identity-contract.json")
- Spouse photo prompt: $spousePrompt
- Recent connection photo prompt: $recentPrompt
- Spouse candidate prompts: $spouseCandidates
- Recent connection candidate prompts: $recentCandidates
- Natal chart: $(Join-Path $jsonDir "natal-chart.json")
- Partner profile: $(Join-Path $jsonDir "partner-profile.json")
- Spouse profile: $(Join-Path $jsonDir "spouse-profile-expanded.json")
- Recent connection profile: $(Join-Path $jsonDir "recent-connection-profile-expanded.json")

Use only the photo prompts or candidate prompts for partner/person image generation. The old vector preview pipeline is not part of the partner/person workflow.
After final images are generated, finalize the result folder with:
node .\tools\Finalize-PartnerResult.mjs --result-dir "$outputDir" --spouse-image "<path-to-spouse-image>" --recent-image "<path-to-recent-connection-image>"
"@.Trim() | Set-Content -LiteralPath $summaryPath -Encoding UTF8

  Get-Item -LiteralPath $spousePrompt, $recentPrompt | Select-Object FullName, Length
} finally {
  Pop-Location
}
