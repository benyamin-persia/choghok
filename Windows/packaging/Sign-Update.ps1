# Run from the release owner's Windows profile after reviewing the GitHub release.
param([Parameter(Mandatory)][ValidatePattern('^[0-9]+\.[0-9]+\.[0-9]+$')][string]$Version)
$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
$release=gh release view "windows-v$Version" --repo ohmydevops/choghok --json tagName,assets,isDraft,isPrerelease | ConvertFrom-Json
if ($LASTEXITCODE -or $release.isDraft -or $release.isPrerelease -or $release.tagName -ne "windows-v$Version") {
    throw 'Choose a published stable Windows release.'
}
$asset=$release.assets | Where-Object name -eq 'Choghok-Portable-x64.zip'
if ($asset.state -ne 'uploaded' -or $asset.digest -cnotmatch '^sha256:([a-f0-9]{64})$') {
    throw 'Missing release archive or digest.'
}
$hash=$Matches[1]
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
    [ordered]@{version=$Version;size=$size;sha256=$hash;signature=$signature} |
        ConvertTo-Json | Set-Content ../docs/windows-update.json -Encoding utf8NoBOM
} finally { $key.Dispose() }
