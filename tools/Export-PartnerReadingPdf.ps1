param(
  [Parameter(Mandatory = $true)]
  [string]$ResultDir,
  [string]$HtmlFile = "partner-reading.html",
  [string]$PdfFile = "partner-reading.pdf",
  [string]$BrowserPath = ""
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$resolvedResultDir = (Resolve-Path -LiteralPath $ResultDir).Path
$reportsDir = Join-Path $resolvedResultDir "reports"
$htmlPath = Join-Path $reportsDir $HtmlFile
if (-not (Test-Path -LiteralPath $htmlPath)) {
  $htmlPath = Join-Path $resolvedResultDir $HtmlFile
}

New-Item -ItemType Directory -Force -Path $reportsDir | Out-Null
$pdfPath = Join-Path $reportsDir $PdfFile
$tempPdfPath = Join-Path $reportsDir ("{0}.tmp-{1}.pdf" -f ([IO.Path]::GetFileNameWithoutExtension($PdfFile)), ([Guid]::NewGuid().ToString("N").Substring(0, 8)))

if (-not (Test-Path -LiteralPath $htmlPath)) {
  throw "HTML file not found: $htmlPath"
}

if ([string]::IsNullOrWhiteSpace($BrowserPath)) {
  $candidates = @(
    "${env:ProgramFiles}\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "${env:ProgramFiles}\Microsoft\Edge\Application\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
    "/snap/bin/chromium"
  )
  foreach ($candidate in $candidates) {
    if ($candidate -and (Test-Path -LiteralPath $candidate)) {
      $BrowserPath = $candidate
      break
    }
  }
}

if (-not (Test-Path -LiteralPath $BrowserPath)) {
  throw "Could not find Edge or Chrome. Pass -BrowserPath explicitly."
}

$uri = [System.Uri]::new($htmlPath).AbsoluteUri
$userDataDir = Join-Path $resolvedResultDir ".browser-pdf-profile"
New-Item -ItemType Directory -Force -Path $userDataDir | Out-Null

& $BrowserPath `
  --headless=new `
  --disable-gpu `
  --disable-gpu-compositing `
  --disable-features=Vulkan,SkiaGraphite,DawnGraphite,UseSkiaRenderer,CanvasOopRasterization `
  --no-sandbox `
  --allow-file-access-from-files `
  "--user-data-dir=$userDataDir" `
  "--print-to-pdf=$tempPdfPath" `
  $uri | Out-Null

$deadline = (Get-Date).AddSeconds(10)
while ((-not (Test-Path -LiteralPath $tempPdfPath)) -and ((Get-Date) -lt $deadline)) {
  Start-Sleep -Milliseconds 250
}

if (-not (Test-Path -LiteralPath $tempPdfPath)) {
  throw "PDF was not created: $tempPdfPath"
}

$pdf = Get-Item -LiteralPath $tempPdfPath
if ($pdf.Length -le 0) {
  throw "PDF was created but is empty: $tempPdfPath"
}

[IO.File]::Copy($tempPdfPath, $pdfPath, $true)
Remove-Item -LiteralPath $tempPdfPath -Force
Get-Item -LiteralPath $pdfPath | Select-Object FullName, Length, LastWriteTime
