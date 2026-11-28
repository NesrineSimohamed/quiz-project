# Starts Postgres, then the services in the right order, each in its own window.
# All services:     .\start-all.ps1
# Only some of them: .\start-all.ps1 -Services eureka-server,auth-service,api-gateway
param(
    [string[]]$Services = @("config-server", "eureka-server", "auth-service", "document-service",
                            "quiz-service", "attempt-service", "api-gateway")
)

$root = $PSScriptRoot

# Memory cap (heap) per service, and how long to wait before starting the next one.
$heap = @{ "config-server" = "160m"; "eureka-server" = "160m"; "auth-service" = "256m";
           "document-service" = "384m"; "quiz-service" = "256m"; "attempt-service" = "256m";
           "api-gateway" = "192m" }
$wait = @{ "config-server" = 25; "eureka-server" = 25 }

if (-not $env:GEMINI_API_KEY) {
    $env:GEMINI_API_KEY = [Environment]::GetEnvironmentVariable("GEMINI_API_KEY", "User")
}
if (-not $env:GEMINI_API_KEY) {
    Write-Host "WARNING: GEMINI_API_KEY is not set. Quiz generation will fail." -ForegroundColor Yellow
}

docker compose -f "$root\docker-compose.yml" up -d
Start-Sleep -Seconds 5

foreach ($s in $Services) {
    $xmx = $heap[$s]
    # `$ = a literal $ inside the string; the child window sets its own memory cap.
    $cmd = "cd '$root\$s'; `$env:JAVA_TOOL_OPTIONS='-Xmx$xmx'; .\mvnw.cmd spring-boot:run"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $cmd
    $seconds = if ($wait.ContainsKey($s)) { $wait[$s] } else { 10 }
    Start-Sleep -Seconds $seconds
}
Write-Host "Started: $($Services -join ', ')" -ForegroundColor Green