# Environment Baseline

本目录是 `dev / staging / prod` 的唯一环境来源，供工程、RevOps 和发布负责人在发布前对照使用。当前仓库约束为本机 `PostgreSQL` 和本机 `Redis`，不提供 Docker 或容器回退路径。

## 使用规则

1. 本地启动时复制对应 `.env` 文件到仓库根目录 `.env`，再启动本机 PostgreSQL/Redis。
2. 三套环境必须使用独立的数据库名、Redis DB、JWT 密钥和 AI 密钥，禁止复用。
3. 当前 dev/staging/prod 均以本机服务演练，`DEV_DEPENDENCY_MODE` 必须保持 `local`。
4. 发布前必须把实际生效值与本目录 `.env` 文件做一次差异检查，并在发布单中记录。
5. 功能开关的默认值以本目录为准；临时覆盖必须写入发布记录并设置回收时间。

## 目录说明

- `dev.env` / `dev.env.template`
  - 本地开发和联调用默认值。
- `staging.env` / `staging.env.template`
  - 预发/UAT 彩排默认值，使用本机 `crm_staging` 与 Redis DB `1`。
- `prod.env` / `prod.env.template`
  - 生产式切换演练默认值，使用本机 `crm_prod` 与 Redis DB `2`，功能开关保持保守关闭。

## 参数隔离要求

| 类别 | dev | staging | prod |
|---|---|---|---|
| `DATABASE_URL` | 本机 `crm_dev` 独立库 | 本机 `crm_staging` 独立库 | 本机 `crm_prod` 独立库 |
| `REDIS_URL` | 本机 Redis DB `0` | 本机 Redis DB `1` | 本机 Redis DB `2` |
| JWT 密钥 | 可用测试密钥 | 独立非生产密钥 | 仅密钥管理系统注入 |
| AI 密钥 | 可用开发 key 或留空降级 | 独立 staging key | 独立 prod key，单独计费与审计 |
| 访问入口 | `localhost:3000/5173/3010` | `localhost:3100/4173/3110` | `localhost:3200/4273/3210` |

## 启动命令与端口

三套环境都依赖已经启动的本机 PostgreSQL 16 和 Redis 7。启动前先确认对应数据库存在，例如 `crm_dev`、`crm_staging`、`crm_prod`。

| 环境 | 环境文件 | 启动命令 | API | Web | Bull Board |
|---|---|---|---|---|---|
| dev | `infra/environments/dev.env` | `Copy-Item infra/environments/dev.env .env -Force; corepack pnpm dev` | `http://localhost:3000` | `http://localhost:5173` | `http://localhost:3010` |
| staging | `infra/environments/staging.env` | `Copy-Item infra/environments/staging.env .env -Force; corepack pnpm dev` | `http://localhost:3100` | `http://localhost:4173` | `http://localhost:3110` |
| prod drill | `infra/environments/prod.env` | `Copy-Item infra/environments/prod.env .env -Force; corepack pnpm dev` | `http://localhost:3200` | `http://localhost:4273` | `http://localhost:3210` |

## 功能开关基线

| 开关 | dev 默认值 | staging 默认值 | prod 默认值 | 说明 |
|---|---|---|---|---|
| `FEATURE_AI_SCORING` | `true` | `true` | `false` | 生产默认关闭，待试点 Go/No-Go 后开启 |
| `FEATURE_AUTO_ROUTING` | `true` | `false` | `false` | 自动路由只在 staging 完成彩排后进入生产 |
| `FEATURE_AUTO_NURTURE` | `false` | `false` | `false` | Foundation 阶段不默认开启，需单独审批 |

## 开关使用约定

灰度范围通过以下变量控制，逗号分隔。对应全局 `FEATURE_*` 为 `false` 时，即使租户或团队命中灰度名单也不会启用。

| 功能 | 租户灰度变量 | 团队灰度变量 |
|---|---|---|
| AI 评分 | `GRAY_RELEASE_AI_SCORING_TENANTS` | `GRAY_RELEASE_AI_SCORING_TEAMS` |
| 自动路由 | `GRAY_RELEASE_AUTO_ROUTING_TENANTS` | `GRAY_RELEASE_AUTO_ROUTING_TEAMS` |
| 自动培育 | `GRAY_RELEASE_AUTO_NURTURE_TENANTS` | `GRAY_RELEASE_AUTO_NURTURE_TEAMS` |

### `FEATURE_AI_SCORING`

- `dev`
  - 允许默认开启；若开发者没有 AI 密钥，可临时改为 `false` 进入规则兜底模式。
- `staging`
  - 默认开启，用于验证模型稳定性、超时、重试与评分解释输出。
- `prod`
  - 上线日默认关闭。
  - 仅在满足 `release-playbook.md` 中的灰度准入条件后，由发布负责人在变更窗口内开启。

### `FEATURE_AUTO_ROUTING`

- `dev`
  - 默认开启，便于工程联调完整链路。
- `staging`
  - 默认关闭；先做人审路由，再做一次自动路由彩排。
- `prod`
  - 默认关闭。
  - 试点首周采用人工分配为主；只有当误分配率和超时率达标时才允许开启。

### `FEATURE_AUTO_NURTURE`

- 三套环境默认均视为高风险自动化。
- Foundation 阶段仅允许在 `dev` 或受控 `staging` 数据集上演练。
- 进入生产前必须满足：
  - 法务/合规确认外联模板边界；
  - 市场与销售共同确认节奏策略；
  - 回滚脚本和任务撤销流程已演练。

## 变更责任

| 项目 | Owner | 审批人 |
|---|---|---|
| 环境参数模板维护 | Engineering + RevOps | Tech Lead |
| 生产功能开关修改 | Release Manager | Sales Owner + RevOps Owner |
| 评分阈值/SLA 修改 | RevOps | Sales Manager |

## 发布前核对清单

1. 环境中不存在跨环境复用的数据库、Redis 或 JWT 密钥。
2. `CORS_ORIGIN` 与 `VITE_API_BASE_URL` 指向当前环境真实域名。
3. `FEATURE_*` 值与本目录基线一致，或已有获批偏差记录。
4. `LEAD_SCORE_THRESHOLD_MQL=60`、`SQL_REVIEW_SLA_HOURS=24` 与业务口径文档一致。
5. `AI_TIMEOUT_MS`、`AI_MAX_RETRIES` 与 staging 压测结果一致。
