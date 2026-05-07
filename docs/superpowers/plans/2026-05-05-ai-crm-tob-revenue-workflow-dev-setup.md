# AI+CRM ToB Revenue Workflow 本地开发上手（Dev Setup）

## 1. 适用范围
- 适用仓库：`F:\codex crm system`
- 适用人群：后端、前端、测试、RevOps 技术支持
- 当前阶段：本地开发基线已落盘，按实施计划持续补齐业务与运维能力

## 2. 技术栈与运行框架（固定约定）
- Monorepo：`pnpm workspace`
- 后端：`Node.js + NestJS + Prisma`
- 前端：`React + Vite + TanStack Query`
- 数据库：`PostgreSQL 16`
- 队列与缓存：`Redis 7 + BullMQ`
- 测试：`Vitest + Playwright`
- 本地依赖：`本机 PostgreSQL + 本机 Redis`
- 本地依赖策略：必须使用本机 PostgreSQL + 本机 Redis，不使用 Docker 作为开发路径

## 3. 目录职责（首日必读）
- `apps/api`：后端 API、领域服务、连接器、队列 worker
- `apps/web`：销售工作台、管理台、E2E
- `packages/domain`：领域类型、状态机枚举、共享常量
- `packages/config`：环境变量 schema 与配置加载
- `packages/ui`：复用 UI 组件
- `infra`：环境模板、监控、部署配置

## 4. 默认端口与 localhost 地址
- Web：`http://localhost:5173`
- API：`http://localhost:3000`
- API Health：`http://localhost:3000/health`
- OpenAPI：`http://localhost:3000/docs`
- Bull Board：`http://localhost:3010`
- PostgreSQL：`localhost:5432`
- Redis：`localhost:6379`

## 5. 环境准备
1. 安装 `Node.js 20.x LTS`。
2. 安装 `pnpm 9.x`。
3. 在本机安装并启动 `PostgreSQL 16`。
4. 在本机安装并启动 `Redis 7`。
5. 在仓库根目录复制 `.env.example` 为 `.env`。
6. 按 `2026-05-05-ai-crm-tob-revenue-workflow-env.md` 填写变量，默认 AI provider 为 `deepseek`。
7. 保持以下本地开发配置：
   - `DEV_DEPENDENCY_MODE=local`
   - `DATABASE_URL=postgresql://crm:crm@localhost:5432/crm_dev?schema=public`
   - `REDIS_URL=redis://localhost:6379`
8. 不使用 Docker Desktop；若本机依赖不可用，先修复本机 PostgreSQL/Redis。

## 6. 启动顺序（必须按序）
1. `pnpm install`
2. 确认本机 PostgreSQL/Redis 已启动，且 `.env` 中连接串指向本机依赖
3. `pnpm dev` 或 `node scripts/dev-all.mjs`
4. `dev-all` 会在依赖连通且 Prisma schema 存在时自动执行 `db:migrate` 与 `db:seed`
5. 若 `dev-all` 检测到依赖未连通，先修复本机 PostgreSQL/Redis 再重试

### 6.1 当前统一启动入口
- 默认本机模式：
  ```powershell
  node scripts/dev-all.mjs
  ```
- 显式本机模式：
  ```cmd
  node scripts\dev-all.mjs local
  ```
- 说明：
  - `dev-all` 默认按 `.env` 中 `DEV_DEPENDENCY_MODE` 运行；未配置时默认 `local`。
  - 任何非 `local` 依赖模式都会直接报错。

## 7. 一键启动约定（当前可执行入口）
- PowerShell：`scripts/dev-up.ps1`
- CMD：`scripts/dev-up.cmd`
- 停止本地依赖：通过本机 PostgreSQL/Redis 服务管理器处理，仓库脚本不停止本机服务
- 重置本地数据库：通过本机 PostgreSQL/Prisma 工具处理，仓库脚本不执行自动 reset

建议脚本行为：
1. 检查 `.env` 是否存在。
2. 检查本机 Postgres/Redis 连通性。
3. 依赖已就绪时执行 migrate + seed。
4. 若应用层已经落盘，则继续拉起 API/Web；若依赖未就绪，则直接报错并给出排查建议。
5. 输出 4 个可点击地址（5173/3000/3000/docs/3010）。

## 8. 前后端联调约定
- 前端变量：`VITE_API_BASE_URL=http://localhost:3000`
- API CORS 默认允许：`http://localhost:5173`
- 联调主路径：
  1. `POST /leads`
  2. `GET /leads/:id`
  3. `POST /sqls`
  4. `POST /sqls/:id/review`
  5. `POST /opportunities`

## 9. 迁移与 Seed 顺序
1. 默认 Day-1 启动由 `pnpm dev` / `node scripts/dev-all.mjs` 自动执行 `db:migrate` 与 `db:seed`
2. 需要手动重跑时：`pnpm db:migrate`
3. 需要手动补种数据时：`pnpm db:seed`
4. 模型变更后：`pnpm db:migrate` -> `pnpm db:seed`（刷新演示数据）
5. 禁止在生产环境执行 reset 类命令。

## 10. 首日验收结果（新人应看到）
- `http://localhost:3000/health` 返回 `{"status":"ok"}`
- `http://localhost:3000/docs` 可打开接口文档
- `http://localhost:5173` 展示工作台壳与登录入口
- `http://localhost:3010` 展示队列 Dashboard

### 10.1 无 AI 密钥时的降级冒烟
- 若本地没有 `OPENAI_API_KEY`，将 `.env` 中 `FEATURE_AI_SCORING=false`。
- 降级后的 Day-1 冒烟路径改为：
  1. 创建线索
  2. 验证标准化与账户匹配接口可用
  3. 提交 SQL（使用模拟或规则兜底结果）
  4. 经理审核 SQL
  5. 创建商机
- 降级模式下不要求验证 AI 评分内容，只要求验证系统可启动、主流程可贯通、规则兜底正常工作。

## 11. 失败时先看哪里
1. API 启动日志（数据库连接、Redis 连接、端口占用、env 缺失）
2. `DEV_DEPENDENCY_MODE`、`DATABASE_URL` 与 `REDIS_URL` 是否仍指向本机默认端口
3. 本机 PostgreSQL 与 Redis 是否已启动并监听 `5432` / `6379`
4. 迁移是否执行成功（Prisma migrate 日志）
5. 前端 `VITE_API_BASE_URL` 是否正确
6. 若仍失败，确认本机服务管理器中 PostgreSQL/Redis 的运行状态
