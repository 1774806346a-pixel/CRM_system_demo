# Release Playbook

本手册用于 `staging -> prod` 的灰度发布、开关启用与上线验收。Foundation 阶段默认按“先版本、后开关、再扩量”的顺序执行，禁止把版本发布和多项高风险自动化开关捆绑在同一窗口。当前工程约束为本机 `PostgreSQL` 与本机 `Redis`，发布彩排命令不使用 Docker。

## 1. 角色与职责

| 角色 | 职责 |
|---|---|
| Release Manager | 主持发布、口令切换、记录时间点、宣布继续/暂停 |
| Tech Lead | 确认构建、迁移、健康检查和告警状态 |
| RevOps Owner | 确认漏斗口径、试点名单、SLA 和人工兜底已就位 |
| Sales Manager | 验证试点队列、分配规则、SQL 审核与一线反馈 |
| On-call Engineer | 执行回滚、数据补偿和异常排障 |

## 2. 发布前输入件

发布前必须准备齐以下材料：

1. 本次变更说明：包含目标、影响模块、是否涉及开关变化。
2. `infra/environments/prod.env.template` 对照后的实际参数清单。
3. staging 验收记录：至少包括健康检查、核心链路冒烟、AI 评分验证。
4. 回滚责任人和沟通群。
5. 本次试点客户/团队名单。

## 2.1 环境分层与启动命令

三套环境用不同本机数据库、Redis DB 和端口隔离。启动前先确认本机 PostgreSQL 16 与 Redis 7 已启动。

| 环境 | 环境文件 | API/Web/Queue 端口 | 启动命令 |
|---|---|---|---|
| dev | `infra/environments/dev.env` | `3000 / 5173 / 3010` | `Copy-Item infra/environments/dev.env .env -Force; corepack pnpm dev` |
| staging | `infra/environments/staging.env` | `3100 / 4173 / 3110` | `Copy-Item infra/environments/staging.env .env -Force; corepack pnpm dev` |
| prod drill | `infra/environments/prod.env` | `3200 / 4273 / 3210` | `Copy-Item infra/environments/prod.env .env -Force; corepack pnpm dev` |

Parameter isolation rules:

1. `DATABASE_URL` uses `crm_dev`, `crm_staging`, or `crm_prod`.
2. `REDIS_URL` uses DB `0`, `1`, or `2`.
3. `JWT_*` and AI keys are not shared between environments.
4. `DEV_DEPENDENCY_MODE=local` is mandatory.

## 3. 发布准入门槛

满足以下条件后才允许进入生产窗口：

1. `corepack pnpm test` 可执行且无新增失败。
2. `corepack pnpm build` 可执行。
3. `node scripts/run-db-command.mjs migrate` 已在 staging 彩排成功。
4. `GET /health` 正常，Bull Board 无异常积压。
5. 漏斗口径仍为：
   - `LEAD_SCORE_THRESHOLD_MQL=60`
   - `SQL_REVIEW_SLA_HOURS=24`
6. 生产环境默认开关仍为：
   - `FEATURE_AI_SCORING=false`
   - `FEATURE_AUTO_ROUTING=false`
   - `FEATURE_AUTO_NURTURE=false`
7. 灰度名单已明确：
   - `GRAY_RELEASE_AI_SCORING_TENANTS` / `GRAY_RELEASE_AI_SCORING_TEAMS`
   - `GRAY_RELEASE_AUTO_ROUTING_TENANTS` / `GRAY_RELEASE_AUTO_ROUTING_TEAMS`
   - `GRAY_RELEASE_AUTO_NURTURE_TENANTS` / `GRAY_RELEASE_AUTO_NURTURE_TEAMS`

## 4. 灰度策略

### 4.1 灰度原则

1. 同一发布窗口只做一类高风险变化：
   - 新版本上线；
   - `FEATURE_AI_SCORING` 开启；
   - `FEATURE_AUTO_ROUTING` 开启；
   - `FEATURE_AUTO_NURTURE` 开启。
2. 先缩小客户范围，再扩大开关范围，不做一次性全量切换。
3. 租户/团队灰度通过 `GRAY_RELEASE_*_TENANTS` 与 `GRAY_RELEASE_*_TEAMS` 控制。
4. 对应全局 `FEATURE_*` 为 `false` 时，灰度名单不生效，功能保持关闭。

### 4.2 灰度阶段

| 阶段 | 持续时间 | 允许动作 | 通过条件 |
|---|---|---|---|
| Stage 0 | 发布前 1 天 | staging 彩排 | 核心链路全绿，无 P1/P2 缺陷 |
| Stage 1 | 上线后 0-4 小时 | 仅部署版本，不开自动化 | 健康检查正常，关键接口无 5xx 峰值 |
| Stage 2 | 上线后第 1-2 天 | 开启 `FEATURE_AI_SCORING` | 评分结果可解释，AI 超时/重试在可接受范围 |
| Stage 3 | 上线后第 3-7 天 | 开启 `FEATURE_AUTO_ROUTING` | 误分配率低，人工改派未显著上升 |
| Stage 4 | 单独审批 | 评估 `FEATURE_AUTO_NURTURE` | 合规、回复率、退订/投诉风险可控 |

### 4.3 灰度变量示例

先限定租户，再限定团队；两个维度任一命中即可进入灰度。

```env
FEATURE_AI_SCORING=true
GRAY_RELEASE_AI_SCORING_TENANTS=tenant-alpha,tenant-beta
GRAY_RELEASE_AI_SCORING_TEAMS=team-sdr-pilot

FEATURE_AUTO_ROUTING=false
GRAY_RELEASE_AUTO_ROUTING_TENANTS=tenant-alpha
GRAY_RELEASE_AUTO_ROUTING_TEAMS=team-sdr-pilot
```

## 5. 发布当天步骤

### 5.1 T-60 分钟

1. Release Manager 在发布群内发送窗口开始通知。
2. RevOps Owner 冻结评分阈值、路由策略、试点名单和字段映射。
3. On-call Engineer 备份以下数据：
   - 当前生产环境变量快照；
   - 最新数据库备份时间；
   - 队列积压截图；
   - 当前版本号/镜像标签。

### 5.2 T-15 分钟

1. 再次确认生产开关为保守基线：
   - `FEATURE_AI_SCORING=false`
   - `FEATURE_AUTO_ROUTING=false`
   - `FEATURE_AUTO_NURTURE=false`
2. 确认 SQL 审核经理和 RevOps 值班人在线。
3. 确认试点团队知道双轨规则，见 `docs/pilot-cutover-checklist.md`。

### 5.3 部署窗口

1. 部署应用版本。
2. 若本次版本包含数据库变更，执行：
   - `node scripts/run-db-command.mjs migrate`
3. 执行基础冒烟：
   - `GET /health`
   - Web 首页可访问
   - 创建 1 条测试线索
   - 完成 1 次 SQL 提交流转
4. 观察 15 分钟，确认无以下异常：
   - 持续 5xx
   - 队列消费者报错循环
   - 数据库连接失败
   - 权限/认证大面积失败

### 5.4 开关启用顺序

1. 先开 `FEATURE_AI_SCORING`
2. 再观察 24-48 小时
3. 达标后再开 `FEATURE_AUTO_ROUTING`
4. `FEATURE_AUTO_NURTURE` 必须另开窗口单独评审

## 6. 发布后验收

### 6.1 技术验收

上线后 30 分钟内检查：

1. `GET /health` 返回 `ok`
2. 队列无持续堆积，无无限重试
3. 线索入站到评分链路 P95 不超过 120 秒
4. 路由完成 P95 不超过 30 秒
5. 无异常的 `401/403` 激增

### 6.2 业务验收

上线后 1 个工作日内检查：

1. 试点团队可正常处理新增线索
2. SQL 审核 SLA 未被破坏
3. 人工改派率没有显著高于 staging 彩排结果
4. 销售投诉、客户投诉、外联投诉为 0 个 P1 事件

## 7. 触发暂停或回滚的条件

出现任一情况，立即暂停扩量，并按 `docs/rollback-playbook.md` 执行：

1. 持续 15 分钟以上的核心接口不可用
2. 生产数据被错误写入错误 owner/account
3. SQL 审核链路卡死，无法人工恢复
4. AI 评分大面积超时或明显失真
5. 自动培育产生合规风险或客户投诉

## 8. 发布记录模板

每次生产发布都至少记录以下字段：

| 字段 | 内容 |
|---|---|
| 发布时间 | YYYY-MM-DD HH:mm |
| 发布负责人 | 姓名 |
| 版本号/镜像 | 具体值 |
| 变更范围 | 版本 / 环境参数 / 功能开关 |
| 试点范围 | 客户/团队名单 |
| 核验结果 | 技术验收 + 业务验收结论 |
| 回滚预案 | 对应 runbook 步骤编号 |
