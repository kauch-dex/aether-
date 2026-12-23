$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$app = Join-Path $root 'releases/windows/win-unpacked'
$output = Join-Path $root 'releases/windows/Aether Weather Setup.exe'
$zip = Join-Path $root 'releases/windows/app.zip'
New-Item -ItemType Directory -Force (Split-Path $zip -Parent) | Out-Null
Add-Type -AssemblyName System.IO.Compression.FileSystem
if (Test-Path $zip) { Remove-Item -LiteralPath $zip }
[System.IO.Compression.ZipFile]::CreateFromDirectory($app, $zip, [System.IO.Compression.CompressionLevel]::Optimal, $false)
$compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
& $compiler /nologo /target:winexe "/out:$output" "/win32icon:$root/build/icon.ico" "/resource:$zip,app.zip" /reference:System.Windows.Forms.dll /reference:System.IO.Compression.dll (Join-Path $root 'desktop/installer.cs')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
