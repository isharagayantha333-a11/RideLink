$ErrorActionPreference = "Continue"
$services = @(
    @{ Name = "Account Service"; Url = "http://localhost:8081/actuator/health" },
    @{ Name = "Driver & Vehicle Service"; Url = "http://localhost:8082/actuator/health" },
    @{ Name = "Ride Management Service"; Url = "http://localhost:8083/actuator/health" },
    @{ Name = "Fare & Payment Service"; Url = "http://localhost:8084/actuator/health" }
)
$failed = 0
Write-Host "RideLink smoke test" -ForegroundColor Cyan
foreach ($service in $services) {
    try {
        $result = Invoke-RestMethod -Uri $service.Url -TimeoutSec 5
        if ($result.status -eq "UP") {
            Write-Host "[PASS] $($service.Name)" -ForegroundColor Green
        } else {
            Write-Host "[FAIL] $($service.Name): status=$($result.status)" -ForegroundColor Red
            $failed++
        }
    } catch {
        Write-Host "[FAIL] $($service.Name): $($_.Exception.Message)" -ForegroundColor Red
        $failed++
    }
}
# Basic unauthenticated access checks: protected business endpoints must not return 200.
$protected = @(
    @{ Name = "Driver documents"; Url = "http://localhost:8082/api/platform/documents" },
    @{ Name = "Ride list"; Url = "http://localhost:8083/api/rides" },
    @{ Name = "Payment list"; Url = "http://localhost:8084/api/fare/payments" }
)
foreach ($endpoint in $protected) {
    try {
        Invoke-WebRequest -Uri $endpoint.Url -TimeoutSec 5 -UseBasicParsing | Out-Null
        Write-Host "[FAIL] $($endpoint.Name): endpoint allowed unauthenticated access" -ForegroundColor Red
        $failed++
    } catch {
        $code = $_.Exception.Response.StatusCode.value__
        if ($code -eq 401 -or $code -eq 403) {
            Write-Host "[PASS] $($endpoint.Name): protected ($code)" -ForegroundColor Green
        } else {
            Write-Host "[WARN] $($endpoint.Name): HTTP $code (service may be unavailable)" -ForegroundColor Yellow
        }
    }
}
if ($failed -eq 0) { Write-Host "Smoke checks completed. Run the full role-based checklist in SECURITY-TEST-PLAN.md." -ForegroundColor Green }
else { Write-Host "$failed smoke check(s) failed." -ForegroundColor Red; exit 1 }
