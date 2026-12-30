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
