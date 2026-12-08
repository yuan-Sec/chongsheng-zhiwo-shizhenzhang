# Linjiang Civic Sim - Windows desktop (Electron) build script. No Gradle/Rust needed.
# Usage: powershell -ExecutionPolicy Bypass -File desktop\build-desktop.ps1 -ElectronRoot <extracted-electron-dir>
# Produces a SteamPipe-ready folder: dist\LinjiangCivicSim-win32-x64\ with LinjiangCivicSim.exe
# NOTE: keep this file ASCII-only (Windows PowerShell 5.1 reads BOM-less .ps1 as ANSI).
param(
  [Parameter(Mandatory=$true)][string]$ElectronRoot,
  [string]$OutDir = ""
)
$ErrorActionPreference = 'Continue'
$proj = Split-Path -Parent $PSScriptRoot
if (-not $OutDir) { $OutDir = Join-Path $proj 'dist\LinjiangCivicSim-win32-x64' }
if (-not (Test-Path "$ElectronRoot\electron.exe")) { "ELECTRON_MISSING=$ElectronRoot"; exit 1 }
$work = Join-Path $proj '.temp\desktop-build'
$app = Join-Path $work 'app'
New-Item -ItemType Directory -Force -Path $app | Out-Null
Remove-Item "$app\*" -Recurse -Force -ErrorAction SilentlyContinue
Get-ChildItem $proj -File | Where-Object { $_.Extension -in '.html','.js','.css' } | ForEach-Object { Copy-Item $_.FullName $app -Force }
if (Test-Path "$proj\assets") { Copy-Item "$proj\assets" $app -Recurse -Force }
Copy-Item "$PSScriptRoot\main.js" $app -Force
Copy-Item "$PSScriptRoot\package.json" $app -Force
if (Test-Path $OutDir) { Remove-Item $OutDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
Copy-Item "$ElectronRoot\*" $OutDir -Recurse -Force
$appDst = Join-Path $OutDir 'resources\app'
New-Item -ItemType Directory -Force -Path $appDst | Out-Null
Copy-Item "$app\*" $appDst -Recurse -Force
Rename-Item (Join-Path $OutDir 'electron.exe') 'LinjiangCivicSim.exe' -Force
"DESKTOP_OK=$OutDir"
exit 0