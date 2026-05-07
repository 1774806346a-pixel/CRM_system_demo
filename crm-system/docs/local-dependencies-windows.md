# Windows Local Dependencies Without Docker

This project expects local machine services, not Docker, containers, WSL containers, or container fallback.

Expected connection strings:

```powershell
DATABASE_URL=postgresql://crm:crm@localhost:5432/crm_dev?schema=public
REDIS_URL=redis://localhost:6379
```

## Install Services

1. Install `PostgreSQL 16` for Windows from the official PostgreSQL installer.
2. During install, remember the `postgres` superuser password you choose.
3. Keep the default PostgreSQL port as `5432`.
4. Install a Redis-compatible local service, such as `Memurai Developer`, for Windows.
5. Keep the default Redis-compatible port as `6379`.
6. Start both Windows services from the Services app or each product's service manager.

Do not run Docker, `docker-compose`, service containers, WSL containers, or any container fallback for this setup.

## Verify Ports

Run these from PowerShell:

```powershell
Test-NetConnection localhost -Port 5432
Test-NetConnection localhost -Port 6379
```

Expected result for each command:

```text
TcpTestSucceeded : True
```

Optional project helper:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\check-local-deps.ps1
```

The helper only checks `.env`, ports, and optional client commands. It does not install, start, stop, create, drop, or modify services.

## Create PostgreSQL Role And Database

Open PowerShell from the repo root after PostgreSQL is installed and listening.

Connect as the PostgreSQL admin user:

```powershell
psql -U postgres -h localhost -p 5432
```

Inside `psql`, create the `crm` role if missing:

```sql
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'crm') THEN
    CREATE ROLE crm LOGIN PASSWORD 'crm';
  ELSE
    ALTER ROLE crm LOGIN PASSWORD 'crm';
  END IF;
END
$$;
```

Still inside `psql`, create the `crm_dev` database if missing:

```sql
SELECT 'CREATE DATABASE crm_dev OWNER crm'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'crm_dev')\gexec
```

Make sure ownership is correct:

```sql
ALTER DATABASE crm_dev OWNER TO crm;
```

Exit `psql`:

```sql
\q
```

Verify login as the app user:

```powershell
psql "postgresql://crm:crm@localhost:5432/crm_dev?sslmode=disable" -c "SELECT current_user, current_database();"
```

Expected values:

```text
current_user: crm
current_database: crm_dev
```

## Verify Redis-Compatible Service

If `redis-cli` is available:

```powershell
redis-cli -h localhost -p 6379 ping
```

Expected result:

```text
PONG
```

If `redis-cli` is not installed, the port check is still the required baseline:

```powershell
Test-NetConnection localhost -Port 6379
```

## Project Commands After Install

From the repo root:

```powershell
Copy-Item .env.example .env
corepack pnpm install
corepack pnpm db:migrate
corepack pnpm db:seed
corepack pnpm --filter @crm/api db:smoke
.\scripts\dev-up.cmd
```

Notes:

- `corepack pnpm db:migrate` runs the root `db:migrate` script.
- `corepack pnpm db:seed` runs the root `db:seed` script.
- `corepack pnpm --filter @crm/api db:smoke` runs the API package `db:smoke` script.
- `.\scripts\dev-up.cmd` is the Windows CMD startup path.

## Troubleshooting

- If `5432` fails, start the PostgreSQL 16 Windows service and confirm it is configured for port `5432`.
- If `6379` fails, start Memurai Developer or another local Redis-compatible Windows service and confirm it is configured for port `6379`.
- If PostgreSQL login fails for `crm`, rerun the role/database SQL as the `postgres` admin user.
- If `.env` is missing or changed, ensure it contains `DEV_DEPENDENCY_MODE=local`, the expected `DATABASE_URL`, and the expected `REDIS_URL`.
