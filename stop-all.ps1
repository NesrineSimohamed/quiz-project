# Stops only what listens on the project's ports.
Get-NetTCPConnection -LocalPort 8080,8081,8082,8083,8084,8761,8888,9083 -State Listen -ErrorAction SilentlyContinue |
    ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }