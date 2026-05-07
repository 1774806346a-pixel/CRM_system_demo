# Local Start Checklist

用于 `Task 1.5` 的本地冷启动验收。

## 准备

1. 复制 `.env.example` 为 `.env`
2. 确认可用命令：
   - `node -v`
   - `corepack pnpm -v`
3. 确认本机依赖已启动：
   - PostgreSQL 监听 `localhost:5432`
   - Redis 监听 `localhost:6379`
   - Windows 无 Docker 安装与验证路径：`docs/local-dependencies-windows.md`
4. 检查 `.env`：
   - `DEV_DEPENDENCY_MODE=local`
   - `DATABASE_URL` 指向本机 PostgreSQL
   - `REDIS_URL` 指向本机 Redis

## 启动检查

1. 执行 `corepack pnpm install`
2. 执行 `scripts/dev-up.cmd`（Windows CMD 新人路径）或 `node scripts/dev-all.mjs`
3. 如需先做非破坏性依赖检查，执行 `powershell -ExecutionPolicy Bypass -File .\scripts\check-local-deps.ps1`
4. 预期结果：
   - 若本机 PostgreSQL/Redis 未启动：脚本直接报错，并提示先启动本机依赖
   - 若 `apps/api`、`apps/web` 未落盘：输出“Root scaffold is ready...” 的明确提示
   - 若应用层已落盘且依赖连通：继续执行 migrate/seed 并拉起 API/Web

## 地址检查

1. `http://localhost:3000`
2. `http://localhost:5173`
3. `http://localhost:3000/docs`
4. `http://localhost:3010`

## 失败排查

1. `.env` 是否存在
2. `DEV_DEPENDENCY_MODE`、`DATABASE_URL`、`REDIS_URL` 是否与本机依赖一致
3. 端口 `3000/5173/5432/6379/3010` 是否被占用
4. 本机 PostgreSQL/Redis 是否确实已启动
5. `apps/api`、`apps/web` 是否已经完成脚手架任务

## 冷启动验证记录

### 2026-05-07 本机验证

- 工作目录：`F:\codex crm system`
- 约束：仅使用本机 PostgreSQL 与本机 Redis；未使用 Docker、docker-compose、service container 或容器回退路径
- 全局工具依赖：使用 `corepack pnpm`，未依赖全局 `pnpm`
- `corepack pnpm -v`：可执行，耗时约 `0.30s`
- `corepack pnpm install`：退出码 `0`，耗时约 `0.64s`
- 本机 PostgreSQL 当前状态：`localhost:5432` 已监听
- 本机 Redis 当前状态：`localhost:6379` 已监听，`redis-cli ping` 返回 `PONG`
- `scripts/dev-up.cmd`：已完成依赖检查、迁移、seed，并拉起 API/Web/队列面板
- 验证地址：`http://localhost:3000/health` 返回 `{"status":"ok"}`，`http://localhost:5173` 返回 `200`
- 结论：冷启动路径已完成，可勾选 Task 1.5 Step 4
