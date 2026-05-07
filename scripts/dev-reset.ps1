$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..
node .\scripts\dev-all.mjs reset
