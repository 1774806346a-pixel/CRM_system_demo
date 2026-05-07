# Testing Strategy

## 目标

这份文档定义当前仓库的测试分层、CI 执行顺序、覆盖率门槛，以及本地复现与排障方式。当前约定优先保证“层次清晰、命令稳定、失败可定位”，不把测试职责混在同一条命令里。

前置条件：

- API integration 依赖本机 PostgreSQL
- API tests 依赖本机 Redis 连接信息通过 `REDIS_URL` 可解析
- CI 不启动容器，不 fallback 到 Docker service

当前 CI 顺序固定为：

1. `lint`
2. `unit`
3. `integration`
4. `e2e(smoke)`

## 分层标准

| 层级 | 目的 | 允许依赖 | 禁止事项 | 当前目录/命名 |
| --- | --- | --- | --- | --- |
| `unit` | 验证单个类、函数或纯逻辑分支 | 内存对象、stub provider、fake clock | 启动 Nest app、真实数据库、跨页面流转 | `apps/api/test/*.unit.spec.ts`、`apps/api/test/health.spec.ts`、`apps/api/test/*.metrics.spec.ts`、`apps/api/test/*.store.spec.ts`、`apps/web/src/**/*.unit.{spec,test}.tsx` |
| `integration` | 验证同进程内多个模块协作 | Nest testing module、Supertest、Prisma、本地测试库、React App 级组合 | 跨服务部署、浏览器自动化、长链路回归全集 | `apps/api/test/*.int.spec.ts`、`apps/api/test/*.contract.spec.ts`、`apps/web/src/App.test.tsx` |
| `e2e(smoke)` | 验证关键页面和主路径是否还能工作 | Page-level render、真实路由、必要的 fetch stub | 细碎边界枚举、所有组合穷举、发布后监控职责 | `apps/web/tests/e2e/*.spec.tsx` |

补充约定：

- `apps/api/test/*.contract.spec.ts` 归入 `integration`，因为它们验证接口契约和模块集成，不是独立单元。
- `apps/web/tests/e2e` 当前是 `Vitest + jsdom` 的页面级 smoke，不是 Playwright 级浏览器自动化。命名保留 `e2e`，但在 CI 中按 `smoke` 强度执行。
- 任何需要真实 PostgreSQL 的测试，都必须归入 `integration`，并且依赖 `DATABASE_URL` 指向本地或 CI 的测试实例。

## 当前用例归属

### API

- `unit`
  - `apps/api/test/health.spec.ts`
  - `apps/api/test/ai-orchestrator.unit.spec.ts`
  - `apps/api/test/ai-governance.unit.spec.ts`
  - `apps/api/test/ai-evidence.store.spec.ts`
  - `apps/api/test/observability.metrics.spec.ts`
- `integration`
  - 所有 `apps/api/test/*.int.spec.ts`
  - `apps/api/test/integrations.contract.spec.ts`
  - `apps/api/test/roi-metrics.int.spec.ts`

### Web

- `unit`
  - 预留 `apps/web/src/**/*.unit.{spec,test}.tsx`
  - 当前允许为空，CI 以 `--passWithNoTests` 通过
- `integration`
  - `apps/web/src/App.test.tsx`
- `e2e(smoke)`
  - 所有 `apps/web/tests/e2e/*.spec.tsx`
  - `apps/web/tests/e2e/revenue-insights.spec.ts`

## CI 策略

工作流文件：`.github/workflows/ci.yml`

单 job 串行执行，避免“后面的层级覆盖前面的失败信息”：

1. `lint`
   - 当前由“可稳定落地的静态检查”承担
   - API：`prisma validate --schema prisma/schema.prisma`
   - Web：`tsc --noEmit -p tsconfig.json --module ESNext --moduleResolution Bundler`
2. `unit`
   - API 跑单元并启用 coverage
   - Web 跑 unit 目录约定并启用 coverage，当前允许无测试
3. `Prepare integration database`
   - 先确认本机 PostgreSQL/Redis 可达，再执行 API migrations
4. `integration`
   - API 跑 `.int` 与 `.contract` 测试并启用 coverage
   - Web 跑 `src/App.test.tsx` 并启用 coverage
5. `e2e(smoke)`
   - Web 跑 `tests/e2e` 页面级冒烟

## 覆盖率门槛

覆盖率门槛只在启用 `--coverage.enabled true` 的命令里生效。

### API thresholds

- `statements >= 72`
- `lines >= 72`
- `functions >= 72`
- `branches >= 55`

原因：

- API 的 unit + integration 已覆盖核心服务、store、metrics 与 HTTP 组合，适合维持中高线门槛
- branch 阈值略低，是为了给当前较多 DTO/异常路径保留现实缓冲

### Web thresholds

- `statements >= 65`
- `lines >= 65`
- `functions >= 65`
- `branches >= 60`

原因：

- Web 的 integration coverage 只统计 `App / router / auth` 这条应用壳层，不把整站所有页面组件混进 `App.test` 的 coverage 口径
- 页面本身的广度由 `tests/e2e` smoke 兜底，避免一个集成用例被迫承担整站覆盖率指标

## 本地命令

### 仓库级

```powershell
corepack pnpm lint
corepack pnpm test:unit
corepack pnpm test:int
corepack pnpm test:e2e:smoke
```

需要看覆盖率门槛时：

```powershell
corepack pnpm test:unit:coverage
corepack pnpm test:int:coverage
```

### API 定位命令

```powershell
corepack pnpm --filter @crm/api lint
corepack pnpm --filter @crm/api test:unit
corepack pnpm --filter @crm/api test:int
corepack pnpm --filter @crm/api exec vitest run ./test/lead-scoring.int.spec.ts
corepack pnpm --filter @crm/api exec vitest run ./test/ai-orchestrator.unit.spec.ts
```

### Web 定位命令

```powershell
corepack pnpm --filter @crm/web lint
corepack pnpm --filter @crm/web test:unit
corepack pnpm --filter @crm/web test:unit:coverage
corepack pnpm --filter @crm/web test:int
corepack pnpm --filter @crm/web test:e2e:smoke
corepack pnpm --filter @crm/web exec vitest run ./tests/e2e/admin-console.spec.tsx
corepack pnpm --filter @crm/web exec vitest run ./src/App.test.tsx --coverage.enabled true
```

## 集成测试前置条件

API integration 依赖 PostgreSQL。开始前至少满足下面两条：

1. `DATABASE_URL` 指向本地测试库或 self-hosted CI 机器上的本机测试库，例如 `postgresql://crm:crm@localhost:5432/crm_test?schema=public`
2. 已执行 migrations

Redis 也必须可达，因为 API 测试环境会显式拒绝非本地 `REDIS_URL`。

本地准备命令：

```powershell
corepack pnpm --filter @crm/api db:migrate
```

如果你只想为测试临时起一个数据库，可沿用仓库的本地依赖方式，先启动本机 PostgreSQL，再执行上面的 migration。

## 失败排查

### `lint` 失败

- API 失败：优先看 Prisma schema 与 migration 是否同步
- Web 失败：优先看 `import.meta` 所在文件是否仍按 CommonJS 方式校验

### `unit` 失败

- 先跑对应包级命令，不要直接重跑全仓
- 如果是 mock 或全局 stub 污染，确认 `apps/api/test/setup.ts` / `apps/web/tests/setup.ts` 是否已加载

### `integration` 失败

- 报 `Can't reach database server at localhost:5432`
  - PostgreSQL 没启动，或 `DATABASE_URL` 不对
- 报 `Refusing to run API tests against a non-local Redis target`
  - `REDIS_URL` 不是本机地址，或本机 Redis 没启动
- 报表不存在/枚举不存在
  - 没有执行最新 migrations，先跑 `corepack pnpm --filter @crm/api db:migrate`
- 只有少数 DB-backed 用例失败，例如 `iam.int.spec.ts` 的 audit log 落库或 `lead-scoring.int.spec.ts` 的 AI evidence 落库
  - 优先检查 PostgreSQL 是否可连，以及 `0003_ai_evidence_persistence.sql` 是否已执行

### `e2e(smoke)` 失败

- 先单跑失败 spec，确认是页面文案变更、路由变更，还是 fetch stub 不匹配
- Web smoke 目前不是浏览器自动化；如果问题只会在真实浏览器出现，需要另开 browser E2E 补充，不要把 jsdom smoke 伪装成浏览器结论

### 覆盖率失败

- 先看命令输出里最低的 metric
- 如果是新增核心逻辑缺少测试，补测试
- 如果只是层级迁移导致统计口径变化，先确认测试是否放错层，而不是先调低阈值

## 失败快照

每次失败都保留下面四样东西：

1. 失败命令原文
2. 第一条失败用例和完整报错
3. 运行时环境变量里和测试相关的值，至少包括 `DATABASE_URL`、`REDIS_URL`
4. 重新验证用的最小复现命令

最小复现命令优先级：

1. 单文件 `vitest run .../specific.spec.ts`
2. 单包命令 `corepack pnpm --filter @crm/api test:int`
3. 只在层级确认后才回到根级 `corepack pnpm test:int`
