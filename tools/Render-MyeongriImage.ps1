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

function Convert-Color {
  param([int]$R, [int]$G, [int]$B, [int]$A = 255)
  return [System.Drawing.Color]::FromArgb($A, $R, $G, $B)
}

function Get-DarkColor {
  param([System.Drawing.Color]$Color, [double]$Factor)
  return [System.Drawing.Color]::FromArgb(
    $Color.A,
    [int]($Color.R * $Factor),
    [int]($Color.G * $Factor),
    [int]($Color.B * $Factor)
  )
}

function New-Pen {
  param([System.Drawing.Color]$Color, [float]$Width)
  $pen = [System.Drawing.Pen]::new($Color, $Width)
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  return $pen
}

function Get-ElementProfile {
  param($Data)

  $profileObject = Get-JsonProperty -Object $Data -Name "element_profile"
  $profile = [ordered]@{
    wood = 20.0
    fire = 20.0
    earth = 20.0
    metal = 20.0
    water = 20.0
  }

  if ($null -ne $profileObject) {
    foreach ($key in @("wood", "fire", "earth", "metal", "water")) {
      $value = Get-JsonProperty -Object $profileObject -Name $key -Default $profile[$key]
      $profile[$key] = [double]$value
    }
  }

  $sum = 0.0
  foreach ($value in $profile.Values) {
    $sum += [double]$value
  }

  if ($sum -le 0) {
    foreach ($key in @("wood", "fire", "earth", "metal", "water")) {
      $profile[$key] = 20.0
    }
    return $profile
  }

  foreach ($key in @("wood", "fire", "earth", "metal", "water")) {
    $profile[$key] = [Math]::Round(([double]$profile[$key] / $sum) * 100, 2)
  }
  return $profile
}

function Draw-Water {
  param($Graphics, $CenterX, $CenterY, $Color)
  for ($i = 0; $i -lt 7; $i++) {
    $y = $CenterY + 250 + ($i * 28)
    $pen = New-Pen -Color ([System.Drawing.Color]::FromArgb(115, $Color)) -Width (6 + $i)
    $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $path.AddBezier(140, $y, 310, $y - 90, 480, $y + 90, 650, $y)
    $path.AddBezier(650, $y, 760, $y - 60, 850, $y + 40, 910, $y - 10)
    $Graphics.DrawPath($pen, $path)
    $path.Dispose()
    $pen.Dispose()
  }
}

function Draw-Fire {
  param($Graphics, $CenterX, $CenterY, $Color)
  for ($i = 0; $i -lt 9; $i++) {
    $angle = (-80 + ($i * 20)) * [Math]::PI / 180
    $r1 = 160
    $r2 = 360 + (($i % 3) * 40)
    $points = @(
      [System.Drawing.PointF]::new($CenterX + [Math]::Cos($angle - 0.07) * $r1, $CenterY + [Math]::Sin($angle - 0.07) * $r1),
      [System.Drawing.PointF]::new($CenterX + [Math]::Cos($angle) * $r2, $CenterY + [Math]::Sin($angle) * $r2),
      [System.Drawing.PointF]::new($CenterX + [Math]::Cos($angle + 0.07) * $r1, $CenterY + [Math]::Sin($angle + 0.07) * $r1)
    )
    $brush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(72, $Color))
    $Graphics.FillPolygon($brush, $points)
    $brush.Dispose()
  }
}

function Draw-Wood {
  param($Graphics, $CenterX, $CenterY, $Color)
  for ($i = 0; $i -lt 11; $i++) {
    $x = 180 + ($i * 68)
    $pen = New-Pen -Color ([System.Drawing.Color]::FromArgb(105, $Color)) -Width 7
    $Graphics.DrawLine($pen, $x, 1060, $x + (($i % 3) - 1) * 20, 410)
    $Graphics.DrawLine($pen, $x, 750, $x - 70, 640)
    $Graphics.DrawLine($pen, $x, 680, $x + 70, 560)
    $pen.Dispose()
  }
}

function Draw-Earth {
  param($Graphics, $CenterX, $CenterY, $Color)
  for ($i = 0; $i -lt 8; $i++) {
    $y = 1110 + ($i * 34)
    $height = 28
    $left = 120 + ($i * 28)
    $width = 780 - ($i * 56)
    $brush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(70, $Color))
    $Graphics.FillRectangle($brush, $left, $y, $width, $height)
    $brush.Dispose()
  }
}

function Draw-Metal {
  param($Graphics, $CenterX, $CenterY, $Color)
  for ($i = 0; $i -lt 6; $i++) {
    $size = 260 + ($i * 82)
    $rect = [System.Drawing.RectangleF]::new($CenterX - ($size / 2), $CenterY - ($size / 2), $size, $size)
    $pen = New-Pen -Color ([System.Drawing.Color]::FromArgb(92 - ($i * 7), $Color)) -Width (7 - ($i * 0.5))
    $Graphics.DrawArc($pen, $rect, -40 + ($i * 23), 250)
    $pen.Dispose()
  }
}

$data = Get-Content -LiteralPath $InputJson -Raw -Encoding UTF8 | ConvertFrom-Json
if ([string]::IsNullOrWhiteSpace($OutputDir)) {
  $OutputDir = Split-Path -Parent $InputJson
}
New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

$profile = Get-ElementProfile -Data $data
$ranked = $profile.GetEnumerator() | Sort-Object -Property Value -Descending
$dominant = [string](Get-JsonProperty -Object $data -Name "dominant_element" -Default $ranked[0].Key)
$secondary = [string](Get-JsonProperty -Object $data -Name "secondary_element" -Default $ranked[1].Key)

$colors = @{
  wood = Convert-Color 63 150 113
  fire = Convert-Color 224 75 57
  earth = Convert-Color 181 137 76
  metal = Convert-Color 214 219 217
  water = Convert-Color 45 79 135
}

$bitmap = [System.Drawing.Bitmap]::new($Width, $Height)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

$dominantColor = $colors[$dominant]
$secondaryColor = $colors[$secondary]
$backgroundTop = Get-DarkColor -Color $dominantColor -Factor 0.24
$backgroundBottom = Convert-Color 12 13 17
$backgroundBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
  [System.Drawing.Rectangle]::new(0, 0, $Width, $Height),
  $backgroundTop,
  $backgroundBottom,
  [System.Drawing.Drawing2D.LinearGradientMode]::Vertical
)
$graphics.FillRectangle($backgroundBrush, 0, 0, $Width, $Height)
$backgroundBrush.Dispose()

$seedText = "{0}|{1}|{2}" -f `
  (Get-JsonProperty -Object $data -Name "name" -Default ""), `
  (Get-JsonProperty -Object $data -Name "birth_date" -Default ""), `
  (Get-JsonProperty -Object $data -Name "birth_time" -Default "")
$sha = [System.Security.Cryptography.SHA256]::Create()
$hash = $sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($seedText))
$seed = [BitConverter]::ToInt32($hash, 0)
$sha.Dispose()
$random = [System.Random]::new($seed)

for ($i = 0; $i -lt 520; $i++) {
  $alpha = $random.Next(8, 34)
  $gray = $random.Next(180, 255)
  $brush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb($alpha, $gray, $gray, $gray))
  $graphics.FillEllipse($brush, $random.Next(0, $Width), $random.Next(0, $Height), $random.Next(1, 4), $random.Next(1, 4))
  $brush.Dispose()
}

$centerX = $Width / 2
$centerY = 650

$glowBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(34, $secondaryColor))
$graphics.FillEllipse($glowBrush, $centerX - 350, $centerY - 350, 700, 700)
$glowBrush.Dispose()

$startAngle = -90.0
foreach ($element in @("wood", "fire", "earth", "metal", "water")) {
  $value = [double]$profile[$element]
  $sweep = [float](360.0 * ($value / 100.0))
  $color = $colors[$element]
  $alphaColor = [System.Drawing.Color]::FromArgb(210, $color)
  $pen = New-Pen -Color $alphaColor -Width ([float](18 + ($value * 0.42)))
  $diameter = 560
  $rect = [System.Drawing.RectangleF]::new($centerX - ($diameter / 2), $centerY - ($diameter / 2), $diameter, $diameter)
  $graphics.DrawArc($pen, $rect, [float]$startAngle, $sweep)
  $startAngle += $sweep
  $pen.Dispose()
}

Draw-Water -Graphics $graphics -CenterX $centerX -CenterY $centerY -Color $colors.water
Draw-Fire -Graphics $graphics -CenterX $centerX -CenterY $centerY -Color $colors.fire
Draw-Wood -Graphics $graphics -CenterX $centerX -CenterY $centerY -Color $colors.wood
Draw-Earth -Graphics $graphics -CenterX $centerX -CenterY $centerY -Color $colors.earth
Draw-Metal -Graphics $graphics -CenterX $centerX -CenterY $centerY -Color $colors.metal

$centerBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(185, (Get-DarkColor -Color $dominantColor -Factor 0.58)))
$graphics.FillEllipse($centerBrush, $centerX - 135, $centerY - 135, 270, 270)
$centerBrush.Dispose()

$innerPen = New-Pen -Color ([System.Drawing.Color]::FromArgb(230, $secondaryColor)) -Width 5
$graphics.DrawEllipse($innerPen, $centerX - 135, $centerY - 135, 270, 270)
$innerPen.Dispose()

$dotStartX = 322
$dotY = 1320
$index = 0
foreach ($element in @("wood", "fire", "earth", "metal", "water")) {
  $value = [double]$profile[$element]
  $radius = 16 + ($value * 0.35)
  $brush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(215, $colors[$element]))
  $graphics.FillEllipse($brush, $dotStartX + ($index * 95), $dotY, $radius, $radius)
  $brush.Dispose()
  $index++
}

$borderPen = New-Pen -Color ([System.Drawing.Color]::FromArgb(90, $secondaryColor)) -Width 4
$graphics.DrawRectangle($borderPen, 44, 44, $Width - 88, $Height - 88)
$borderPen.Dispose()

$outPath = Join-Path $OutputDir $FileName
$bitmap.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)

$graphics.Dispose()
$bitmap.Dispose()

Write-Host "Rendered image: $outPath"
