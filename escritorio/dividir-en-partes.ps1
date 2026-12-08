# Divide el .exe portable en partes de 20 MB y crea UNIR-PORTABLE.bat
param(
  [Parameter(Mandatory=$true)][string]$Exe,
  [Parameter(Mandatory=$true)][string]$Salida
)
$ErrorActionPreference = 'Stop'
$tam = 20971520   # 20 MB exactos (igual que las partes anteriores)

if (-not (Test-Path $Exe)) { throw "No existe el archivo: $Exe" }
New-Item -ItemType Directory -Force -Path $Salida | Out-Null
Get-ChildItem -Path $Salida -Filter 'Portable-*.parte' -ErrorAction SilentlyContinue | Remove-Item -Force

$nombreExe = [System.IO.Path]::GetFileName($Exe)
$buf = New-Object byte[] $tam
$entrada = [System.IO.File]::OpenRead($Exe)
$partes = @()
$i = 0
try {
  while ($true) {
    # llenar el buffer completo (o hasta el final del archivo)
    $leido = 0
    while ($leido -lt $tam) {
      $r = $entrada.Read($buf, $leido, $tam - $leido)
      if ($r -le 0) { break }
      $leido += $r
    }
    if ($leido -le 0) { break }
    $nombre = 'Portable-{0:D2}.parte' -f $i
    $ruta = Join-Path $Salida $nombre
    $fs = [System.IO.File]::Create($ruta)
    try { $fs.Write($buf, 0, $leido) } finally { $fs.Dispose() }
    $partes += $nombre
    Write-Host ("  {0}  {1:N1} MB" -f $nombre, ($leido / 1MB))
    $i++
    if ($leido -lt $tam) { break }
  }
} finally { $entrada.Dispose() }

$hash = (Get-FileHash -Algorithm SHA256 -Path $Exe).Hash.ToLower()
$lista = ($partes -join ' + ')
$lineas = @(
  '@echo off',
  'chcp 65001 >nul',
  "copy /b $lista $nombreExe",
  "echo Listo: $nombreExe",
  'echo.',
  'echo Para comprobar que quedo bien unido, este numero debe coincidir:',
  "certutil -hashfile $nombreExe SHA256",
  "echo Esperado: $hash",
  'pause'
)
Set-Content -Path (Join-Path $Salida 'UNIR-PORTABLE.bat') -Value $lineas -Encoding ASCII
Set-Content -Path (Join-Path $Salida 'SHA256.txt') -Value "$hash  $nombreExe" -Encoding ASCII
Write-Host ""
Write-Host "Partes: $($partes.Count)   SHA256: $hash"
