# Test the actual installer against a packaged build and an ephemeral test signer.
$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
$root=New-Item -Type Directory -Path "deps/update-test-$([Guid]::NewGuid().ToString('N'))"
$stage=New-Item -Type Directory -Path "$root/.choghok-update"
$csc="$env:windir/Microsoft.NET/Framework64/v4.0.30319/csc.exe"
$rsa=[Security.Cryptography.RSA]::Create(2048)
$modulus=[Convert]::ToBase64String($rsa.ExportParameters($false).Modulus)
"class UpdatePublicKey { public const string Modulus = `"$modulus`"; }" | Set-Content "$root\Key.cs" -Encoding ascii
& $csc /nologo /platform:x64 /target:winexe /define:UPDATE_FIXTURE "/out:$stage/Apply.exe" /r:System.IO.Compression.dll,System.Web.Extensions.dll packaging\Apply.cs packaging\PackageFiles.cs UpdateManifest.cs "$root\Key.cs"
if($LASTEXITCODE){throw 'Test helper build failed'}
'class Old { static void Main() {} }' | Set-Content "$root\Old.cs" -Encoding ascii
& $csc /nologo "/out:$root/Choghok.exe" "$root\Old.cs"
if($LASTEXITCODE){throw 'Old app build failed'}
Copy-Item "$root/Choghok.exe" "$root/Old.exe"
$version=[Reflection.AssemblyName]::GetAssemblyName((Resolve-Path deps/package/Choghok.exe)).Version.ToString(3)
$zip=Get-Item release/Choghok-Portable-x64.zip
$size=$zip.Length
$hash=(Get-FileHash $zip).Hash.ToLowerInvariant()
$message=[Text.Encoding]::ASCII.GetBytes("Choghok-Windows-x64`n$version`n$size`n$hash")
$sig=[Convert]::ToBase64String($rsa.SignData($message,[Security.Cryptography.HashAlgorithmName]::SHA256,[Security.Cryptography.RSASignaturePadding]::Pkcs1))
$rsa.Dispose()
$manifest=@{android=@{version="9.9"};windows=@{version=$version;size=$size;sha256=$hash;signature=$sig}} | ConvertTo-Json
function Invoke-UpdateFixture([bool]$expectSuccess){
    $process=Start-Process -FilePath "$stage/Apply.exe" -WindowStyle Hidden -ArgumentList '2147483647' -Wait -PassThru
    if(($process.ExitCode -eq 0) -ne $expectSuccess){throw "Unexpected installer exit $($process.ExitCode)"}
}
try {
    New-Item -Type Directory -Path "$root/Data/models" -Force | Out-Null
    'saved' | Set-Content "$root/Data/models/existing.pack"
    'previous' | Set-Content "$root/README.md"
    Copy-Item $zip "$stage/package.zip"
    $manifest.Replace($hash,('0'*64)) | Set-Content "$stage/release.json"
    Invoke-UpdateFixture $false
    $manifest | Set-Content "$stage/release.json"
    'broken' | Set-Content "$stage/package.zip"
    Invoke-UpdateFixture $false
    Copy-Item $zip "$stage/package.zip" -Force
    $locked=[IO.File]::Open("$root/Choghok.exe",'Open','Read','Read')
    try { Invoke-UpdateFixture $false } finally { $locked.Dispose() }
    if((Get-Content "$root/README.md") -ne 'previous' -or (Test-Path "$root/ui/index.html") -or (Test-Path "$root/ui/studio/scene.js")){throw 'Rollback failed'}
    Invoke-UpdateFixture $true
    if(Test-Path "$root/portable.flag"){throw 'Installer switched to portable mode'}
    if((Get-Content "$root/Data/models/existing.pack") -ne 'saved'){throw 'Data modified'}
    if((Get-FileHash "$root/Choghok.exe").Hash -ne (Get-FileHash deps/package/Choghok.exe).Hash){throw 'App mismatch'}
    foreach($asset in Get-Content -LiteralPath packaging/StudioFiles.txt){
        if((Get-FileHash "$root/ui/studio/$asset").Hash -ne (Get-FileHash "deps/package/ui/studio/$asset").Hash){throw "Studio update failed: $asset"}
    }
    Copy-Item $zip "$stage/package.zip"
    $manifest | Set-Content "$stage/release.json"
    Invoke-UpdateFixture $false
    'portable' | Set-Content "$root/portable.flag"
    Copy-Item "$root/Old.exe" "$root/Choghok.exe" -Force
    Invoke-UpdateFixture $true
    if((Get-Content "$root/portable.flag") -ne 'portable' -or (Get-Content "$root/Data/models/existing.pack") -ne 'saved'){throw 'Portable data modified'}
    Write-Output 'Windows signature, checksum, rollback, upgrade and replay tests passed.'
} finally {
    $deps=(Resolve-Path 'deps').Path
    if($root.Parent.FullName -eq $deps -and $root.Name -match '^update-test-[0-9a-f]{32}$'){
        Remove-Item -LiteralPath $root.FullName -Recurse -Force
    }
}
