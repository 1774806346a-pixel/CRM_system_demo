# AI+CRM ToB Revenue Workflow 运行与协作 Runbook

## 1. 首日上手（Day-1）

### 1.1 工程团队执行顺序
1. 按 `2026-05-05-ai-crm-tob-revenue-workflow-dev-setup.md` 完成本地启动。
2. 打开 `http://localhost:3000/health`、`http://localhost:3000/docs`、`http://localhost:5173`、`http://localhost:3010`。
3. 跑主流程冒烟：线索创建 -> 评分 -> SQL 提交 -> 经理审核 -> 商机创建。
4. 记录失败点到“当日阻塞清单”。

### 1.1.1 无 AI 密钥时的 Day-1 降级路径
1. 在 `.env` 中设置 `FEATURE_AI_SCORING=false`。
2. 保持 API/Web/数据库/Redis/队列正常启动。
3. 跑降级冒烟：线索创建 -> 标准化/匹配 -> SQL 提交 -> 经理审核 -> 商机创建。
4. 将“AI 评分未启用”记录为已知本地限制，不阻塞首日开发。

### 1.2 销售/售前执行顺序
1. 阅读 PRD 第 8、10 章（角色工作流与验收标准）。
2. 使用演示账户完成 10 条线索流转演练。
3. 对 SQL 退回原因、证据模板、触达草稿可用性给出反馈。

### 1.3 RevOps/Marketing 执行顺序
1. 冻结来源标签字典、字段映射、MQL/SQL 阈值。
2. 校验归因时间窗与看板口径。
3. 确认冲突仲裁队列处理人和 T+1 SLA。

## 2. 部门落地入口（按角色看文档）

| 角色 | 必读 Markdown | 第一动作 |
|---|---|---|
| SDR/AE | PRD 第 8、10；本 runbook 第 1 节 | 跑线索到 SQL 演练 |
| Sales Manager | PRD 第 5.3、10 Story 6；本 runbook 第 4 节 | 跑 SQL 审核与超时处理 |
| Presales | PRD 第 8.3；实施计划 Task 6.6/12.5 | 核验联系人图谱与角色缺口 |
| Marketing | PRD 第 8.4、9；实施计划 Task 16/17/17.5 | 对齐来源标签与归因口径 |
| RevOps/Admin | PRD 第 12.2、13.2；实施计划 Task 2.5/15.5/19.5 | 发布口径 v1 和映射 v1 |
| 管理层 | PRD 第 4、9、13；实施计划里程碑章节 | 确认 Go/No-Go 标准 |

## 3. 本地与测试环境巡检

### 3.1 每次启动后检查
1. API 健康检查：`GET /health` 为 `ok`
2. 数据库连接：迁移状态为最新版本
3. Redis 与队列：Bull Board 可见队列且无异常积压
4. Web 可访问并能请求 API

### 3.2 常见问题优先排查
1. `EADDRINUSE`：端口冲突，检查 `3000/5173/5432/6379/3010`
2. `Prisma migrate failed`：数据库连接串或权限错误
3. `Redis connection refused`：本机 Redis 服务未启动或端口配置错误
4. 前端 401/403：角色或 token 配置不正确
5. AI 调用失败：`OPENAI_API_KEY` 缺失或超时

## 4. SQL 审核与升级流程
1. SQL 提交后进入待审队列，默认 SLA `24h`。
2. 经理动作：通过或退回，退回必须填原因。
3. 超时升级：
   - T+24h：系统告警到 Sales Manager 与 RevOps
   - T+36h：升级到销售负责人
4. 退回后系统自动创建回补任务并回到销售队列。

## 5. 连接器与数据冲突处理
1. 入站（Webhook/表单）写入 Lead Center。
2. 出站（SQL/Opportunity）同步外部 CRM。
3. 高风险字段（`owner`、`accountId`、`opportunityStage`）冲突时进入仲裁队列。
4. RevOps 在 T+1 工作日内处理并回写最终值。

## 6. 灰度发布与回滚（staging/prod）

### 6.1 灰度步骤
1. 先在 staging 启用 `FEATURE_AI_SCORING=true`，其他自动化开关按需关闭。
2. 选择 1 个试点团队或租户灰度。
3. 观察 48 小时：错误率、SLA、SQL 转化、投诉率。
4. 指标达标后扩大至下一个团队。

### 6.2 回滚步骤
1. 关闭新功能开关（AI 评分/自动路由/自动培育）。
2. 停止问题队列消费者，保留消息。
3. 执行版本回退并重启 API。
4. 对受影响数据执行补偿任务并复盘。

## 7. 变更日志约定
- 任何口径、字段映射、审批策略、SLA 修改都要记录：
  - 变更时间
  - 变更人
  - 影响范围
  - 回滚方式
- 推荐每周二例会统一审阅变更项。
