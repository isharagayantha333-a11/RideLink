$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$logPath = Join-Path $root "logs"

if (!(Test-Path $logPath)) {
    New-Item -ItemType Directory -Path $logPath -Force | Out-Null
}

# Load root .env
$envFile = Join-Path $root ".env"

if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()

        if ($line -and !$line.StartsWith("#") -and $line.Contains("=")) {
            $separator = $line.IndexOf("=")
            $key = $line.Substring(0, $separator).Trim()
            $value = $line.Substring($separator + 1).Trim().Trim('"').Trim("'")

            if ($key -and $key -ne "MONGODB_URI") {
                [Environment]::SetEnvironmentVariable($key, $value, "Process")
            }
        }
    }
}

$services = @(
    @{ Name = "Account Service"; Folder = "account-service"; Port = 8081; Database = "ridelink_accounts" },
    @{ Name = "Driver & Vehicle Service"; Folder = "driver-vehicle-service"; Port = 8082; Database = "ridelink_driver_vehicle" },
    @{ Name = "Ride Management Service"; Folder = "ride-management-service"; Port = 8083; Database = "ridelink_rides" },
    @{ Name = "Fare & Payment Service"; Folder = "fare-payment-service"; Port = 8084; Database = "ridelink_fare_payment" }
)

$processes = @()

function Start-BackgroundProcess($name, $folder, $command) {

    $stdout = Join-Path $logPath "$name-output.log"
    $stderr = Join-Path $logPath "$name-error.log"

    $process = Start-Process powershell.exe `
        -WorkingDirectory $folder `
        -ArgumentList @(
            "-NoProfile",
            "-ExecutionPolicy", "Bypass",
            "-Command", $command
        ) `
        -NoNewWindow `
        -PassThru `
        -RedirectStandardOutput $stdout `
        -RedirectStandardError $stderr

    return $process
}

function Test-Service($port) {
    try {
        $response = Invoke-RestMethod "http://localhost:$port/actuator/health" -TimeoutSec 3
        return $response.status -eq "UP"
    }
    catch {
        return $false
    }
}

try {

    Clear-Host

    Write-Host ""
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "       RIDELINK - START ALL" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan

    # Check software
    Write-Host "`n[1/4] Checking required software..." -ForegroundColor Yellow

    foreach ($cmd in @("java", "mvn", "node", "npm")) {
        if (!(Get-Command $cmd -ErrorAction SilentlyContinue)) {
            throw "Missing software: $cmd"
        }
    }

    Write-Host "Software checks passed." -ForegroundColor Green

    # MongoDB
    Write-Host "`n[2/4] Checking local MongoDB..." -ForegroundColor Yellow

    $mongoService = Get-Service -Name "MongoDB" -ErrorAction SilentlyContinue

    if (!$mongoService) {
        throw "MongoDB Windows service not found."
    }

    if ($mongoService.Status -ne "Running") {
        Start-Service -Name "MongoDB"
        Start-Sleep -Seconds 5
    }

    $mongoReady = $false

    for ($i = 0; $i -lt 15; $i++) {
        $client = New-Object System.Net.Sockets.TcpClient

        try {
            $result = $client.BeginConnect("127.0.0.1", 27017, $null, $null)
            $mongoReady = $result.AsyncWaitHandle.WaitOne(1000, $false) -and $client.Connected
        }
        catch {
            $mongoReady = $false
        }
        finally {
            $client.Close()
        }

        if ($mongoReady) { break }

        Start-Sleep -Seconds 2
    }

    if (!$mongoReady) {
        throw "MongoDB is not responding on port 27017."
    }

    Write-Host "MongoDB ready!" -ForegroundColor Green

    # Frontend dependencies
    Write-Host "`n[3/4] Checking frontend dependencies..." -ForegroundColor Yellow

    $frontendPath = Join-Path $root "frontend"

    if (!(Test-Path (Join-Path $frontendPath "node_modules"))) {
        Push-Location $frontendPath
        try {
            npm install
            if ($LASTEXITCODE -ne 0) {
                throw "npm install failed."
            }
        }
        finally {
            Pop-Location
        }
    }

    Write-Host "Frontend dependencies ready." -ForegroundColor Green

    # Start backend services
    Write-Host "`n[4/4] Starting RideLink services..." -ForegroundColor Yellow

    foreach ($service in $services) {

        $servicePath = Join-Path $root "backend\$($service.Folder)"

        $env:MONGODB_URI = "mongodb://localhost:27017/$($service.Database)"

        Write-Host "Starting $($service.Name)..." -ForegroundColor Yellow

        $process = Start-BackgroundProcess `
            $service.Folder `
            $servicePath `
            "mvn spring-boot:run"

        $processes += $process

        Start-Sleep -Seconds 2
    }

    # Start frontend
    $frontendPath = Join-Path $root "frontend"

    Write-Host "Starting Frontend..." -ForegroundColor Yellow

    $env:MONGODB_URI = "mongodb://localhost:27017/ridelink_accounts"

    $frontendProcess = Start-BackgroundProcess `
        "frontend" `
        $frontendPath `
        "npm run dev -- --host 0.0.0.0"

    $processes += $frontendProcess

    # Wait for services
    Write-Host "`nWaiting for services..." -ForegroundColor Cyan

    $allReady = $false

    for ($i = 0; $i -lt 90; $i++) {

        $readyCount = 0

        foreach ($service in $services) {
            if (Test-Service $service.Port) {
                $readyCount++
            }
        }

        Write-Host "`rBackend services ready: $readyCount / 4     " -NoNewline

        if ($readyCount -eq 4) {
            $allReady = $true
            break
        }

        Start-Sleep -Seconds 3
    }

    Write-Host ""

    if (!$allReady) {
        Write-Host "`nSome services failed to start." -ForegroundColor Red
        Write-Host "Check the logs folder: $logPath" -ForegroundColor Yellow
    }
    else {
        Write-Host "`nAll backend services are UP!" -ForegroundColor Green
    }

    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "          RIDELINK IS RUNNING" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green

    Write-Host "`nFrontend: http://localhost:5173" -ForegroundColor Cyan
    Write-Host "Account:  http://localhost:8081"
    Write-Host "Drivers:  http://localhost:8082"
    Write-Host "Rides:    http://localhost:8083"
    Write-Host "Payments: http://localhost:8084"

    Write-Host "`nLogs: $logPath" -ForegroundColor Yellow
    Write-Host "`nPress Ctrl+C to close this launcher." -ForegroundColor Yellow

    while ($true) {
        Start-Sleep -Seconds 5

        $running = 0

        foreach ($service in $services) {
            if (Test-Service $service.Port) {
                $running++
            }
        }

        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Services running: $running / 4"
    }

}
catch {
    Write-Host "`nSTARTUP FAILED: $_" -ForegroundColor Red
}