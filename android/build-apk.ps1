# Linjiang Civic Sim - Android APK build script (no Gradle / Android Studio needed)
# Usage: powershell -ExecutionPolicy Bypass -File android\build-apk.ps1 -ToolsRoot <toolchain-root>
# Toolchain layout: <root>\jdk\jdk-17*\bin, <root>\bt\android-14\{aapt2,aapt,d8,zipalign,apksigner}, <root>\plat\android-35\android.jar
# Uses a persistent debug keystore (android\debug.keystore) so rebuilds keep the same signature for in-place upgrades.
# NOTE: keep this file ASCII-only (Windows PowerShell 5.1 reads BOM-less .ps1 as ANSI).
param(
  [Parameter(Mandatory=$true)][string]$ToolsRoot,
  [string]$OutFile = ""
)
$ErrorActionPreference = 'Continue'
$proj = Split-Path -Parent $PSScriptRoot
if (-not $OutFile) { $OutFile = Join-Path $proj 'LinjiangCivicSim-7.1.0.apk' }
$jdk = (Get-ChildItem "$ToolsRoot\jdk" -Directory | Select-Object -First 1).FullName
$bt  = "$ToolsRoot\bt\android-14"
$jar = "$ToolsRoot\plat\android-35\android.jar"
foreach ($p in @("$jdk\bin\javac.exe","$bt\aapt2.exe","$bt\aapt.exe","$bt\zipalign.exe","$bt\lib\d8.jar","$bt\lib\apksigner.jar",$jar)) {
  if (-not (Test-Path $p)) { "BUILD_TOOLS_MISSING=$p"; exit 1 }
}
$work = Join-Path $proj '.temp\apk-build'
New-Item -ItemType Directory -Force -Path $work | Out-Null
$src = "$work\src"; $assets = "$work\assets"; $res = "$work\res"
foreach ($d in @($src,$assets,$res)) { New-Item -ItemType Directory -Force -Path $d | Out-Null }
Remove-Item "$assets\*" -Recurse -Force -ErrorAction SilentlyContinue
Get-ChildItem $proj -File | Where-Object { $_.Extension -in '.html','.js','.css' } | ForEach-Object { Copy-Item $_.FullName $assets -Force }
if (Test-Path "$proj\assets") { Copy-Item "$proj\assets" $assets -Recurse -Force }
New-Item -ItemType Directory -Force -Path "$res\drawable" | Out-Null
Copy-Item "$proj\assets\icon.png" "$res\drawable\icon.png" -Force
New-Item -ItemType Directory -Force -Path "$src\com\linjiang\civicsim" | Out-Null
Copy-Item "$PSScriptRoot\MainActivity.java" "$src\com\linjiang\civicsim\MainActivity.java" -Force
$gen = "$work\gen"; $obj = "$work\obj"; $dex = "$work\dex"
foreach ($d in @($gen,$obj,$dex)) { New-Item -ItemType Directory -Force -Path $d | Out-Null }
& "$jdk\bin\javac.exe" -encoding UTF-8 -source 8 -target 8 -bootclasspath $jar -d $obj (Get-ChildItem $src -Recurse -Filter *.java | ForEach-Object { $_.FullName })
if ($LASTEXITCODE -ne 0) { "JAVAC_FAIL=$LASTEXITCODE"; exit $LASTEXITCODE }
$classes = Get-ChildItem $obj -Recurse -Filter *.class | ForEach-Object { $_.FullName }
& "$jdk\bin\java.exe" -cp "$bt\lib\d8.jar" com.android.tools.r8.D8 --release --min-api 21 --lib $jar --output $dex $classes
if ($LASTEXITCODE -ne 0) { "D8_FAIL=$LASTEXITCODE"; exit $LASTEXITCODE }
& "$bt\aapt2.exe" compile --dir $res -o "$work\res.zip"
if ($LASTEXITCODE -ne 0) { "AAPT2_COMPILE_FAIL=$LASTEXITCODE"; exit $LASTEXITCODE }
& "$bt\aapt2.exe" link -o "$work\base.apk" -I $jar --manifest "$PSScriptRoot\AndroidManifest.xml" --auto-add-overlay "$work\res.zip"
if ($LASTEXITCODE -ne 0) { "AAPT2_LINK_FAIL=$LASTEXITCODE"; exit $LASTEXITCODE }
Copy-Item "$work\base.apk" "$work\unsigned.apk" -Force
Push-Location $assets
$names = Get-ChildItem -File -Recurse | ForEach-Object { $_.FullName.Substring($assets.Length+1).Replace('\','/') }
& "$bt\aapt.exe" add "$work\unsigned.apk" $names | Out-Null
$aaptAssets = $LASTEXITCODE
Pop-Location
if ($aaptAssets -ne 0) { "AAPT_ADD_ASSETS_FAIL=$aaptAssets"; exit $aaptAssets }
Push-Location $dex
& "$bt\aapt.exe" add "$work\unsigned.apk" classes.dex | Out-Null
$aaptDex = $LASTEXITCODE
Pop-Location
if ($aaptDex -ne 0) { "AAPT_ADD_DEX_FAIL=$aaptDex"; exit $aaptDex }
& "$bt\zipalign.exe" -f -p 4 "$work\unsigned.apk" "$work\aligned.apk"
if ($LASTEXITCODE -ne 0) { "ZIPALIGN_FAIL=$LASTEXITCODE"; exit $LASTEXITCODE }
$ks = "$PSScriptRoot\debug.keystore"
if (-not (Test-Path $ks)) {
  & "$jdk\bin\keytool.exe" -genkeypair -keystore $ks -storepass android -keypass android -alias androiddebugkey -dname "CN=Android Debug,O=Android,C=US" -keyalg RSA -keysize 2048 -validity 10000 | Out-Null
  if ($LASTEXITCODE -ne 0) { "KEYTOOL_FAIL=$LASTEXITCODE"; exit $LASTEXITCODE }
}
& "$jdk\bin\java.exe" -jar "$bt\lib\apksigner.jar" sign --ks $ks --ks-pass pass:android --key-pass pass:android --ks-key-alias androiddebugkey --out $OutFile "$work\aligned.apk"
if ($LASTEXITCODE -ne 0) { "SIGN_FAIL=$LASTEXITCODE"; exit $LASTEXITCODE }
& "$jdk\bin\java.exe" -jar "$bt\lib\apksigner.jar" verify $OutFile
if ($LASTEXITCODE -ne 0) { "VERIFY_FAIL=$LASTEXITCODE"; exit $LASTEXITCODE }
& "$bt\zipalign.exe" -c -p 4 $OutFile
if ($LASTEXITCODE -ne 0) { "ALIGN_CHECK_FAIL=$LASTEXITCODE"; exit $LASTEXITCODE }
"APK_OK=$OutFile size=$((Get-Item $OutFile).Length)"
exit 0