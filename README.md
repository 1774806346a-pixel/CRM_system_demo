# CRM System Demo

这是一个基于 Codex 协作完成的个人项目，用来演示一个面向 ToB 销售流程的 CRM 系统原型。

项目目标不是做一个完整商业化成品，而是把 CRM 核心链路跑通，包括线索进入、账户匹配、SQL 审核、商机推进、销售工作台，以及后续可扩展的 AI 能力、归因分析和运营治理能力。

## 项目简介

`CRM System Demo` 主要面向 B2B 销售团队，围绕“从线索到商机”的过程搭建一个可演示、可继续迭代的工作流系统。

当前仓库采用 Monorepo 结构，包含以下部分：

- `apps/api`：后端 API，基于 `NestJS`
- `apps/web`：前端工作台，基于 `React + Vite`
- `packages/*`：共享配置、领域类型和通用能力
- `docs/`：需求、计划、运行说明和领域文档

## 技术栈

- `Node.js`
- `TypeScript`
- `NestJS`
- `React`
- `Vite`
- `PostgreSQL`
- `Redis`
- `pnpm workspace`

## 本地端口

项目默认使用以下端口：

- Web：`http://localhost:5173`
- API：`http://localhost:3000`
- API Health：`http://localhost:3000/health`
- OpenAPI：`http://localhost:3000/docs`
- Queue Dashboard：`http://localhost:3010`
- PostgreSQL：`localhost:5432`
- Redis：`localhost:6379`

## 本地启动

如果本机没有全局 `pnpm`，建议统一使用 `corepack pnpm`。

```powershell
Copy-Item .env.example .env
corepack pnpm install
corepack pnpm dev
```

也可以使用仓库内脚本：

```powershell
node scripts/dev-all.mjs
```

## 注意事项

- 不要提交真实的 `.env`、数据库账号、API Key 或其他私密信息。
- 启动前请先确认本机 `PostgreSQL` 和 `Redis` 已经运行。
- 如果本地没有 AI 相关密钥，可以先关闭 AI 功能，再跑基础链路。
- 当前仓库更偏向演示和迭代开发，部分生产级能力还在计划中。
- 推送到 GitHub 前，建议先检查 `git status`，确认没有把本地缓存、日志或个人配置带上去。

## 仓库说明

这个仓库用于展示一个从 0 到 1 搭建 CRM Demo 的过程，包含产品规划、代码实现和文档整理，适合作为个人项目、练手项目和后续继续扩展的基础仓库。

GitHub 仓库地址：

- [CRM_system_demo](https://github.com/1774806346a-pixel/CRM_system_demo.git)
