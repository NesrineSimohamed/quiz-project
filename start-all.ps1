# Starts Postgres, then each service in its own PowerShell window.
$root = $PSScriptRoot

docker compose -f "$root\docker-compose.yml" up -d

$services = "auth-service", "document-service", "quiz-service", "api-gateway"
foreach ($s in $services) {
    # -NoExit keeps the window open so you can read the logs.
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\$s'; .\mvnw.cmd spring-boot:run"
}