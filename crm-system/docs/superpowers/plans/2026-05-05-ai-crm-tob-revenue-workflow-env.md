# AI+CRM ToB Revenue Workflow 环境变量约定（Env Baseline）

## 1. 使用方式
1. 根目录创建 `.env`（来自 `.env.example`）。
2. 本文档为默认值；如客户项目覆盖，需在 RevOps 评审记录里留痕。
3. `dev/staging/prod` 三套值必须分离，禁止复用密钥。

## 2. 本地开发默认值（dev）

| 变量名 | 默认值 | 说明 |
|---|---|---|
| `NODE_ENV` | `development` | 运行环境 |
| `APP_PORT` | `3000` | API 端口 |
| `WEB_PORT` | `5173` | Web 端口（Vite） |
| `BULL_BOARD_PORT` | `3010` | 队列看板端口 |
| `DATABASE_URL` | `postgresql://crm:crm@localhost:5432/crm_dev?schema=public` | Prisma 连接串 |
| `REDIS_URL` | `redis://localhost:6379` | Redis 连接串 |
| `JWT_ACCESS_SECRET` | `dev-access-secret-change-me` | JWT Access 密钥 |
| `JWT_REFRESH_SECRET` | `dev-refresh-secret-change-me` | JWT Refresh 密钥 |
| `JWT_ACCESS_TTL` | `15m` | Access 过期时间 |
| `JWT_REFRESH_TTL` | `7d` | Refresh 过期时间 |
| `AI_PROVIDER` | `deepseek` | 当前默认 AI provider |
| `OPENAI_API_KEY` | `sk-***` | AI 调用密钥（本地可用测试 key） |
| `DEEPSEEK_API_KEY` | `` | DeepSeek 调用密钥 |
| `DEEPSEEK_BASE_URL` | `https://api.deepseek.com` | DeepSeek API 基地址 |
| `DEEPSEEK_MODEL` | `deepseek-chat` | DeepSeek 默认模型 |
| `OPENAI_MODEL` | `gpt-5-mini` | 默认模型 |
| `AI_TIMEOUT_MS` | `15000` | AI 调用超时 |
| `AI_MAX_RETRIES` | `2` | AI 重试次数 |
| `LEAD_SCORE_THRESHOLD_MQL` | `60` | MQL 阈值 |
| `SQL_REVIEW_SLA_HOURS` | `24` | SQL 审核 SLA |
| `FEATURE_AI_SCORING` | `true` | AI 评分开关 |
| `FEATURE_AUTO_ROUTING` | `true` | 自动路由开关 |
| `FEATURE_AUTO_NURTURE` | `false` | 自动培育开关（V1 默认关闭） |
| `CORS_ORIGIN` | `http://localhost:5173` | 前端联调域名 |
| `VITE_API_BASE_URL` | `http://localhost:3000` | 前端调用 API 基地址 |

## 3. staging/prod 必改项
- `JWT_ACCESS_SECRET`、`JWT_REFRESH_SECRET`：必须使用密钥管理系统注入。
- `OPENAI_API_KEY`：按租户或环境隔离，不可复用 dev key。
- `DEEPSEEK_API_KEY`：与 `OPENAI_API_KEY` 一样，必须按环境隔离，生产环境使用正式密钥。
- `DATABASE_URL`：必须启用独立库与最小权限账号。
- `REDIS_URL`：生产要求开启鉴权与专用实例。
- `CORS_ORIGIN`：仅允许正式前端域名。

## 4. 启动前检查
1. `APP_PORT` 与 `WEB_PORT` 未被占用。
2. `DATABASE_URL` 可连通并有建表权限。
3. `REDIS_URL` 可连通并可写。
4. AI 相关开关与密钥状态符合当前环境。

### 4.1 无 AI 密钥的本地降级规则
- 若本地开发者没有可用 `DEEPSEEK_API_KEY`：
  - 将 `FEATURE_AI_SCORING=false`
  - 保持 `FEATURE_AUTO_ROUTING=true`
  - 评分与摘要接口返回规则兜底/模拟值
- 降级模式允许完成 Day-1 冒烟，不应阻塞 API/Web/数据库/队列联调。

## 5. 安全边界
- `.env` 不提交 Git。
- 本地日志禁止打印完整密钥。
- API 返回中禁止透出密钥或完整连接串。
