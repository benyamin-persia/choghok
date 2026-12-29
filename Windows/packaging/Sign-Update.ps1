# Run in PowerShell 7 after publishing one or both stable GitHub releases.
param(
    [ValidatePattern('^[0-9]+\.[0-9]+\.[0-9]+$')][string]$Version,
    [ValidatePattern('^[0-9]+\.[0-9]+(\.[0-9]+)?$')][string]$AndroidVersion
)
$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
if (!$Version -and !$AndroidVersion) { throw 'Specify -Version for Windows or -AndroidVersion for Android.' }
function Get-StableAsset([string]$Tag,[string]$Name) {
    $release=gh release view $Tag --repo ohmydevops/choghok --json tagName,assets,isDraft,isPrerelease | ConvertFrom-Json
    if ($LASTEXITCODE -or $release.isDraft -or $release.isPrerelease -or $release.tagName -ne $Tag) {
        throw "Choose a published stable release for $Tag."
    }
    $asset=$release.assets | Where-Object name -eq $Name
    if ($asset.state -ne 'uploaded' -or $asset.size -le 0 -or $asset.digest -cnotmatch '^sha256:[a-f0-9]{64}$') {
        throw "Missing release asset or digest for $Name."
    }
    return $asset
}
$path='../docs/updates.json'
$feed=if(Test-Path $path){Get-Content $path -Raw | ConvertFrom-Json -AsHashtable}else{[ordered]@{}}
if ($AndroidVersion) {
    $null=Get-StableAsset "v$AndroidVersion" "Choghok-$AndroidVersion.apk"
    $feed.android=[ordered]@{version=$AndroidVersion}
}
if ($Version) {
    $asset=Get-StableAsset "windows-v$Version" 'Choghok-Portable-x64.zip'
    $hash=$asset.digest.Substring(7)
    $size=[int]$asset.size
    $keyPath=Join-Path $env:LOCALAPPDATA 'ChoghokSigning/windows-update-v1.dpapi'
    $key=[Security.Cryptography.RSA]::Create()
    try {
        $raw=[Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($keyPath),$null,'CurrentUser')
        try { $used=0; $key.ImportRSAPrivateKey($raw,[ref]$used) } finally { [Array]::Clear($raw,0,$raw.Length) }
        $public=[Convert]::ToBase64String($key.ExportParameters($false).Modulus)
        if (!(Get-Content UpdatePublicKey.cs -Raw).Contains($public)) { throw 'Unexpected signing key.' }
        $message=[Text.Encoding]::ASCII.GetBytes("Choghok-Windows-x64`n$Version`n$size`n$hash")
        $signature=[Convert]::ToBase64String($key.SignData($message,[Security.Cryptography.HashAlgorithmName]::SHA256,[Security.Cryptography.RSASignaturePadding]::Pkcs1))
        $feed.windows=[ordered]@{version=$Version;size=$size;sha256=$hash;signature=$signature}
    } finally { $key.Dispose() }
}
if (!$feed.android.version -or !$feed.windows.signature) {throw 'Both platforms are required in the initial feed.'}
$feed | ConvertTo-Json -Depth 4 | Set-Content $path -Encoding utf8NoBOM
