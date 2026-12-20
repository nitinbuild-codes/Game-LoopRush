Add-Type -AssemblyName System.Drawing

$sourceDir = Join-Path (Get-Location) 'assets\covers'
$buildDirs = @(
  (Join-Path (Get-Location) 'dist\basic\assets\covers'),
  (Join-Path (Get-Location) 'dist\full\assets\covers')
)
New-Item -ItemType Directory -Force -Path $sourceDir | Out-Null
foreach ($dir in $buildDirs) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }

$fontPath = 'C:\Windows\Fonts\ariblk.ttf'
if (-not (Test-Path -LiteralPath $fontPath)) { $fontPath = 'C:\Windows\Fonts\arialbd.ttf' }

function New-Point([double]$x, [double]$y, [int]$w, [int]$h) {
  return [System.Drawing.PointF]::new([single]($x * $w), [single]($y * $h))
}

function New-ScaledPen([int]$a, [int]$r, [int]$g, [int]$b, [double]$width, [double]$scale) {
  $pen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb($a, $r, $g, $b), [single]($width * $scale))
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  return $pen
}

function Draw-Region($g, [int]$w, [int]$h, $coords, [int]$r, [int]$green, [int]$b, [double]$scale) {
  $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $points = [System.Collections.Generic.List[System.Drawing.PointF]]::new()
  foreach ($pair in $coords) { $points.Add((New-Point $pair[0] $pair[1] $w $h)) }
  $path.AddPolygon($points.ToArray())
  $fill = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(67, $r, $green, $b))
  $g.FillPath($fill, $path)
  $layers = @(@(20, 26), @(12, 50), @(6, 145), @(2.5, 245))
  foreach ($layer in $layers) {
    $pen = New-ScaledPen $layer[1] $r $green $b $layer[0] $scale
    $g.DrawPath($pen, $path)
    $pen.Dispose()
  }
  $fill.Dispose()
  $path.Dispose()
}

function Draw-Trail($g, [int]$w, [int]$h, $start, $control1, $control2, $end, [double]$scale) {
  $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $path.AddBezier((New-Point $start[0] $start[1] $w $h), (New-Point $control1[0] $control1[1] $w $h), (New-Point $control2[0] $control2[1] $w $h), (New-Point $end[0] $end[1] $w $h))
  foreach ($layer in @(@(26, 36), @(17, 70), @(9, 155), @(4.5, 250))) {
    $pen = New-ScaledPen $layer[1] 45 200 255 $layer[0] $scale
    $g.DrawPath($pen, $path)
    $pen.Dispose()
  }
  $path.Dispose()
}

function Draw-RoundedPilot($g, [int]$w, [int]$h, [double]$cx, [double]$cy, [double]$scale) {
  $x = [single]($cx * $w); $y = [single]($cy * $h)
  $s = [single](42 * $scale); $rad = [single](9 * $scale)
  foreach ($layer in @(@(2.3, 12), @(1.7, 22), @(1.2, 34))) {
    $glow = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb($layer[1], 45, 200, 255))
    $diameter = $s * $layer[0]
    $g.FillEllipse($glow, $x - $diameter / 2, $y - $diameter / 2, $diameter, $diameter)
    $glow.Dispose()
  }
  foreach ($r in @(70, 92, 115)) {
    $ring = New-ScaledPen 43 55 208 255 1.8 $scale
    $diameter = $r * $scale
    $g.DrawEllipse($ring, $x - $diameter / 2, $y - $diameter / 2, $diameter, $diameter)
    $ring.Dispose()
  }
  $rect = [System.Drawing.RectangleF]::new($x - $s / 2, $y - $s / 2, $s, $s)
  $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $d = 2 * $rad
  $path.AddArc($rect.X, $rect.Y, $d, $d, 180, 90)
  $path.AddArc($rect.Right - $d, $rect.Y, $d, $d, 270, 90)
  $path.AddArc($rect.Right - $d, $rect.Bottom - $d, $d, $d, 0, 90)
  $path.AddArc($rect.X, $rect.Bottom - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  $brush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 52, 202, 255))
  $outline = [System.Drawing.Pen]::new([System.Drawing.Color]::White, [single](4 * $scale))
  $g.FillPath($brush, $path); $g.DrawPath($outline, $path)
  $eye = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::White)
  $g.FillEllipse($eye, $x - $s * .19, $y - $s * .2, $s * .12, $s * .12)
  $eye.Dispose(); $outline.Dispose(); $brush.Dispose(); $path.Dispose()
}

function Draw-Boom($g, [int]$w, [int]$h, [double]$cx, [double]$cy, [double]$scale) {
  $x = [single]($cx * $w); $y = [single]($cy * $h); $rad = [single](29 * $scale)
  $halo = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(30, 255, 152, 50))
  $g.FillEllipse($halo, $x - 52 * $scale, $y - 52 * $scale, 104 * $scale, 104 * $scale)
  $halo.Dispose()
  $outer = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(100, 255, 180, 72), [single](2 * $scale))
  $g.DrawEllipse($outer, $x - 43 * $scale, $y - 43 * $scale, 86 * $scale, 86 * $scale); $outer.Dispose()
  $body = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 5, 12, 17))
  $outline = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(255, 194, 205, 208), [single](4 * $scale))
  $g.FillEllipse($body, $x - $rad, $y - $rad, 2 * $rad, 2 * $rad)
  $g.DrawEllipse($outline, $x - $rad, $y - $rad, 2 * $rad, 2 * $rad)
  $shine = New-ScaledPen 235 255 255 255 3 $scale
  $g.DrawArc($shine, $x - $rad * .68, $y - $rad * .72, $rad * 1.2, $rad * 1.45, 118, 85)
  $body.Dispose(); $outline.Dispose(); $shine.Dispose()
  $wick = New-ScaledPen 255 255 195 91 4 $scale
  $g.DrawBezier($wick,
    [System.Drawing.PointF]::new([single]($x + 8 * $scale), [single]($y - 22 * $scale)),
    [System.Drawing.PointF]::new([single]($x + 18 * $scale), [single]($y - 35 * $scale)),
    [System.Drawing.PointF]::new([single]($x + 31 * $scale), [single]($y - 24 * $scale)),
    [System.Drawing.PointF]::new([single]($x + 35 * $scale), [single]($y - 29 * $scale)))
  $wick.Dispose()
  $starPoints = [System.Collections.Generic.List[System.Drawing.PointF]]::new()
  for ($i = 0; $i -lt 10; $i++) {
    $angle = (-90 + 36 * $i) * [Math]::PI / 180
    $rr = if ($i % 2 -eq 0) { 21 * $scale } else { 10 * $scale }
    $starPoints.Add([System.Drawing.PointF]::new([single]($x + 35 * $scale + [Math]::Cos($angle) * $rr), [single]($y - 29 * $scale + [Math]::Sin($angle) * $rr)))
  }
  $star = [System.Drawing.Drawing2D.GraphicsPath]::new(); $star.AddPolygon($starPoints.ToArray())
  $starFill = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 255, 218, 35))
  $starLine = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(255, 33, 32, 28), [single](2 * $scale))
  $g.FillPath($starFill, $star); $g.DrawPath($starLine, $star)
  $star.Dispose(); $starFill.Dispose(); $starLine.Dispose()
}

function Draw-Scene([string]$name, [int]$w, [int]$h, [string]$outPath) {
  $bmp = [System.Drawing.Bitmap]::new($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $scale = [Math]::Min($w / 1000.0, $h / 800.0)

  $rect = [System.Drawing.Rectangle]::new(0, 0, $w, $h)
  $bg = [System.Drawing.Drawing2D.LinearGradientBrush]::new($rect, [System.Drawing.Color]::FromArgb(255, 5, 20, 25), [System.Drawing.Color]::FromArgb(255, 14, 49, 50), 38)
  $g.FillRectangle($bg, $rect); $bg.Dispose()
  $spacing = [Math]::Max(27, [int](34 * $scale))
  $dotBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(68, 100, 190, 194))
  for ($x = 12; $x -lt $w; $x += $spacing) {
    for ($y = 12; $y -lt ($h * .73); $y += $spacing) {
      $g.FillEllipse($dotBrush, $x, $y, [single](4.2 * $scale), [single](4.2 * $scale))
    }
  }
  $dotBrush.Dispose()

  if ($name -eq 'landscape') {
    $regions = @(
      @{ c = @(@(-.08,.33),@(.04,.27),@(.19,.31),@(.26,.41),@(.29,.54),@(.23,.65),@(.06,.70),@(-.08,.63)); rgb = @(43,184,233) },
      @{ c = @(@(.72,.10),@(.88,.08),@(1.06,.16),@(.99,.33),@(.91,.41),@(.75,.36),@(.67,.23)); rgb = @(255,112,99) },
      @{ c = @(@(.78,.49),@(.90,.45),@(1.07,.51),@(1.05,.68),@(.82,.70),@(.73,.60)); rgb = @(112,204,77) }
    )
    $trail = @(@(.15,.53),@(.33,.55),@(.36,.43),@(.48,.43)); $player = @(.49,.43); $boom = @(.67,.29)
  } elseif ($name -eq 'portrait') {
    $regions = @(
      @{ c = @(@(-.08,.43),@(.10,.37),@(.29,.40),@(.42,.50),@(.48,.64),@(.32,.71),@(.05,.72),@(-.08,.66)); rgb = @(43,184,233) },
      @{ c = @(@(.66,.16),@(.84,.13),@(1.08,.20),@(1.06,.39),@(.95,.46),@(.74,.41),@(.60,.29)); rgb = @(255,112,99) },
      @{ c = @(@(.78,.52),@(.91,.48),@(1.08,.54),@(1.06,.70),@(.78,.72),@(.69,.62)); rgb = @(112,204,77) }
    )
    $trail = @(@(.18,.60),@(.35,.63),@(.40,.52),@(.51,.51)); $player = @(.52,.51); $boom = @(.48,.31)
  } else {
    $regions = @(
      @{ c = @(@(-.10,.34),@(.10,.28),@(.29,.32),@(.38,.43),@(.41,.57),@(.31,.67),@(.06,.69),@(-.10,.61)); rgb = @(43,184,233) },
      @{ c = @(@(.68,.10),@(.86,.08),@(1.07,.16),@(1.05,.35),@(.94,.42),@(.73,.37),@(.62,.23)); rgb = @(255,112,99) },
      @{ c = @(@(.77,.49),@(.90,.45),@(1.08,.52),@(1.05,.68),@(.79,.70),@(.68,.59)); rgb = @(112,204,77) }
    )
    $trail = @(@(.15,.55),@(.34,.57),@(.38,.47),@(.50,.47)); $player = @(.51,.47); $boom = @(.67,.29)
  }

  foreach ($region in $regions) { Draw-Region $g $w $h $region.c $region.rgb[0] $region.rgb[1] $region.rgb[2] $scale }
  Draw-Trail $g $w $h $trail[0] $trail[1] $trail[2] $trail[3] $scale
  Draw-RoundedPilot $g $w $h $player[0] $player[1] $scale
  Draw-Boom $g $w $h $boom[0] $boom[1] $scale

  $fadeRect = [System.Drawing.RectangleF]::new(0, [single]($h * .67), $w, [single]($h * .33))
  $fade = [System.Drawing.Drawing2D.LinearGradientBrush]::new($fadeRect, [System.Drawing.Color]::FromArgb(0, 4, 16, 20), [System.Drawing.Color]::FromArgb(238, 4, 16, 20), 90)
  $g.FillRectangle($fade, $fadeRect); $fade.Dispose()
  $titleSize = [single]($h * .105)
  $titleFont = [System.Drawing.Font]::new('Arial Black', $titleSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $fmt = [System.Drawing.StringFormat]::new(); $fmt.Alignment = [System.Drawing.StringAlignment]::Center; $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
  $lineHeight = [single]($h * .125)
  $y1 = if ($name -eq 'landscape') { $h * .735 } else { $h * .755 }
  $title1 = [System.Drawing.RectangleF]::new(0, [single]$y1, $w, $lineHeight)
  $title2 = [System.Drawing.RectangleF]::new(0, [single]($y1 + $lineHeight * .83), $w, $lineHeight)
  $shadow = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(210, 0, 7, 12))
  $white = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 244, 251, 255))
  $gold = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 255, 210, 31))
  $shadow1 = $title1; $shadow1.Y += 6 * $scale
  $shadow2 = $title2; $shadow2.Y += 6 * $scale
  $g.DrawString('LOOP', $titleFont, $shadow, $shadow1, $fmt)
  $g.DrawString('RUSH', $titleFont, $shadow, $shadow2, $fmt)
  $g.DrawString('LOOP', $titleFont, $white, $title1, $fmt)
  $g.DrawString('RUSH', $titleFont, $gold, $title2, $fmt)

  $white.Dispose(); $gold.Dispose(); $shadow.Dispose(); $titleFont.Dispose(); $fmt.Dispose(); $g.Dispose()
  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

$covers = @(
  @{ name = 'landscape'; w = 1920; h = 1080 },
  @{ name = 'portrait';  w = 800;  h = 1200 },
  @{ name = 'square';    w = 800;  h = 800 }
)
foreach ($cover in $covers) {
  $fileName = "$($cover.name).png"
  $sourcePath = Join-Path $sourceDir $fileName
  Draw-Scene $cover.name $cover.w $cover.h $sourcePath
  foreach ($dir in $buildDirs) { Copy-Item -LiteralPath $sourcePath -Destination (Join-Path $dir $fileName) -Force }
  Write-Output "$fileName — $($cover.w)x$($cover.h)"
}
