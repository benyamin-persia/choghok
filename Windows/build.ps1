param([string]$OutputDir="dist")
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
New-Item -Force -ItemType Directory deps,$OutputDir | Out-Null
function Get-PackageFiles($name,$v,$checksum){
 if(!(Test-Path "deps/$name")){
 curl.exe -fSL --retry 3 "https://api.nuget.org/v3-flatcontainer/$name/$v/$name.$v.nupkg" -o "deps/$name.zip"
 if($LASTEXITCODE){throw $name}
 if((Get-FileHash "deps/$name.zip").Hash -ne $checksum){throw "Unexpected package hash for $name"}
 Expand-Archive "deps/$name.zip" "deps/$name"
 }
}
Get-PackageFiles microsoft.web.webview2 1.0.3537.50 5EA526BBD728ADDA0DA4D31219267E96460494A427E4894C4E09D9F320F4B9AA
Get-PackageFiles naudio 1.10.0 E4A80EED41DAD794695F9C114432DE4667D20BDFA80825AA94D159708CF29217
$wv='deps/microsoft.web.webview2'
Copy-Item "$wv/lib/net462/Microsoft.Web.WebView2.*.dll","$wv/runtimes/win-x64/native/WebView2Loader.dll","deps/naudio/lib/net35/NAudio.dll" $OutputDir
Copy-Item ui $OutputDir -Recurse -Force
# Preserve relative imports while keeping the web app and its models out of
# the Windows package. The same list is the WebView's nested resource policy.
foreach ($asset in Get-Content -LiteralPath packaging/StudioFiles.txt) {
    if ($asset -cnotmatch '^(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_.-]+\.(js|mp3|woff2|svg)$') {throw "Invalid studio path: $asset"}
    $target = Join-Path $OutputDir "ui/studio/$asset"
    New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null
    Copy-Item -LiteralPath "../docs/$asset" -Destination $target -Force
}
Copy-Item -LiteralPath ../docs/vendor/three/LICENSE -Destination "$OutputDir/ui/licenses/Three.txt" -Force
Copy-Item -LiteralPath ../docs/webapp/samim-LICENSE.txt,../docs/webapp/caveat-OFL.txt -Destination "$OutputDir/ui/licenses" -Force
Copy-Item LICENSE,README.md $OutputDir -Force
$refs=Get-ChildItem $OutputDir/*.dll -Exclude WebView2Loader.dll,*Wpf* | ForEach-Object {"/r:"+$_.FullName}
& "$env:windir/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /codepage:65001 /platform:x64 /target:winexe /win32icon:bird.ico /resource:bird.ico,bird /resource:packaging/StudioFiles.txt,studio "/out:$OutputDir/Choghok.exe" /r:System.Web.Extensions.dll,System.IO.Compression.dll,System.Net.Http.dll,System.Xml.Linq.dll /r:System.Runtime.dll,System.Runtime.WindowsRuntime.dll,System.Runtime.InteropServices.WindowsRuntime.dll /r:"$env:windir/System32/WinMetadata/Windows.ApplicationModel.winmd" /r:"$env:windir/System32/WinMetadata/Windows.Foundation.winmd" /r:"$env:windir/System32/WinMetadata/Windows.Storage.winmd" $refs *.cs
if($LASTEXITCODE){throw 'Build failed'}
& "$env:windir/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /codepage:65001 /platform:x64 /target:winexe "/out:$OutputDir/Choghok.Update.exe" /r:System.IO.Compression.dll,System.Web.Extensions.dll packaging\Apply.cs packaging\PackageFiles.cs UpdateManifest.cs UpdatePublicKey.cs
if($LASTEXITCODE){throw 'Updater build failed'}
