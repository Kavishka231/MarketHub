$ErrorActionPreference = "Stop"
docker compose config --quiet
if ($LASTEXITCODE -ne 0) { throw "Docker Compose validation failed" }
Write-Host "Docker Compose configuration passed validation."
