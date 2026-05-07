$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..
if ($args.Count -gt 0) {
  Write-Error "dev-up only supports local PostgreSQL and Redis. Start local services, then run scripts/dev-up.ps1."
  exit 1
}
node .\scripts\dev-all.mjs
