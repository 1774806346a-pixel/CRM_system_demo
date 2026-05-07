$ErrorActionPreference = "Stop"

$expectedDatabaseUrl = "postgresql://crm:crm@localhost:5432/crm_dev?schema=public"
$expectedRedisUrl = "redis://localhost:6379"
$repoRoot = Split-Path -Parent $PSScriptRoot
$envPath = Join-Path $repoRoot ".env"
$failed = $false

function Write-Check {
  param(
    [string] $Name,
    [bool] $Passed,
    [string] $Details
  )

  if ($Passed) {
    Write-Host "[OK] $Name - $Details"
  } else {
    Write-Host "[FAIL] $Name - $Details"
    $script:failed = $true
  }
}

function Write-WarningCheck {
  param(
    [string] $Name,
    [string] $Details
  )

  Write-Host "[WARN] $Name - $Details"
}

function Get-EnvValue {
  param(
    [string[]] $Lines,
    [string] $Key
  )

  $match = $Lines | Where-Object { $_ -match "^$([regex]::Escape($Key))=" } | Select-Object -First 1
  if (-not $match) {
    return $null
  }

  return $match.Substring($Key.Length + 1)
}

if (Test-Path $envPath) {
  $envLines = Get-Content $envPath
  $databaseUrl = Get-EnvValue -Lines $envLines -Key "DATABASE_URL"
  $redisUrl = Get-EnvValue -Lines $envLines -Key "REDIS_URL"
  $dependencyMode = Get-EnvValue -Lines $envLines -Key "DEV_DEPENDENCY_MODE"

  Write-Check ".env exists" $true $envPath
  Write-Check "DEV_DEPENDENCY_MODE" ($dependencyMode -eq "local") "expected local, found '$dependencyMode'"
  Write-Check "DATABASE_URL" ($databaseUrl -eq $expectedDatabaseUrl) "expected $expectedDatabaseUrl, found '$databaseUrl'"
  Write-Check "REDIS_URL" ($redisUrl -eq $expectedRedisUrl) "expected $expectedRedisUrl, found '$redisUrl'"
} else {
  Write-Check ".env exists" $false "copy .env.example to .env first"
}

$postgresPort = Test-NetConnection localhost -Port 5432 -InformationLevel Quiet
Write-Check "PostgreSQL port 5432" $postgresPort "localhost:5432"

$redisPort = Test-NetConnection localhost -Port 6379 -InformationLevel Quiet
Write-Check "Redis-compatible port 6379" $redisPort "localhost:6379"

$psql = Get-Command psql -ErrorAction SilentlyContinue
if ($psql) {
  Write-Check "psql command" $true $psql.Source
} else {
  Write-WarningCheck "psql command" "not found on PATH; add PostgreSQL bin directory if you want CLI verification"
}

$redisCli = Get-Command redis-cli -ErrorAction SilentlyContinue
if ($redisCli) {
  Write-Check "redis-cli command" $true $redisCli.Source
} else {
  Write-WarningCheck "redis-cli command" "not found on PATH; port check can still verify the service baseline"
}

if ($failed) {
  Write-Host ""
  Write-Host "Local dependency check failed. See docs/local-dependencies-windows.md for the non-Docker setup path."
  exit 1
}

Write-Host ""
Write-Host "Local dependency checks passed."
