$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
./build.ps1 -OutputDir deps/package
New-Item -Force -ItemType Directory release | Out-Null
$items=@('deps/package/ui','deps/package/LICENSE','deps/package/README.md','deps/package/Choghok.exe','deps/package/Choghok.Update.exe','deps/package/Microsoft.Web.WebView2.Core.dll','deps/package/Microsoft.Web.WebView2.WinForms.dll','deps/package/WebView2Loader.dll','deps/package/NAudio.dll')
Compress-Archive -Path $items -DestinationPath deps/payload.zip -Force
& "$env:windir/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /codepage:65001 /platform:x64 /target:winexe /win32icon:bird.ico /out:release/Choghok-Setup-x64.exe /resource:bird.ico,bird /resource:ui/vazir.ttf,vazir /resource:deps/payload.zip,payload /r:System.IO.Compression.dll packaging\Setup.cs packaging\PackageFiles.cs Shortcut.cs Version.cs
if($LASTEXITCODE){throw 'Setup compile failed'}
$check=Start-Process -FilePath (Resolve-Path release/Choghok-Setup-x64.exe) -ArgumentList '--verify' -WindowStyle Hidden -Wait -PassThru
if($check.ExitCode){throw 'Embedded archive failed verification'}
Set-Content deps/portable.flag 'Store settings and models beside the app'
Compress-Archive -Path ($items+'deps/portable.flag') -DestinationPath release/Choghok-Portable-x64.zip -Force
Get-FileHash release/Choghok-* | ForEach-Object { $_.Hash+'  '+(Split-Path $_.Path -Leaf) } | Set-Content release/SHA256.txt
