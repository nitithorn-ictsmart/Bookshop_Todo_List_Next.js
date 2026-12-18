# Windows: set up a dedicated IIS site that reverse-proxies to Next.js.
# Run as Administrator:
#   powershell -ExecutionPolicy Bypass -File deploy\setup-iis.ps1 [-ArrMsi <path to requestRouter_amd64.msi>]
# Idempotent. Does NOT touch Default Web Site / C:\inetpub\wwwroot.
param(
  [string]$ArrMsi = "",
  [int]$Port = 8080,
  [string]$SiteName = "TodoList",
  [string]$SiteDir = "C:\inetpub\todo-list"
)
$ErrorActionPreference = "Stop"

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) { throw "Run this script as Administrator." }

$repo    = Split-Path -Parent $PSScriptRoot
$appcmd  = Join-Path $env:windir "System32\inetsrv\appcmd.exe"
$arrDll  = Join-Path $env:ProgramFiles "IIS\Application Request Routing\requestRouter.dll"
$rewrite = Join-Path $env:windir "System32\inetsrv\rewrite.dll"

Write-Host "[1/6] Check URL Rewrite"
if (-not (Test-Path $rewrite)) { throw "URL Rewrite module is not installed." }

Write-Host "[2/6] Install ARR if missing"
if (-not (Test-Path $arrDll)) {
  if (-not $ArrMsi -or -not (Test-Path $ArrMsi)) { throw "ARR is missing. Pass -ArrMsi <path to requestRouter_amd64.msi>." }
  $sig = Get-AuthenticodeSignature $ArrMsi
  if ($sig.Status -ne "Valid" -or $sig.SignerCertificate.Subject -notlike "*Microsoft Corporation*") { throw "ARR installer signature is not valid Microsoft." }
  $log = Join-Path $env:TEMP "arr-install.log"
  $p = Start-Process msiexec.exe -ArgumentList "/i `"$ArrMsi`" /qn /norestart /l*v `"$log`"" -Wait -PassThru
  if ($p.ExitCode -notin 0,3010) { throw "ARR install failed (exit $($p.ExitCode)). See $log" }
  if (-not (Test-Path $arrDll)) { throw "ARR installed but requestRouter.dll not found at $arrDll" }
} else { Write-Host "  ARR already installed" }

Write-Host "[3/6] Enable ARR proxy (server level)"
& $appcmd set config -section:system.webServer/proxy /enabled:"True" /commit:apphost | Out-Host

Write-Host "[4/6] Create site folder + web.config"
New-Item -ItemType Directory -Force $SiteDir | Out-Null
Copy-Item (Join-Path $repo "deploy\iis-web.config") (Join-Path $SiteDir "web.config") -Force

Write-Host "[5/6] Create app pool + site on port $Port"
if (-not (& $appcmd list apppool /name:$SiteName)) {
  & $appcmd add apppool /name:$SiteName /managedRuntimeVersion:"" | Out-Host
}
if (-not (& $appcmd list site /name:$SiteName)) {
  & $appcmd add site /name:$SiteName /bindings:"http/*:${Port}:" /physicalPath:$SiteDir | Out-Host
  & $appcmd set app "$SiteName/" /applicationPool:$SiteName | Out-Host
} else { Write-Host "  site already exists" }
& $appcmd start site /name:$SiteName | Out-Host
if (-not (Get-NetFirewallRule -DisplayName "TodoList IIS $Port" -ErrorAction SilentlyContinue)) {
  New-NetFirewallRule -DisplayName "TodoList IIS $Port" -Direction Inbound -Protocol TCP -LocalPort $Port -Action Allow | Out-Null
}

Write-Host "[6/6] Scheduled task: run Next.js at startup (127.0.0.1:3000)"
$node = (Get-Command node.exe).Source
$next = Join-Path $repo "node_modules\next\dist\bin\next"
$action   = New-ScheduledTaskAction -Execute $node -Argument "`"$next`" start -H 127.0.0.1 -p 3000" -WorkingDirectory $repo
$trigger  = New-ScheduledTaskTrigger -AtStartup
$settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 5 -RestartInterval (New-TimeSpan -Minutes 1) -StartWhenAvailable
$princ    = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName "TodoList-Next" -Action $action -Trigger $trigger -Settings $settings -Principal $princ -Force | Out-Null
Stop-ScheduledTask -TaskName "TodoList-Next" -ErrorAction SilentlyContinue
Start-ScheduledTask -TaskName "TodoList-Next"

Write-Host ""
Write-Host "DONE. Open http://192.168.100.98:$Port"
