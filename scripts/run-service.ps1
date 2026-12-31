param(
    [Parameter(Mandatory=$true)]
    [string]$ServiceFolder
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root ".env"

if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()

        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $separator = $line.IndexOf("=")
            $key = $line.Substring(0, $separator).Trim()
            $value = $line.Substring($separator + 1).Trim().Trim('"').Trim("'")

            if ($key) {
                [Environment]::SetEnvironmentVariable($key, $value, "Process")
            }
        }
    }
}

$servicePath = Join-Path $root "backend\$ServiceFolder"

Set-Location $servicePath

Write-Host "Starting $ServiceFolder with root .env configuration..." -ForegroundColor Cyan

mvn spring-boot:run
