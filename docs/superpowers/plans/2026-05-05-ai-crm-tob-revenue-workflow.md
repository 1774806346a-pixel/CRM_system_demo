# AI+CRM ToB Revenue Workflow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个面向大客户 B2B 销售团队的账户中心化营收工作流系统，贯通从线索捕获到商机与管道管理的全链路，并内置 AI 增强能力与归因分析能力。

**Architecture:** 采用前后端分离的模块化单体（Modular Monolith）+ 事件驱动集成架构。核心业务域按 Lead、Account、Contact、SQL Review、Routing、Outreach/Nurture、Opportunity、Attribution、Insights 切分，统一通过 API Gateway 暴露。AI 能力通过可观测的编排层接入（可替换模型/策略），避免业务逻辑与模型调用耦合。

**Tech Stack:** `TypeScript`、`Node.js`、`NestJS`、`PostgreSQL`、`Redis`、`BullMQ`、`Prisma`、`OpenAPI`、`React`、`Vite`、`TanStack Query`、`Playwright`、`Vitest`、`pnpm`、`OpenTelemetry`。

---

## 0. 计划使用说明（绿地适配）

- 本仓库当前已具备脚手架与部分实现，以下路径作为持续维护与补齐任务的基线。
- 每个任务保持小粒度，可独立分配给工程师/子代理，默认 0.5-1 天可完成并验证。
- 分阶段推进：先完成“基础可运行闭环”，再推进“生产级能力”。
- 本计划配套文档（必须同步维护）：
  - `docs/superpowers/plans/2026-05-05-ai-crm-tob-revenue-workflow-dev-setup.md`
  - `docs/superpowers/plans/2026-05-05-ai-crm-tob-revenue-workflow-env.md`
  - `docs/superpowers/plans/2026-05-05-ai-crm-tob-revenue-workflow-runbook.md`

### 0.1 默认本地开发基线（V1 约定）

- Node.js：`20.x LTS`
- pnpm：`9.x`
- PostgreSQL：`16`（默认使用本机服务，连接 `localhost:5432`）
- Redis：`7`（默认使用本机服务，连接 `localhost:6379`）
- 本地依赖策略：必须使用本机 PostgreSQL 与本机 Redis，不使用 Docker 作为开发路径
- API：`http://localhost:3000`（健康检查 `GET /health`）
- Web：`http://localhost:5173`
- API OpenAPI：`http://localhost:3000/docs`
- Queue Dashboard（Bull Board）：`http://localhost:3010`

### 0.2 首日启动顺序（所有工程新人统一）

1. 在仓库根目录执行 `pnpm install`。
2. 在本机启动 PostgreSQL 16 与 Redis 7，并确认 `.env` 中 `DATABASE_URL` / `REDIS_URL` 指向本机服务。
3. 保持 `.env` 中 `DEV_DEPENDENCY_MODE=local`，执行 `pnpm dev`（或 `node scripts/dev-all.mjs`）。
4. `dev-all` 会在依赖连通且 Prisma schema 存在时自动执行 `db:migrate` 与 `db:seed`。
5. 若脚本检测到依赖未启动，先修复本机 PostgreSQL/Redis 连通性，再重新执行。
6. 如本机未安装依赖，先安装并启动本机 PostgreSQL/Redis，再执行启动脚本。
7. 确认 API/Web/Queue Dashboard 全部可访问，并在 Web 中完成“创建线索 -> 查看评分 -> 提交 SQL（模拟）”的主流程冒烟。

---

## 1. 建议仓库结构（先建骨架）

### 1.0 Monorepo 目录职责（固定约定）

| 目录 | 职责 | 维护团队 | 禁止事项 |
|---|---|---|---|
| `apps/api` | NestJS API、领域服务、集成层、队列 worker | 后端 | 不允许放前端组件 |
| `apps/web` | React 前端工作台、Admin/RevOps 控制台、E2E 用例 | 前端 | 不允许直接访问数据库 |
| `packages/domain` | 共享领域类型、状态枚举、口径常量 | 后端+前端 | 不允许依赖框架运行时 |
| `packages/config` | 环境变量 schema、配置加载、默认值 | 平台/后端 | 不允许写业务规则 |
| `packages/ui` | 可复用 UI 组件与 token | 前端 | 不允许放业务页面逻辑 |
| `infra` | 部署模板、监控、环境配置 | 平台/DevOps | 不允许耦合业务代码 |
| `docs/superpowers` | PRD、实施计划、运维与上手文档 | 全团队 | 变更不得绕过评审 |

### Task 1: 初始化 Monorepo 骨架

**Files:**
- Create: `pnpm-workspace.yaml`
- Create: `package.json`
- Create: `tsconfig.base.json`
- Create: `.editorconfig`
- Create: `.gitignore`
- Create: `.env.example`
- Verify: 本机 PostgreSQL/Redis 连接配置与启动脚本
- Create: `README.md`
- Create: `scripts/dev-up.ps1`
- Create: `scripts/dev-down.ps1`
- Create: `scripts/dev-reset.ps1`
- Create: `scripts/dev-up.cmd`
- Create: `scripts/dev-down.cmd`

- [x] Step 1: 创建工作区与根脚本（`dev`、`dev:api`、`dev:web`、`test`、`lint`、`build`、`db:migrate`、`db:seed`）。
- [x] Step 2: 在根 `package.json` 增加一键启动脚本 `dev:all`，默认检查本机 PostgreSQL/Redis 连通性，并串联迁移、seed、前后端并行启动。
- [x] Step 3: 配置统一 TypeScript 基础配置与 path alias（`@crm/domain`、`@crm/config`、`@crm/ui`）。
- [x] Step 4: 写入本机依赖（Postgres/Redis）连接约定，固定 localhost 端口与 `.env` 配置。
- [x] Step 5: 创建 `scripts/dev-up.ps1` 与 `scripts/dev-up.cmd`，默认连接本机 PostgreSQL/Redis。
- [x] Step 6: 明确本机依赖由本机服务管理器停止，仓库脚本不管理数据库/Redis 生命周期。
- [x] Step 7: 创建 `scripts/dev-reset.ps1`，执行 `down -v` + 重新迁移 + seed（仅本地开发）。
- [x] Step 8: 验证 `pnpm -r test` 在空包和最小脚手架下可执行。

### Task 1.5: 开发脚手架验收（启动与联调）

**Files:**
- Update: `README.md`
- Update: `.env.example`
- Create: `docs/local-start-checklist.md`

- [x] Step 1: 在 `README.md` 写入“3 分钟启动”命令和预期访问地址（`localhost:3000/health`、`localhost:5173`、`localhost:3010`）。
- [x] Step 2: 在 `.env.example` 写入必填变量与默认值，并标注“禁止提交真实密钥”。
- [x] Step 3: 输出 `docs/local-start-checklist.md`，定义首日验收项与失败排查入口。
- [x] Step 4: 新人机器冷启动验证（不依赖本机全局工具）并记录耗时。

### Task 2: 创建应用与包目录

**Files:**
- Create: `apps/api/package.json`
- Create: `apps/api/src/main.ts`
- Create: `apps/web/package.json`
- Create: `apps/web/src/main.tsx`
- Create: `packages/domain/package.json`
- Create: `packages/domain/src/index.ts`
- Create: `packages/config/package.json`
- Create: `packages/config/src/index.ts`
- Create: `packages/ui/package.json`
- Create: `packages/ui/src/index.ts`

- [x] Step 1: 建立 `apps/*` 与 `packages/*` 目录边界，并在根 `pnpm-workspace.yaml` 注册。
- [x] Step 2: 启动最小 API 健康检查路由（`GET /health` 返回 `{"status":"ok"}`）。
- [x] Step 3: 启动最小 Web 壳应用，首页显示当前 API 基地址与环境标记。
- [x] Step 4: 增加反向代理约定：Web 通过 `VITE_API_BASE_URL=http://localhost:3000` 访问 API。
- [x] Step 5: 验证 `api` 与 `web` 均可本地启动，且 Web 调用健康检查接口成功。

---

## 2. 分阶段里程碑（Foundation -> Production）

### Foundation 阶段（可运行业务闭环）

1. 线索进入系统并标准化。
2. 自动匹配到账户并进行 AI 富化/评分。
3. 路由给销售并形成外联/培育任务（含人工确认与草稿差异留痕）。
4. 线索转 SQL（独立对象+经理审核流），审核通过后进入商机与管道看板。
5. 可查看基础归因与漏斗转化（Valid Lead->MQL->SQL->Opportunity）。

### Production 阶段（企业级可运营）

1. 完整权限与审计、SLA、回放与补偿。
2. 高可用队列、重试策略、幂等保障。
3. 深化 AI 治理（评估、提示词版本、人工复核）。
4. 细粒度归因、预测分析、经营驾驶舱。
5. 灰度上线、迁移工具、可观测性与告警体系。

---

## 3. 基础数据模型任务（Data Model）

### Task 2.5: 冻结业务口径与状态机（实施前置）

**Files:**
- Create: `docs/domain/funnel-definitions.md`
- Create: `docs/domain/sql-review-policy.md`
- Create: `docs/domain/lead-routing-policy.md`
- Create: `apps/api/src/modules/shared/funnel-definition.ts`

- [x] Step 1: 固化 Valid Lead、MQL、SQL、Opportunity 定义与字段口径（与 PRD V1 一致）。
- [x] Step 2: 固化 MQL 判定阈值、SQL 必填证据、SQL 审核 SLA、退回原因枚举与默认值。
- [x] Step 3: 输出状态机迁移图（Lead -> MQL -> SQL_PENDING_REVIEW -> SQL_APPROVED/REJECTED -> Opportunity）。
- [x] Step 4: 输出线索路由优先级（区域 > 行业 > 客户等级 > 负载 > 手动覆盖）。
- [x] Step 5: 评审通过后作为后续 API 与报表唯一口径来源。

### Task 3: 定义核心实体 Schema（第一批）

**Files:**
- Create: `apps/api/prisma/schema.prisma`
- Create: `apps/api/prisma/migrations/0001_init_core.sql`
- Create: `apps/api/src/modules/lead/lead.entity.ts`
- Create: `apps/api/src/modules/account/account.entity.ts`
- Create: `apps/api/src/modules/contact/contact.entity.ts`
- Create: `apps/api/src/modules/sql/sql.entity.ts`
- Create: `apps/api/src/modules/opportunity/opportunity.entity.ts`

- [x] Step 1: 定义 `Lead/Account/Contact/SQL/Opportunity` 字段与主外键。
- [x] Step 2: 增加去重字段（邮箱域名、公司名规范化哈希、来源指纹）。
- [x] Step 3: 增加状态机字段（leadStatus/sqlReviewStatus/opportunityStage）。
- [x] Step 4: 增加 `tenantId`、`createdAt`、`updatedAt`、`deletedAt`、`sourceSystem`、`sourceRecordId` 基础列。
- [x] Step 5: 执行迁移并验证建表成功。
- [x] Step 6: 使用最小 seed 创建 1 个账户、3 条线索、1 条 SQL、1 条商机，验证查询可回显。

### Task 4: 定义流程与归因模型（第二批）

**Files:**
- Create: `apps/api/src/modules/routing/routing-rule.entity.ts`
- Create: `apps/api/src/modules/outreach/outreach-task.entity.ts`
- Create: `apps/api/src/modules/outreach/nurture-sequence.entity.ts`
- Create: `apps/api/src/modules/outreach/outreach-message-revision.entity.ts`
- Create: `apps/api/src/modules/ai/ai-decision-log.entity.ts`
- Create: `apps/api/src/modules/attribution/attribution-touch.entity.ts`
- Create: `apps/api/src/modules/insights/funnel-snapshot.entity.ts`
- Create: `apps/api/prisma/migrations/0002_workflow_analytics.sql`

- [x] Step 1: 增加路由规则与命中记录表。
- [x] Step 2: 增加触达任务、培育序列与序列实例表。
- [x] Step 3: 增加 AI 决策日志（模型版本、提示词版本、输入摘要哈希、置信度、人工确认状态）。
- [x] Step 4: 增加触达草稿差异历史（原建议/最终发送/编辑人/时间）。
- [x] Step 5: 增加触点归因与漏斗快照表（按 Valid Lead->MQL->SQL->Opportunity 固定口径）。
- [x] Step 6: 增加异步重放表/事件游标表，支持幂等与补偿。
- [x] Step 7: 验证外键与索引覆盖常用查询。

---

## 4. 后端/API 任务（按业务主链路切片）

### Task 5: Lead Center API（线索采集与标准化）

**Files:**
- Create: `apps/api/src/modules/lead/lead.controller.ts`
- Create: `apps/api/src/modules/lead/lead.service.ts`
- Create: `apps/api/src/modules/lead/dto/create-lead.dto.ts`
- Create: `apps/api/src/modules/lead/normalizers/lead-normalizer.ts`
- Create: `apps/api/test/lead.int.spec.ts`

- [x] Step 1: 实现 `POST /leads` 与 `GET /leads/:id`。
- [x] Step 2: 实现字段标准化（邮箱、电话、公司名、渠道）。
- [x] Step 3: 增加去重策略（同来源指纹+时间窗口）。
- [x] Step 4: 写入线索入站事件并触发后续异步富化。
- [x] Step 5: 编写集成测试覆盖正常/重复/脏数据场景。

### Task 6: Account Matching API（账户匹配）

**Files:**
- Create: `apps/api/src/modules/account-match/account-match.service.ts`
- Create: `apps/api/src/modules/account-match/match-strategies/domain-strategy.ts`
- Create: `apps/api/src/modules/account-match/match-strategies/name-fuzzy-strategy.ts`
- Create: `apps/api/src/modules/account-match/account-match.controller.ts`
- Create: `apps/api/test/account-match.int.spec.ts`

- [x] Step 1: 实现域名精准匹配策略。
- [x] Step 2: 实现公司名模糊匹配策略。
- [x] Step 3: 输出匹配置信度与候选账户。
- [x] Step 4: 支持人工改绑并写入冲突仲裁队列。
- [x] Step 5: 测试“未匹配/单匹配/多候选”三类结果。

### Task 6.5: Account 360 API（账户全景聚合）

**Files:**
- Create: `apps/api/src/modules/account/account-360.controller.ts`
- Create: `apps/api/src/modules/account/account-360.service.ts`
- Create: `apps/api/src/modules/account/account-summary.query.ts`
- Create: `apps/api/test/account-360.int.spec.ts`

- [x] Step 1: 实现 `GET /accounts/:id/360` 聚合账户基础信息、活跃线索、联系人、SQL、商机、最近互动。
- [x] Step 2: 提供“关键关系缺口”与“最近风险信号”字段供销售工作台消费。
- [x] Step 3: 增加账户视角时间线（线索进入、SQL 审核、阶段推进）查询。
- [x] Step 4: 约定前端默认访问地址 `http://localhost:5173/accounts/:id`。
- [x] Step 5: 集成测试验证跨模块聚合一致性与权限过滤。

### Task 6.6: Contact Graph API（联系人关系图谱）

**Files:**
- Create: `apps/api/src/modules/contact-graph/contact-graph.controller.ts`
- Create: `apps/api/src/modules/contact-graph/contact-graph.service.ts`
- Create: `apps/api/src/modules/contact-graph/influence-scoring.ts`
- Create: `apps/api/test/contact-graph.int.spec.ts`

- [x] Step 1: 构建账户内联系人关系（角色、影响力、最近互动强度）。
- [x] Step 2: 输出“已覆盖角色/缺失角色”与推荐触达对象。
- [x] Step 3: 支持按商机阶段返回关键干系人建议列表。
- [x] Step 4: 测试联系人合并、角色变更、关系重算场景。
- [x] Step 5: 支持联系人图谱在 `Account 360` 页面联动刷新。

### Task 7: Routing Engine API（分配与路由）

**Files:**
- Create: `apps/api/src/modules/routing/routing.controller.ts`
- Create: `apps/api/src/modules/routing/routing.service.ts`
- Create: `apps/api/src/modules/routing/rule-evaluator.ts`
- Create: `apps/api/test/routing.int.spec.ts`

- [x] Step 1: 实现基于地区、行业、评分、账户等级的规则匹配。
- [x] Step 2: 输出 owner 与队列（SDR/AE/培育池）。
- [x] Step 3: 添加幂等 key 防止重复分配。
- [x] Step 4: 路由失败时进入人工待审队列并记录原因。
- [x] Step 5: 用测试验证规则优先级与冲突解析。

### Task 8: Opportunity Hub API（SQL 转商机）

**Files:**
- Create: `apps/api/src/modules/opportunity/opportunity.controller.ts`
- Create: `apps/api/src/modules/opportunity/opportunity.service.ts`
- Create: `apps/api/src/modules/opportunity/stage-machine.ts`
- Create: `apps/api/test/opportunity.int.spec.ts`

- [x] Step 1: 实现 `POST /opportunities`（从 SQL 转化）。
- [x] Step 2: 实现管道阶段流转校验。
- [x] Step 3: 实现赢单/丢单原因记录。
- [x] Step 4: 与 SQL 审核通过状态做硬绑定。
- [x] Step 5: 测试非法跳阶段与并发更新。

### Task 8.5: SQL Domain API（资格认定与经理审核）

**Files:**
- Create: `apps/api/src/modules/sql-review/sql-review.controller.ts`
- Create: `apps/api/src/modules/sql-review/sql-review.service.ts`
- Create: `apps/api/src/modules/sql-review/dto/submit-sql.dto.ts`
- Create: `apps/api/src/modules/sql-review/dto/review-sql.dto.ts`
- Create: `apps/api/test/sql-review.int.spec.ts`

- [x] Step 1: 实现 `POST /sqls`（从 MQL/Lead 提交 SQL），强制校验资格证据必填。
- [x] Step 2: 实现 `POST /sqls/:id/review`（经理通过/退回）及 24 小时 SLA 超时标记。
- [x] Step 3: 仅允许 `SQL_APPROVED` 调用 `POST /opportunities` 创建商机。
- [x] Step 4: 退回后自动创建回补任务并回写销售队列。
- [x] Step 5: 测试提交缺证据、审核退回重提、越权审核、超时未审四类场景。

### Task 8.6: Outreach & Nurture API（触达与培育编排）

**Files:**
- Create: `apps/api/src/modules/outreach/outreach.controller.ts`
- Create: `apps/api/src/modules/outreach/nurture.controller.ts`
- Create: `apps/api/src/modules/outreach/nurture-orchestrator.service.ts`
- Create: `apps/api/src/modules/outreach/diff-tracker.service.ts`
- Create: `apps/api/test/outreach-nurture.int.spec.ts`

- [x] Step 1: 实现多轮触达任务编排（首触达、提醒、回访）与队列调度。
- [x] Step 2: 实现草稿编辑后差异比对留痕（原建议 vs 最终发送）。
- [x] Step 3: 回写触达结果（送达/打开/回复/预约）并驱动线索/SQL 状态更新。
- [x] Step 4: 支持序列暂停、恢复、改期与人工插入步骤。
- [x] Step 5: 测试序列暂停恢复、重复发送防重、人工改写后发送审计链路。

---

## 5. AI 编排任务（AI Copilot Center）

### Task 9: AI 编排层基础

**Files:**
- Create: `apps/api/src/modules/ai/ai.module.ts`
- Create: `apps/api/src/modules/ai/ai-orchestrator.service.ts`
- Create: `apps/api/src/modules/ai/providers/llm-provider.interface.ts`
- Create: `apps/api/src/modules/ai/providers/openai-provider.ts`
- Create: `apps/api/src/modules/ai/prompts/lead-enrichment.prompt.ts`
- Create: `apps/api/test/ai-orchestrator.unit.spec.ts`

- [x] Step 1: 抽象模型提供方接口，支持后续替换。
- [x] Step 2: 编排“输入清洗 -> 提示词 -> 输出校验”链路。
- [x] Step 3: 为每次 AI 调用记录 provenance（模型版本、提示词版本、输入摘要哈希、输出置信度、调用耗时）。
- [x] Step 4: 定义超时、重试、降级（返回规则引擎结果）。
- [x] Step 5: 暴露最小调试端点供本地联调查看 provenance。
- [x] Step 6: 单测覆盖成功、超时、无效 JSON 三类响应。

### Task 10: AI 富化与评分服务

**Files:**
- Create: `apps/api/src/modules/ai/use-cases/enrich-lead.usecase.ts`
- Create: `apps/api/src/modules/ai/use-cases/score-lead.usecase.ts`
- Create: `apps/api/src/modules/ai/schemas/enrichment.schema.ts`
- Create: `apps/api/src/modules/ai/schemas/scoring.schema.ts`
- Create: `apps/api/test/lead-scoring.int.spec.ts`

- [x] Step 1: 实现线索富化（公司规模、行业、技术栈信号）。
- [x] Step 2: 实现评分输出（0-100）+ 解释因子。
- [x] Step 3: 落库富化证据与模型版本，并写入人工确认状态（已确认/已覆盖/待确认）。
- [x] Step 4: 为低置信度结果自动进入人工复核队列。
- [x] Step 5: 评分结果默认驱动路由候选而非静默覆盖。
- [x] Step 6: 集成测试验证评分可驱动路由规则与人工复核分流。

---

## 6. 前端工作台任务（Sales Workspace + 运营台）

### Task 11: 前端路由与布局壳

**Files:**
- Create: `apps/web/src/app/router.tsx`
- Create: `apps/web/src/app/layouts/main-layout.tsx`
- Create: `apps/web/src/pages/lead-center.page.tsx`
- Create: `apps/web/src/pages/account-360.page.tsx`
- Create: `apps/web/src/pages/sales-workspace.page.tsx`

- [x] Step 1: 建立主导航（Lead Center/Account 360/Sales Workspace/Opportunity Hub/Insights）。
- [x] Step 2: 添加受保护路由壳与空状态页。
- [x] Step 3: 接入 API client 基础层。
- [x] Step 4: 约定前端本地默认入口 `http://localhost:5173/`，登录页 `http://localhost:5173/login`。
- [x] Step 5: 验证页面切换与鉴权跳转。

### Task 12: Lead Center 页面

**Files:**
- Create: `apps/web/src/features/leads/lead-list.tsx`
- Create: `apps/web/src/features/leads/lead-detail-drawer.tsx`
- Create: `apps/web/src/features/leads/lead-status-badge.tsx`
- Create: `apps/web/src/features/leads/api.ts`
- Create: `apps/web/tests/e2e/lead-center.spec.ts`

- [x] Step 1: 实现线索列表、筛选、排序。
- [x] Step 2: 实现详情侧栏（标准化字段、匹配账户、评分解释）。
- [x] Step 3: 增加手动重跑匹配/评分入口。
- [x] Step 4: 标注待处理/已处理/待复核三种状态。
- [x] Step 5: E2E 验证从新增线索到分配结果可见。

### Task 12.5: Account 360 + Contact Graph 页面

**Files:**
- Create: `apps/web/src/features/accounts/account-overview.tsx`
- Create: `apps/web/src/features/accounts/account-timeline.tsx`
- Create: `apps/web/src/features/contacts/contact-graph-panel.tsx`
- Create: `apps/web/src/features/accounts/api.ts`
- Create: `apps/web/tests/e2e/account-360.spec.ts`

- [x] Step 1: 实现账户全景卡片（线索、SQL、商机、最近互动、风险信号）。
- [x] Step 2: 实现联系人图谱视图与“关键角色缺口”提示。
- [x] Step 3: 支持从 Account 360 一键跳转到 Sales Workspace 发起触达。
- [x] Step 4: 约定 `localhost` 下的联动跳转与返回参数（`accountId`、`leadId`）。
- [x] Step 5: E2E 验证账户聚合数据与后端 `GET /accounts/:id/360` 一致。

### Task 12.6: Sales Workspace + Nurture 页面

**Files:**
- Create: `apps/web/src/features/workspace/work-queue.tsx`
- Create: `apps/web/src/features/workspace/outreach-composer.tsx`
- Create: `apps/web/src/features/workspace/draft-diff-viewer.tsx`
- Create: `apps/web/src/features/workspace/nurture-sequence-panel.tsx`
- Create: `apps/web/tests/e2e/sales-workspace.spec.ts`

- [x] Step 1: 实现销售工作队列（待触达、待跟进、待补证据 SQL）。
- [x] Step 2: 实现触达编辑器与 AI 草稿差异对比视图（发送前确认）。
- [x] Step 3: 实现培育序列配置与任务时间轴（暂停/恢复/改期）。
- [x] Step 4: 实现“待审核发送”与“立即发送”两种动作态。
- [x] Step 5: E2E 验证“草稿生成 -> 人工改写 -> 发送 -> 回写结果”闭环。

### Task 12.7: SQL 审核工作台页面

**Files:**
- Create: `apps/web/src/features/sql/sql-review-queue.tsx`
- Create: `apps/web/src/features/sql/sql-evidence-panel.tsx`
- Create: `apps/web/src/features/sql/sql-review-modal.tsx`
- Create: `apps/web/src/features/sql/api.ts`
- Create: `apps/web/tests/e2e/sql-review.spec.tsx`

- [x] Step 1: 实现 SQL 审核队列（待审、已通过、已退回、超时）。
- [x] Step 2: 展示结构化资格证据与最近互动摘要，支持经理审批/退回。
- [x] Step 3: 审核通过后可一键创建商机，退回需填写原因并回到销售队列。
- [x] Step 4: 显示 24 小时 SLA 倒计时与超时告警状态。
- [x] Step 5: E2E 验证 SQL 提交、经理审核、商机创建权限链路。

### Task 13: Opportunity Hub 页面

**Files:**
- Create: `apps/web/src/features/opps/pipeline-board.tsx`
- Create: `apps/web/src/features/opps/opportunity-detail.tsx`
- Create: `apps/web/src/features/opps/stage-transition-modal.tsx`
- Create: `apps/web/src/features/opps/api.ts`
- Create: `apps/web/tests/e2e/opportunity-hub.spec.ts`

- [x] Step 1: 实现管道看板（阶段列 + 拖拽）。
- [x] Step 2: 实现阶段变更弹窗（校验必填字段）。
- [x] Step 3: 显示阶段历史与责任人。
- [x] Step 4: 约定阶段变更的默认理由字典与回退逻辑。
- [x] Step 5: E2E 验证 SQL->商机->推进->赢单链路。

---

## 7. 集成与异步任务（Workflow Runtime）

### Task 14: 事件总线与队列任务

**Files:**
- Create: `apps/api/src/modules/events/domain-events.ts`
- Create: `apps/api/src/modules/events/event-bus.service.ts`
- Create: `apps/api/src/modules/queues/queue.module.ts`
- Create: `apps/api/src/modules/queues/jobs/lead-enrichment.job.ts`
- Create: `apps/api/src/modules/queues/jobs/routing.job.ts`
- Create: `apps/api/test/workflow-runtime.int.spec.ts`

- [x] Step 1: 定义关键领域事件（LeadCaptured/LeadMatched/LeadScored/Routed/SQLConverted）。
- [x] Step 2: 发布线索创建后异步任务链。
- [x] Step 3: 增加重试、死信队列、可重放接口。
- [x] Step 4: 为每个事件定义 payload schema、幂等 key 与版本号。
- [x] Step 5: 测试消息乱序与重复消费幂等。

### Task 15: 外部系统连接器（营销与销售触达）

**Files:**
- Create: `apps/api/src/modules/integrations/hubspot/hubspot.connector.ts`
- Create: `apps/api/src/modules/integrations/salesforce/salesforce.connector.ts`
- Create: `apps/api/src/modules/integrations/email/email.connector.ts`
- Create: `apps/api/src/modules/integrations/webhook/webhook.controller.ts`
- Create: `apps/api/test/integrations.contract.spec.ts`

- [x] Step 1: 建立统一连接器接口与鉴权配置。
- [x] Step 2: 实现入站 webhook 线索接入。
- [x] Step 3: 实现出站状态同步（SQL/Opportunity Stage）。
- [x] Step 4: 为 HubSpot/Salesforce/Email/Webhook 分别定义最小可用字段集。
- [x] Step 5: 契约测试保证字段映射稳定。

### Task 15.5: 主数据归属与字段映射治理

**Files:**
- Create: `apps/api/src/modules/integrations/field-mapping/field-mapping.entity.ts`
- Create: `apps/api/src/modules/integrations/field-mapping/field-mapping.service.ts`
- Create: `apps/api/src/modules/integrations/conflicts/conflict-queue.entity.ts`
- Create: `apps/api/src/modules/integrations/conflicts/conflict-resolver.service.ts`
- Create: `apps/api/test/integration-conflicts.int.spec.ts`

- [x] Step 1: 定义对象级 source-of-truth 配置（Lead/Account/Contact/SQL/Opportunity）。
- [x] Step 2: 实现字段级映射与优先级规则。
- [x] Step 3: 将 owner、accountId、opportunityStage 等高风险字段写入冲突队列而非静默覆盖。
- [x] Step 4: 记录冲突原因、仲裁人、仲裁时间与最终写回值。
- [x] Step 5: 集成测试验证双向同步冲突仲裁结果。

### Task 15.6: 历史数据迁移与试点导入工具

**Files:**
- Create: `apps/api/src/modules/migration/migration.controller.ts`
- Create: `apps/api/src/modules/migration/import-jobs/import-leads.job.ts`
- Create: `apps/api/src/modules/migration/import-jobs/import-accounts.job.ts`
- Create: `apps/api/src/modules/migration/csv-mapper.service.ts`
- Create: `apps/api/test/migration.int.spec.ts`
- Create: `docs/data-migration-playbook.md`

- [x] Step 1: 实现 CSV/CRM 导出文件的字段映射与预校验。
- [x] Step 2: 支持导入活跃账户、联系人、近 12 个月有效线索与关键商机摘要。
- [x] Step 3: 对重复账户、owner 缺失、无效阶段值生成人工审核报告。
- [x] Step 4: 支持 dry-run、正式导入、回滚三种模式。
- [x] Step 5: 输出试点租户导入 runbook 与回滚步骤。

---

## 8. 分析与洞察任务（Revenue Insights）

### Task 16: 归因计算与漏斗快照任务

**Files:**
- Create: `apps/api/src/modules/attribution/attribution.service.ts`
- Create: `apps/api/src/modules/attribution/models/first-touch.model.ts`
- Create: `apps/api/src/modules/attribution/models/multi-touch.model.ts`
- Create: `apps/api/src/modules/insights/funnel.service.ts`
- Create: `apps/api/test/attribution.int.spec.ts`

- [x] Step 1: 实现首触归因（Foundation 默认）。
- [x] Step 2: 实现多触归因（Production 扩展）。
- [x] Step 3: 定时生成漏斗快照（Lead->MQL->SQL->Opp->Win）。
- [x] Step 4: 将归因时间窗、触点优先级、去重规则写入配置表。
- [x] Step 5: 验证归因口径与时间窗口参数。

### Task 17: 经营看板 API 与前端

**Files:**
- Create: `apps/api/src/modules/insights/insights.controller.ts`
- Create: `apps/api/src/modules/insights/insights.query.ts`
- Create: `apps/web/src/pages/revenue-insights.page.tsx`
- Create: `apps/web/src/features/insights/funnel-chart.tsx`
- Create: `apps/web/src/features/insights/source-efficiency-table.tsx`
- Create: `apps/web/tests/e2e/revenue-insights.spec.ts`

- [x] Step 1: 暴露漏斗、来源效率、账户层转化率 API。
- [x] Step 2: 实现看板页图表与筛选器（时间、行业、来源）。
- [x] Step 3: 展示“内容/营销来源获客效率”核心指标。
- [x] Step 4: 约定默认首页显示近 30 天数据，支持一键切换近 7/90 天。
- [x] Step 5: E2E 验证筛选参数与后端口径一致。

### Task 17.5: ROI 与成本治理看板

**Files:**
- Create: `apps/api/src/modules/insights/roi-metrics.service.ts`
- Create: `apps/api/src/modules/insights/ai-cost-metrics.service.ts`
- Create: `apps/web/src/features/insights/roi-summary-cards.tsx`
- Create: `apps/web/src/features/insights/ai-cost-table.tsx`
- Create: `apps/api/test/roi-metrics.int.spec.ts`

- [x] Step 1: 计算新增 pipeline 金额、每 SQL 成本、每 Opportunity 成本、人均节省工时等指标。
- [x] Step 2: 汇总 AI 调用成本到线索、SQL、Opportunity 三级。
- [x] Step 3: 在 Insights 页面展示 ROI 与成本护栏卡片。
- [x] Step 4: 在卡片中显示默认阈值与红黄绿状态。
- [x] Step 5: 验证成本口径与归因时间窗口一致。

---

## 9. 身份、权限与审计任务（Auth & Permissions）

### Task 18: 身份认证与会话

**Files:**
- Create: `apps/api/src/modules/auth/auth.controller.ts`
- Create: `apps/api/src/modules/auth/auth.service.ts`
- Create: `apps/api/src/modules/auth/jwt.strategy.ts`
- Create: `apps/web/src/features/auth/login.page.tsx`
- Create: `apps/api/test/auth.int.spec.ts`

- [x] Step 1: 实现邮箱+SSO（预留）登录。
- [x] Step 2: 实现 JWT + Refresh Token 会话机制。
- [x] Step 3: 前端接入登录/登出与过期刷新。
- [x] Step 4: 默认本地使用开发态测试账户，生产态保留 SSO 接口位。
- [x] Step 5: 测试 token 过期、撤销、重放攻击场景。

### Task 19: RBAC + 数据范围控制 + 审计日志

**Files:**
- Create: `apps/api/src/modules/iam/roles.enum.ts`
- Create: `apps/api/src/modules/iam/permissions.matrix.ts`
- Create: `apps/api/src/modules/iam/data-scope.guard.ts`
- Create: `apps/api/src/modules/audit/audit-log.entity.ts`
- Create: `apps/api/src/modules/audit/audit.interceptor.ts`
- Create: `apps/api/test/iam.int.spec.ts`

- [x] Step 1: 定义角色（Admin/MarketingOps/SDR/AE/Manager/RevOps）。
- [x] Step 2: 实现资源级权限校验（Lead/Account/Opp）。
- [x] Step 3: 实现数据范围（本人、团队、全局）。
- [x] Step 4: 定义审计日志最小字段（actor、action、resource、before/after、requestId）。
- [x] Step 5: 记录关键动作审计日志并可查询。

### Task 19.5: RevOps/Admin 管理台

**Files:**
- Create: `apps/web/src/pages/admin-console.page.tsx`
- Create: `apps/web/src/features/admin/routing-rules-editor.tsx`
- Create: `apps/web/src/features/admin/scoring-weights-editor.tsx`
- Create: `apps/web/src/features/admin/field-mapping-console.tsx`
- Create: `apps/web/src/features/admin/prompt-version-console.tsx`
- Create: `apps/web/tests/e2e/admin-console.spec.ts`

- [x] Step 1: 提供 MQL/SQL 口径、退回原因枚举、SLA 阈值的只读版本展示。
- [x] Step 2: 提供评分权重、路由规则、字段映射的配置与发布入口。
- [x] Step 3: 提供提示词版本、规则版本、冲突队列的查看与审批入口。
- [x] Step 4: 提供配置发布前预览、回滚与变更备注。
- [x] Step 5: E2E 验证 RevOps 角色仅可操作治理配置，不可越权访问业务数据。

---

## 10. 测试与质量门禁任务

### Task 20: 测试分层与 CI

**Files:**
- Create: `.github/workflows/ci.yml`
- Create: `apps/api/test/setup.ts`
- Create: `apps/web/tests/setup.ts`
- Create: `docs/testing-strategy.md`

- [x] Step 1: 定义单元/集成/E2E 分层标准。
- [x] Step 2: 在 CI 中串行执行 `lint -> unit -> int -> e2e(smoke)`。
- [x] Step 3: 配置最低覆盖率门槛（核心域服务优先）。
- [x] Step 4: 明确本地复现命令（按包执行，避免全量重复跑）。
- [x] Step 5: 输出失败快照与可复现命令。

### Task 21: 端到端主流程冒烟

**Files:**
- Create: `apps/web/tests/e2e/main-revenue-workflow.spec.ts`
- Create: `apps/api/test/fixtures/main-workflow.seed.ts`

- [x] Step 1: 构造固定测试种子（线索、账户、规则）。
- [x] Step 2: 编写主流程 E2E：捕获 -> 匹配 -> 评分 -> 路由 -> SQL -> Opp。
- [x] Step 3: 验证关键指标写入（归因、漏斗）。
- [x] Step 4: 约定 seed 只在本地和 CI smoke 使用，不进入生产脚本。
- [x] Step 5: 作为发布前阻断用例。

### Task 21.5: 非功能验收（SLA/性能/容量/审计）

**Files:**
- Create: `apps/api/test/nonfunc/lead-pipeline.sla.spec.ts`
- Create: `apps/api/test/nonfunc/sql-review.sla.spec.ts`
- Create: `apps/api/test/nonfunc/batch-ops.capacity.spec.ts`
- Create: `apps/api/test/nonfunc/audit-traceability.spec.ts`
- Create: `docs/non-functional-validation.md`

- [x] Step 1: 压测线索核心链路并验证 SLA：P95 <= 120s、P99 <= 300s。
- [x] Step 2: 验证路由完成时延 SLA：P95 <= 30s。
- [x] Step 3: 验证 SQL 审核 24 小时超时告警与升级链路。
- [x] Step 4: 验证批量操作容量（单次 >= 200 条）与失败补偿策略。
- [x] Step 5: 抽样验证 AI 建议与人工修改审计链路可追溯（含草稿 diff）。
- [x] Step 6: 为失败项输出可复现命令与日志定位点。

---

## 11. 可观测性、稳定性与上线任务（Rollout）

### Task 22: 可观测性基线

**Files:**
- Create: `apps/api/src/observability/logger.ts`
- Create: `apps/api/src/observability/tracing.ts`
- Create: `apps/api/src/observability/metrics.ts`
- Create: `infra/grafana/dashboards/revenue-workflow.json`
- Create: `docs/observability-runbook.md`

- [x] Step 1: 增加结构化日志与请求追踪 ID。
- [x] Step 2: 对 AI、队列、外部连接器打关键指标。
- [x] Step 3: 搭建错误率/延时/队列积压仪表盘。
- [x] Step 4: 在 `localhost:3010` 暴露 Bull Board 与运行态队列查看页。
- [x] Step 5: 编写告警与值班处理手册。

### Task 23: 发布策略与环境分层

**Files:**
- Create: `infra/environments/dev.env`
- Create: `infra/environments/staging.env`
- Create: `infra/environments/prod.env`
- Create: `docs/release-playbook.md`
- Create: `docs/rollback-playbook.md`

- [x] Step 1: 建立 dev/staging/prod 参数隔离。
- [x] Step 2: 配置功能开关（AI 评分、自动路由、自动培育）。
- [x] Step 3: 采用灰度发布（按租户/团队）验证稳定性。
- [x] Step 4: 明确 dev/staging/prod 启动命令与端口映射差异。
- [x] Step 5: 演练回滚流程与数据补偿流程。

### Task 23.5: 客户上线与试点运营 Runbook

**Files:**
- Create: `docs/customer-onboarding-playbook.md`
- Create: `docs/pilot-cutover-checklist.md`
- Create: `docs/revops-operating-rhythm.md`

- [x] Step 1: 定义客户上线前置清单（字段映射、角色梳理、口径冻结、渠道接入）。
- [x] Step 2: 定义试点团队启用步骤、双轨运行规则与退出条件。
- [x] Step 3: 定义每周/每月/每季度 RevOps 运营节奏。
- [x] Step 4: 形成客户培训、首日值守、试点复盘模板与故障上报路径。
- [x] Step 5: 明确 Sales/Marketing/RevOps/AE/SDR/Presales 对应的 Markdown 入口。

---

## 12. 生产级增强任务（Foundation 之后）

### Task 24: AI 治理与评估

**Files:**
- Create: `apps/api/src/modules/ai/evals/eval-runner.ts`
- Create: `apps/api/src/modules/ai/evals/datasets/lead-quality.dataset.json`
- Create: `apps/api/src/modules/ai/prompt-registry/prompt-version.entity.ts`
- Create: `docs/ai-governance.md`

- [x] Step 1: 建立提示词版本注册与回滚机制。
- [x] Step 2: 构建离线评估集（评分一致性、解释可用性）。
- [x] Step 3: 引入人工复核队列处理低置信度结果。
- [x] Step 4: 设定模型漂移告警阈值。
- [x] Step 5: 约定人工复核 SLA 与升级负责人。

### Task 25: 多租户与数据隔离（企业级）

**Files:**
- Create: `apps/api/src/modules/tenant/tenant-context.middleware.ts`
- Create: `apps/api/src/modules/tenant/tenant.guard.ts`
- Create: `apps/api/src/modules/tenant/tenant.entity.ts`
- Create: `apps/api/test/tenant-isolation.int.spec.ts`

- [x] Step 1: 为所有核心表添加 `tenantId` 与索引。
- [x] Step 2: 请求级注入租户上下文。
- [x] Step 3: 查询层统一附加租户过滤。
- [x] Step 4: 测试跨租户数据不可见性。
- [x] Step 5: 明确仅在 Phase 2+ 启用多租户生产隔离。

---

## 13. 依赖关系与执行顺序（必须遵守）

1. Task 1-2 必须先完成（工程骨架）。
2. Task 2.5 必须在 Task 3-4 之前完成（冻结漏斗口径、SQL 审核策略与状态机）。
3. Task 3-4 完成后再做 Task 5-8.6（API 依赖数据模型与审计结构）。
4. Task 8.5（SQL 审核域）必须先于 Task 8（Opportunity）完成并联调“仅审核通过可建商机”。
5. Task 6.5/6.6（Account 360/Contact Graph）依赖 Task 3-6；Task 12.5 依赖其 API 稳定。
6. Task 8.6（Outreach/Nurture）依赖 Task 7、Task 9-10；Task 12.6 依赖其 API 稳定。
7. Task 9-10 依赖 Task 5-6（AI 输入来自线索与账户匹配结果），且需落库 provenance 后才可进入前端联调。
8. Task 14 依赖 Task 5-10、Task 8.5、Task 8.6（异步编排串接业务能力）。
9. Task 11-13、Task 12.5-12.7 与对应后端模块并行推进，但 E2E 需等后端稳定。
10. Task 15.5 必须早于双向同步与外部 CRM 回写启用；Task 15.6 必须在试点租户上线前完成。
11. Task 16-17 依赖 Task 4 与主流程事件落库，漏斗口径必须读取 Task 2.5 统一定义；Task 17.5 依赖归因与 AI 成本数据稳定。
12. Task 18-19 应在阶段中前置完成，避免后续返工权限模型；Task 19.5 需在首个客户试点前可用。
13. Task 21.5 必须在 staging 准入前完成；Task 22-23 最迟在 staging 前完成；Task 23.5 与首个试点 cutover 绑定；Task 24-25 在生产扩展阶段推进。
14. Day-1 上手必须先跑 Task 1-2 的最小骨架，再跑 Task 3 的 seed，再跑 Task 5/8.5/12.7 的主链路冒烟。

---

## 14. 风险清单与缓解策略

- AI 输出不稳定导致误分配。
  - 缓解：置信度阈值 + 规则兜底 + 人工复核队列。
- 多来源数据质量差导致匹配错误。
  - 缓解：标准化规则版本化 + 回溯重跑工具。
- 异步流程重复消费造成状态错乱。
  - 缓解：幂等键、状态机校验、死信重放。
- 归因口径争议影响经营决策。
  - 缓解：口径配置显式化、快照固化、看板展示口径说明。
- 权限边界遗漏造成数据泄露。
  - 缓解：默认拒绝策略、集成测试覆盖每个角色数据范围。

---

## 15. 测试策略总览（覆盖要求）

- 单元测试：领域服务、规则引擎、AI 输出校验器。
- 集成测试：API + DB + Queue + 权限校验。
- 契约测试：外部 CRM/营销平台连接器字段映射。
- E2E 测试：主营收链路、商机管道、归因看板。
- 非功能测试：性能基线（高并发入站线索）、故障注入（AI 超时、队列阻塞）。

---

## 16. 阶段性交付物（验收锚点）

- Phase A（Foundation 完成）：
  - 线索到商机全链路可演示可追踪。
  - 销售可在工作台处理路由结果并推进管道。
  - 运营可查看来源效率与漏斗指标。

- Phase B（Production 完成）：
  - 企业级权限、审计、可观测、灰度发布、回滚演练通过。
  - AI 质量可评估、可回滚、可人工介入。
  - 多租户隔离与稳定性指标达标。

---

## 17. 首日上手执行清单（工程团队）

1. 执行 `pnpm install`。
2. 启动本机 PostgreSQL 16 与 Redis 7。
3. 确认 `.env` 中 `DEV_DEPENDENCY_MODE=local`、`DATABASE_URL`、`REDIS_URL` 指向本机依赖。
4. 执行 `pnpm dev`（或 `scripts/dev-up.ps1`），由 `dev-all` 自动执行 `db:migrate` 与 `db:seed`。
5. 如本机依赖尚未安装，先安装并启动本机 PostgreSQL/Redis。
6. 打开 `http://localhost:3000/health`，预期返回 `{"status":"ok"}`。
7. 打开 `http://localhost:3000/docs`，预期看到 OpenAPI 页面。
8. 打开 `http://localhost:5173`，预期看到工作台壳页面。
9. 打开 `http://localhost:3010`，预期看到队列看板。
10. 若失败先查：API 日志 -> 本机 PostgreSQL/Redis 状态 -> `DATABASE_URL`/`REDIS_URL` -> 迁移状态。

## 18. 部门落地与执行入口

| 团队 | 先看文档 | 第一个动作 | 第一天完成标志 |
|---|---|---|---|
| Engineering | 本实施计划 + `2026-05-05-ai-crm-tob-revenue-workflow-dev-setup.md` + `2026-05-05-ai-crm-tob-revenue-workflow-env.md` | 以本机 PostgreSQL/Redis 路径启动并跑主链路冒烟 | 本地 3 个地址可访问，主链路 E2E 跑通 |
| Sales（AE/SDR） | PRD 第 8/10 + `2026-05-05-ai-crm-tob-revenue-workflow-runbook.md` | 演练 SQL 提交与审核协同 | 完成 10 条演练线索 |
| Marketing | PRD 第 8.4/9 + 本计划 Task 16/17 | 对齐来源标签与归因时间窗 | 来源字典 v1 发布 |
| RevOps/Admin | PRD 第 5.3/12.2 + 本计划 Task 2.5/15.5/19.5 | 冻结口径和映射规则 | 发布口径版本 v1 与冲突仲裁规则 |
| Presales | PRD 第 8.3 + `2026-05-05-ai-crm-tob-revenue-workflow-runbook.md` | 验证联系人图谱与介入触发条件 | 角色缺口模板确认 |
| 管理层 | PRD 第 4/9/13 + 本计划里程碑 | 确认阶段目标与 Go/No-Go 阈值 | 试点节奏与扩组条件确认 |

---

## 19. 追加 UI 任务：Field Ops Console

> 设计方向已确认：C 方案，Field Ops Console。该任务只改前端视觉与布局，不改后端 API、不使用 Docker、不改变本机 PostgreSQL/Redis 开发方式。

- [x] **UI-1:** 完成 Field Ops Console 设计规格：`docs/superpowers/specs/2026-05-07-field-ops-console-ui-design.md`
- [x] **UI-2:** 完成 Field Ops Console 实现计划：`docs/superpowers/plans/2026-05-07-field-ops-console-ui-implementation.md`
- [x] **UI-3:** 完成全局设计 tokens、应用壳、登录页、Lead Center、Sales Workspace 视觉落地
- [x] **UI-4:** 通过 `@crm/web` lint、build、integration test、E2E smoke
- [x] **UI-5:** 使用 `dev-up.cmd` 启动后确认 `http://localhost:5173` 可访问

---

## 20. 追加真实数据任务：PostgreSQL 持久化与安全采集

> 目标：将演示内存数据逐步迁移为真实 PostgreSQL 数据，并提供 CSV/Excel 导入与公开网页采集候选数据能力。实施计划：`docs/superpowers/plans/2026-05-07-real-database-and-public-crawl-implementation.md`

- [x] **DB-1:** 新增通用 `PrismaService`，作为 API 模块共享数据库入口。
- [x] **DB-2:** 为 `Lead` 增加 `ownerId` / `ownerTeamId` 字段、迁移和 seed 回填，保证权限数据可真实落库。
- [x] **DB-3:** `LeadService` 在开发/运行态从 PostgreSQL 回灌线索缓存，并在创建线索时写入 PostgreSQL。
- [x] **DB-4:** 新增 `lead-persistence.int.spec.ts`，验证 `POST /leads` 后数据库可查到新线索。
- [x] **DB-5:** 通过 `@crm/api` lint、build、integration test、db smoke。
- [ ] **DB-6:** 将 CSV/Excel 导入 commit/rollback 从进程内存迁移到 Prisma 事务。
- [ ] **DB-7:** 新增公开网页安全采集候选数据模块，采集结果先进入人工审核再入库。
- [ ] **DB-8:** 前端切到真实 API 数据路径，保留测试/离线 fallback。
