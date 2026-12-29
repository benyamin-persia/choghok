param([string]$Sample)
$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot/..
try {
$samplePath=(Resolve-Path $Sample).Path
Expand-Archive release/Choghok-Portable-x64.zip deps/devices -Force
Set-Location deps/devices
& "$env:windir/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /codepage:65001 /platform:x64 /target:winexe /out:Devices.exe /r:NAudio.dll,Microsoft.Web.WebView2.Core.dll ..\..\tests\Devices.cs
if($LASTEXITCODE){throw "compile"}
Start-Process -FilePath (Resolve-Path Devices.exe) -ArgumentList ('"'+$samplePath+'"') -PassThru | Select-Object Id
} finally { Pop-Location }
