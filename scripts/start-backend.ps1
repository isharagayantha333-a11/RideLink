$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$services = @('account-service','driver-vehicle-service','ride-management-service','fare-payment-service')
foreach ($service in $services) {
  $path = Join-Path $root "backend/$service"
  Start-Process powershell -ArgumentList '-NoExit','-Command',"Set-Location '$path'; mvn spring-boot:run"
  Start-Sleep -Seconds 2
}
Write-Host 'Started four backend service terminals. Check each terminal for startup errors.' -ForegroundColor Green
