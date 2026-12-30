param([string]$Build="dist")
$ErrorActionPreference="Stop"
$exe=Join-Path $PSScriptRoot "../$Build/Choghok.exe"
$policy=[Reflection.Assembly]::Load([IO.File]::ReadAllBytes($exe)).GetType("RecognitionResources",$true)
$threads=$policy.GetMethod("Threads",[Reflection.BindingFlags]"NonPublic,Static")
function Assert-ThreadCount([int]$processors,[double]$idle,[uint64]$available,[int]$expected){
    $actual=$threads.Invoke($null,@($processors,$idle,$available))
    if($actual -ne $expected){throw "CPU $processors, idle $idle, free MiB $available expected $expected got $actual"}
}
Assert-ThreadCount 1 1 8192 1
Assert-ThreadCount 2 1 8192 1
Assert-ThreadCount 4 1 8192 3
Assert-ThreadCount 8 0.5 8192 3
Assert-ThreadCount 16 0.1 8192 1
Assert-ThreadCount 16 1 1535 1
Assert-ThreadCount 16 1 1536 2
Assert-ThreadCount 16 1 3072 4
Assert-ThreadCount 16 1 4096 6
Assert-ThreadCount 64 1 32768 6
Assert-ThreadCount 8 ([double]::NaN) 8192 1
'Recognition thread limits passed'

$contentType=$policy.GetMethod("ContentType",[Reflection.BindingFlags]"NonPublic,Static")
$types=@{'.js'='application/javascript; charset=utf-8';'.mp3'='audio/mpeg';'.woff2'='font/woff2';'.svg'='image/svg+xml'}
$ui=Join-Path (Split-Path -Parent $exe) 'ui'
foreach($asset in Get-Content -LiteralPath "$PSScriptRoot/../packaging/StudioFiles.txt"){
    $name="studio/$asset"
    $mime=$contentType.Invoke($null,@($name))
    if(!$mime -or $mime -ne $types[[IO.Path]::GetExtension($asset)]){throw "Unexpected MIME type for $name"}
    $source=Get-FileHash -LiteralPath "$PSScriptRoot/../../docs/$asset"
    if((Get-FileHash -LiteralPath "$ui/$name").Hash -ne $source.Hash){throw "Studio asset mismatch: $name"}
}
foreach($name in 'studio/unknown.js','studio/../app.js','studio\webapp\writer.js','other/scene.js','studio/webapp/app.js','../index.html'){
    if($contentType.Invoke($null,@($name))){throw "Unexpected local resource: $name"}
}
foreach($license in 'Three.txt','samim-LICENSE.txt','caveat-OFL.txt'){
    if(!(Test-Path -LiteralPath "$ui/licenses/$license" -PathType Leaf)){throw "Missing license: $license"}
}
'Offline studio resources and MIME types passed'
