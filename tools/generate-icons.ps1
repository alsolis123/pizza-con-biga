# Iconos originales dibujados con primitivas vectoriales de .NET. Sin descargas ni paquetes.
Add-Type -AssemblyName System.Drawing
$iconDirectory = Join-Path $PSScriptRoot '..\icons'
[System.IO.Directory]::CreateDirectory($iconDirectory) | Out-Null
function New-PizzaIcon([int]$size, [string]$name, [bool]$maskable = $false) {
    $bitmap = New-Object System.Drawing.Bitmap($size, $size)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.Clear([System.Drawing.ColorTranslator]::FromHtml('#a63d28'))
    $scale = $size / 512.0
    $graphics.ScaleTransform($scale, $scale)
    # El contenido esencial del icono maskable queda dentro del círculo seguro del 80%.
    if ($maskable) { $graphics.TranslateTransform(51.2, 51.2); $graphics.ScaleTransform(0.8, 0.8) }
    function Fill-Oval([string]$color, [single]$x, [single]$y, [single]$w, [single]$h) {
        $brush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($color))
        $graphics.FillEllipse($brush, $x, $y, $w, $h)
        $brush.Dispose()
    }
    Fill-Oval '#782b1d' 61 72 398 398
    Fill-Oval '#fff8e6' 57 53 398 398
    Fill-Oval '#d89c4b' 79 76 354 352
    Fill-Oval '#f2c67b' 96 94 320 314
    Fill-Oval '#bd432b' 113 111 284 280
    Fill-Oval '#cf5133' 128 126 254 250
    foreach ($spot in @(@(160,108,24,14),@(336,114,16,12),@(412,228,12,28),@(306,400,22,10),@(105,296,12,24),@(210,407,14,8),@(98,214,10,10),@(377,152,10,10))) { Fill-Oval '#804326' $spot[0] $spot[1] $spot[2] $spot[3] }
    foreach ($cheese in @(@(167,149,68,61),@(287,151,65,62),@(145,243,68,62),@(234,223,58,55),@(303,265,65,59),@(215,318,65,49))) { Fill-Oval '#fff3d2' $cheese[0] $cheese[1] $cheese[2] $cheese[3] }
    function Fill-Leaf([single]$x, [single]$y, [single]$angle) {
        $state = $graphics.Save()
        $graphics.TranslateTransform($x, $y)
        $graphics.RotateTransform($angle)
        $path = New-Object System.Drawing.Drawing2D.GraphicsPath
        $path.AddBezier([single]0,[single]0,[single]-36,[single]-18,[single]-29,[single]-50,[single]0,[single]-68)
        $path.AddBezier([single]0,[single]-68,[single]29,[single]-50,[single]36,[single]-18,[single]0,[single]0)
        $brush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#53683b'))
        $graphics.FillPath($brush, $path)
        $pen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml('#84935a'), 3)
        $graphics.DrawLine($pen, [single]0, [single]-6, [single]0, [single]-55)
        $path.Dispose(); $brush.Dispose(); $pen.Dispose()
        $graphics.Restore($state)
    }
    Fill-Leaf 245 219 -32
    Fill-Leaf 258 224 48
    Fill-Leaf 271 298 192
    foreach ($spot in @(@(271,140,8,8),@(142,212,8,8),@(301,349,8,8),@(352,232,8,8),@(216,296,6,6))) { Fill-Oval '#8d3021' $spot[0] $spot[1] $spot[2] $spot[3] }
    $bitmap.Save((Join-Path $iconDirectory $name), [System.Drawing.Imaging.ImageFormat]::Png)
    $graphics.Dispose(); $bitmap.Dispose()
}
New-PizzaIcon 192 'icon-192.png'
New-PizzaIcon 512 'icon-512.png'
New-PizzaIcon 512 'icon-maskable-512.png' $true
New-PizzaIcon 180 'apple-touch-icon.png'
Write-Output 'Iconos PNG generados: 192, 512, maskable 512 y Apple 180 px.'
