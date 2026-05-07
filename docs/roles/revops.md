# RevOps Entry Guide

本入口面向 RevOps Owner、系统管理员和负责字段映射、口径、路由、冲突仲裁的运营人员。

## 先看这些

1. `docs/customer-onboarding-playbook.md`
2. `docs/pilot-cutover-checklist.md`
3. `docs/revops-operating-rhythm.md`
4. `docs/domain/funnel-definitions.md`
5. `docs/domain/lead-routing-policy.md`
6. `docs/domain/sql-review-policy.md`

## 首日动作

1. 发布字段映射 v1、口径版本 v1、权限矩阵 v1。
2. 确认 `owner`、`accountId`、`opportunityStage` 冲突全部进入仲裁队列。
3. 在 T0 第 0-4 小时每小时检查重复线索、冲突和队列失败。
4. 输出首日小结，并给出次日是否开启 AI 评分灰度的建议。

## 试点期间默认规则

1. 口径冻结后不临时修改，紧急变更需要业务 Owner 和 RevOps 双签。
2. 冲突队列默认 T+1 工作日内清空。
3. 自动路由和自动培育不得跳过灰度门槛。
4. 每周、每月、每季度按 `docs/revops-operating-rhythm.md` 留痕。
