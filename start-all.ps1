# Starts Postgres, then each service in its own PowerShell window.
$root = $PSScriptRoot

# Make sure the child windows get the Gemini key (saved earlier with setx).
if (-not $env:GEMINI_API_KEY) {
    $env:GEMINI_API_KEY = [Environment]::GetEnvironmentVariable("GEMINI_API_KEY", "User")
}
if (-not $env:GEMINI_API_KEY) {
    Write-Host "WARNING: GEMINI_API_KEY is not set. Quiz generation will fail." -ForegroundColor Yellow
}

docker compose -f "$root\docker-compose.yml" up -d
Start-Sleep -Seconds 5   # let Postgres finish starting

$services = "auth-service", "document-service", "quiz-service", "attempt-service", "api-gateway"
foreach ($s in $services) {
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\$s'; .\mvnw.cmd spring-boot:run"
    Start-Sleep -Seconds 8
}