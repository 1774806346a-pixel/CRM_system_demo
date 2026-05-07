@echo off
cd /d %~dp0..
if not "%~1"=="" (
  echo dev-up only supports local PostgreSQL and Redis. Start local services, then run scripts\dev-up.cmd.
  exit /b 1
)
node scripts\dev-all.mjs
