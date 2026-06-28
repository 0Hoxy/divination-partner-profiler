param(
  [Parameter(Mandatory = $true)]
  [string]$InputJson,
  [string]$OutputDir = "",
  [string]$FileName = "image.png",
  [int]$Width = 1024,
  [int]$Height = 1536
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing

function Get-JsonProperty {
  param($Object, [string]$Name, $Default = $null)
  if ($null -ne $Object -and $null -ne $Object.PSObject.Properties[$Name]) {
    return $Object.PSObject.Properties[$Name].Value
  }
  return $Default
}

function New-Color {
  param([int]$R, [int]$G, [int]$B, [int]$A = 255)
  return [System.Drawing.Color]::FromArgb($A, $R, $G, $B)
}

function Scale-Color {
  param([System.Drawing.Color]$Color, [double]$Factor, [int]$Alpha = -1)
  if ($Alpha -lt 0) {
    $Alpha = $Color.A
  }
  return [System.Drawing.Color]::FromArgb(
    $Alpha,
    [Math]::Max(0, [Math]::Min(255, [int]($Color.R * $Factor))),
    [Math]::Max(0, [Math]::Min(255, [int]($Color.G * $Factor))),
    [Math]::Max(0, [Math]::Min(255, [int]($Color.B * $Factor)))
  )
}

function New-Pen {
  param([System.Drawing.Color]$Color, [float]$Width)
  $pen = [System.Drawing.Pen]::new($Color, $Width)
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  return $pen
}

function Get-Trait {
  param($Traits, [string]$Name, [double]$Default)
  $value = Get-JsonProperty -Object $Traits -Name $Name -Default $Default
  return [double]$value
}

function Get-ElementColor {
  param([string]$Element)
  switch ($Element) {
    "wood" { return New-Color 64 138 105 }
    "fire" { return New-Color 205 82 67 }
    "earth" { return New-Color 171 132 83 }
    "metal" { return New-Color 198 204 202 }
    "water" { return New-Color 45 74 124 }
    default { return New-Color 90 95 105 }
  }
}

function Add-ClosedCurve {
  param($Path, [System.Drawing.PointF[]]$Points)
  $Path.AddClosedCurve($Points, 0.42)
}

$data = Get-Content -LiteralPath $InputJson -Raw -Encoding UTF8 | ConvertFrom-Json
if ([string]::IsNullOrWhiteSpace($OutputDir)) {
  $OutputDir = Split-Path -Parent $InputJson
}
New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

$traits = Get-JsonProperty -Object $data -Name "render_traits"
$dominant = [string](Get-JsonProperty -Object $data -Name "dominant_element" -Default "metal")
$secondary = [string](Get-JsonProperty -Object $data -Name "secondary_element" -Default "water")
$target = [string](Get-JsonProperty -Object $data -Name "target" -Default "partner")
$presentation = [string](Get-JsonProperty -Object $data -Name "counterpart_gender_presentation" -Default "feminine")
$indices = Get-JsonProperty -Object $data -Name "statistical_indices"
$attractiveness = [double](Get-JsonProperty -Object $indices -Name "attractiveness_score" -Default 60)

$seedText = [string](Get-JsonProperty -Object $traits -Name "seed" -Default ($InputJson + $target))
$sha = [System.Security.Cryptography.SHA256]::Create()
$hash = $sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($seedText))
$seed = [BitConverter]::ToInt32($hash, 0)
$sha.Dispose()
$random = [System.Random]::new($seed)

$faceWidthTrait = Get-Trait -Traits $traits -Name "face_width" -Default 0.92
$faceHeightTrait = Get-Trait -Traits $traits -Name "face_height" -Default 1.04
$jawTrait = Get-Trait -Traits $traits -Name "jaw_width" -Default 0.9
$eyeSizeTrait = Get-Trait -Traits $traits -Name "eye_size" -Default 1.0
$eyeSlantTrait = Get-Trait -Traits $traits -Name "eye_slant" -Default 0.25
$browAngleTrait = Get-Trait -Traits $traits -Name "brow_angle" -Default 0.25
$noseLengthTrait = Get-Trait -Traits $traits -Name "nose_length" -Default 1.0
$noseWidthTrait = Get-Trait -Traits $traits -Name "nose_width" -Default 0.95
$mouthWidthTrait = Get-Trait -Traits $traits -Name "mouth_width" -Default 1.0
$mouthFullnessTrait = Get-Trait -Traits $traits -Name "mouth_fullness" -Default 0.95
$symmetryTrait = Get-Trait -Traits $traits -Name "symmetry" -Default 0.65
$warmthTrait = Get-Trait -Traits $traits -Name "warmth" -Default 0.55
$sharpnessTrait = Get-Trait -Traits $traits -Name "sharpness" -Default 0.55
$hairVolumeTrait = Get-Trait -Traits $traits -Name "hair_volume" -Default 1.0

$asymmetry = (1.0 - $symmetryTrait) * 18.0
$leftOffset = ($random.NextDouble() - 0.5) * $asymmetry
$rightOffset = ($random.NextDouble() - 0.5) * $asymmetry

$primary = Get-ElementColor -Element $dominant
$secondaryColor = Get-ElementColor -Element $secondary
$skin = if ($warmthTrait -gt 0.65) { New-Color 221 182 150 } else { New-Color 211 176 151 }
$skinShade = Scale-Color -Color $skin -Factor 0.78
$line = New-Color 49 42 44
$hair = if ($presentation -eq "masculine") { New-Color 34 31 33 } else { New-Color 31 28 33 }

$bitmap = [System.Drawing.Bitmap]::new($Width, $Height)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

$bgTop = Scale-Color -Color $primary -Factor 0.32
$bgBottom = New-Color 17 18 21
$bgBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
  [System.Drawing.Rectangle]::new(0, 0, $Width, $Height),
  $bgTop,
  $bgBottom,
  [System.Drawing.Drawing2D.LinearGradientMode]::Vertical
)
$graphics.FillRectangle($bgBrush, 0, 0, $Width, $Height)
$bgBrush.Dispose()

for ($i = 0; $i -lt 420; $i++) {
  $alpha = $random.Next(8, 28)
  $dot = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb($alpha, 230, 230, 230))
  $graphics.FillEllipse($dot, $random.Next(0, $Width), $random.Next(0, $Height), $random.Next(1, 4), $random.Next(1, 4))
  $dot.Dispose()
}

$motifPen = New-Pen -Color ([System.Drawing.Color]::FromArgb(80, $secondaryColor)) -Width 5
for ($i = 0; $i -lt 7; $i++) {
  $rect = [System.Drawing.RectangleF]::new(180 - $i * 35, 250 - $i * 20, 660 + $i * 70, 660 + $i * 70)
  if ($target -eq "recent-connection") {
    $graphics.DrawArc($motifPen, $rect, 205 + $i * 6, 105)
  } else {
    $graphics.DrawArc($motifPen, $rect, -30 + $i * 7, 230)
  }
}
$motifPen.Dispose()

$centerX = $Width / 2
$faceTop = 330
$faceW = 350 * $faceWidthTrait
$faceH = 500 * $faceHeightTrait
$jawW = $faceW * $jawTrait
$chinY = $faceTop + $faceH
$cheekY = $faceTop + $faceH * 0.58

$shoulderBrush = [System.Drawing.SolidBrush]::new((Scale-Color -Color $primary -Factor 0.42))
$graphics.FillEllipse($shoulderBrush, $centerX - 335, 1020, 670, 360)
$shoulderBrush.Dispose()

$neckBrush = [System.Drawing.SolidBrush]::new($skinShade)
$graphics.FillRectangle($neckBrush, $centerX - 82, 860, 164, 245)
$neckBrush.Dispose()

$hairPath = [System.Drawing.Drawing2D.GraphicsPath]::new()
if ($presentation -eq "masculine") {
  Add-ClosedCurve -Path $hairPath -Points @(
    [System.Drawing.PointF]::new($centerX - $faceW * 0.56, $faceTop + 100),
    [System.Drawing.PointF]::new($centerX - $faceW * 0.42, $faceTop - 45),
    [System.Drawing.PointF]::new($centerX + $faceW * 0.18, $faceTop - 80),
    [System.Drawing.PointF]::new($centerX + $faceW * 0.55, $faceTop + 95),
    [System.Drawing.PointF]::new($centerX + $faceW * 0.48, $faceTop + 320),
    [System.Drawing.PointF]::new($centerX - $faceW * 0.52, $faceTop + 320)
  )
} else {
  $hairSpread = 1.08 * $hairVolumeTrait
  Add-ClosedCurve -Path $hairPath -Points @(
    [System.Drawing.PointF]::new($centerX - $faceW * 0.72 * $hairSpread, $faceTop + 105),
    [System.Drawing.PointF]::new($centerX - $faceW * 0.45, $faceTop - 80),
    [System.Drawing.PointF]::new($centerX + $faceW * 0.08, $faceTop - 105),
    [System.Drawing.PointF]::new($centerX + $faceW * 0.64 * $hairSpread, $faceTop + 95),
    [System.Drawing.PointF]::new($centerX + $faceW * 0.80 * $hairSpread, $faceTop + 650),
    [System.Drawing.PointF]::new($centerX - $faceW * 0.72 * $hairSpread, $faceTop + 665)
  )
}
$hairBrush = [System.Drawing.SolidBrush]::new($hair)
$graphics.FillPath($hairBrush, $hairPath)
$hairBrush.Dispose()
$hairPath.Dispose()

$facePath = [System.Drawing.Drawing2D.GraphicsPath]::new()
Add-ClosedCurve -Path $facePath -Points @(
  [System.Drawing.PointF]::new($centerX - $faceW * 0.46 + $leftOffset, $faceTop + 95),
  [System.Drawing.PointF]::new($centerX - $faceW * 0.50 + $leftOffset, $cheekY),
  [System.Drawing.PointF]::new($centerX - $jawW * 0.40, $chinY - 82),
  [System.Drawing.PointF]::new($centerX, $chinY),
  [System.Drawing.PointF]::new($centerX + $jawW * 0.40, $chinY - 82),
  [System.Drawing.PointF]::new($centerX + $faceW * 0.50 + $rightOffset, $cheekY),
  [System.Drawing.PointF]::new($centerX + $faceW * 0.46 + $rightOffset, $faceTop + 95),
  [System.Drawing.PointF]::new($centerX, $faceTop)
)
$faceBrush = [System.Drawing.SolidBrush]::new($skin)
$graphics.FillPath($faceBrush, $facePath)
$faceBrush.Dispose()
$facePen = New-Pen -Color ([System.Drawing.Color]::FromArgb(120, $skinShade)) -Width 4
$graphics.DrawPath($facePen, $facePath)
$facePen.Dispose()
$facePath.Dispose()

$shadowBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(38, $skinShade))
$graphics.FillEllipse($shadowBrush, $centerX - 145, $faceTop + 345, 290, 170)
$shadowBrush.Dispose()

$eyeY = $faceTop + 230
$eyeGap = 92
$eyeW = 72 * $eyeSizeTrait
$eyeH = 25 * (0.92 + $eyeSizeTrait * 0.08)
$slant = 16 * $eyeSlantTrait
$eyeWhite = [System.Drawing.SolidBrush]::new((New-Color 238 235 225))
$irisBrush = [System.Drawing.SolidBrush]::new((Scale-Color -Color $secondaryColor -Factor 0.55))
$linePen = New-Pen -Color $line -Width 5

foreach ($side in @(-1, 1)) {
  $cx = $centerX + $side * $eyeGap
  $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $path.AddClosedCurve(@(
    [System.Drawing.PointF]::new($cx - $eyeW / 2, $eyeY + $side * -$slant * 0.25),
    [System.Drawing.PointF]::new($cx, $eyeY - $eyeH / 2 - [Math]::Abs($slant) * 0.10),
    [System.Drawing.PointF]::new($cx + $eyeW / 2, $eyeY + $side * $slant * 0.25),
    [System.Drawing.PointF]::new($cx, $eyeY + $eyeH / 2)
  ), 0.55)
  $graphics.FillPath($eyeWhite, $path)
  $graphics.DrawPath($linePen, $path)
  $graphics.FillEllipse($irisBrush, $cx - 13, $eyeY - 13, 26, 26)
  $path.Dispose()

  $browPen = New-Pen -Color $hair -Width 8
  $browY = $eyeY - 58
  $graphics.DrawLine($browPen, $cx - 48, $browY + $side * -$browAngleTrait * 8, $cx + 48, $browY + $side * $browAngleTrait * 8)
  $browPen.Dispose()
}
$eyeWhite.Dispose()
$irisBrush.Dispose()
$linePen.Dispose()

$nosePen = New-Pen -Color (Scale-Color -Color $line -Factor 1.2 -Alpha 145) -Width 4
$noseTop = $faceTop + 275
$noseBottom = $noseTop + 135 * $noseLengthTrait
$noseSide = 22 * $noseWidthTrait
$graphics.DrawBezier($nosePen, $centerX + 8, $noseTop, $centerX - 6, $noseTop + 52, $centerX + 20, $noseBottom - 30, $centerX - 8, $noseBottom)
$graphics.DrawArc($nosePen, [System.Drawing.RectangleF]::new($centerX - $noseSide, $noseBottom - 18, $noseSide * 2, 28), 15, 150)
$nosePen.Dispose()

$mouthY = $faceTop + 445
$mouthW = 118 * $mouthWidthTrait
$mouthH = 26 * $mouthFullnessTrait
$mouthColor = if ($warmthTrait -gt 0.65) { New-Color 166 82 78 } else { New-Color 132 76 78 }
$mouthPen = New-Pen -Color $mouthColor -Width 7
$graphics.DrawBezier($mouthPen, $centerX - $mouthW / 2, $mouthY, $centerX - 30, $mouthY + $mouthH, $centerX + 30, $mouthY + $mouthH, $centerX + $mouthW / 2, $mouthY)
$graphics.DrawBezier($mouthPen, $centerX - $mouthW / 2 + 10, $mouthY + 8, $centerX - 20, $mouthY + $mouthH * 1.35, $centerX + 20, $mouthY + $mouthH * 1.35, $centerX + $mouthW / 2 - 10, $mouthY + 8)
$mouthPen.Dispose()

$accentPen = New-Pen -Color ([System.Drawing.Color]::FromArgb(155, $primary)) -Width 6
if ($target -eq "recent-connection") {
  for ($i = 0; $i -lt 9; $i++) {
    $x = 185 + $i * 82
    $graphics.DrawLine($accentPen, $x, 1040, $x + 44, 840)
  }
} else {
  for ($i = 0; $i -lt 5; $i++) {
    $rect = [System.Drawing.RectangleF]::new($centerX - 280 - $i * 28, 300 - $i * 28, 560 + $i * 56, 560 + $i * 56)
    $graphics.DrawArc($accentPen, $rect, 30 + $i * 11, 135)
  }
}
$accentPen.Dispose()

$borderPen = New-Pen -Color ([System.Drawing.Color]::FromArgb(110, $primary)) -Width 4
$graphics.DrawRectangle($borderPen, 44, 44, $Width - 88, $Height - 88)
$borderPen.Dispose()

$outPath = Join-Path $OutputDir $FileName
$bitmap.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)

$graphics.Dispose()
$bitmap.Dispose()

Write-Host "Rendered portrait: $outPath"
