# Stops only what listens on ports 8080 to 8083.
Get-NetTCPConnection -LocalPort 8080,8081,8082,8083,8084 -State Listen -ErrorAction SilentlyContinue |
    ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }