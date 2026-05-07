# CRM System Demo

这是一个基于 Codex 协作完成的个人 CRM Demo 项目。

现在仓库已经整理为更清晰的 GitHub 展示结构：

- 根目录只保留当前这个 `README.md`
- 实际项目代码、文档、脚本和配置文件全部放在 `crm-system/` 目录中

## 项目说明

这是一个面向 ToB 销售流程的 CRM 系统原型，主要覆盖以下方向：

- 线索管理
- 账户匹配
- SQL 审核
- 商机推进
- 销售工作台
- 后续可扩展的 AI、归因和运营治理能力

## 目录结构

```text
.
├─ README.md
└─ crm-system/
```

## 使用方式

进入项目目录后再执行安装和启动命令：

```powershell
cd crm-system
Copy-Item .env.example .env
corepack pnpm install
corepack pnpm dev
```

## 默认端口

- Web：`http://localhost:5173`
- API：`http://localhost:3000`
- OpenAPI：`http://localhost:3000/docs`
- Queue Dashboard：`http://localhost:3010`
- PostgreSQL：`localhost:5432`
- Redis：`localhost:6379`

## 注意事项

- 请不要提交真实的 `.env`、数据库账号和 API Key
- 运行前请先确认本机 `PostgreSQL` 和 `Redis` 已启动
- 所有项目文件现在都在 `crm-system/` 目录下
