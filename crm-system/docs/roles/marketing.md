# Marketing Entry Guide

本入口面向 Marketing Owner、Marketing Ops 和负责渠道接入、来源标签、活动归因的团队。

## 先看这些

1. `docs/customer-onboarding-playbook.md`
2. `docs/revops-operating-rhythm.md`
3. `docs/data-migration-playbook.md`
4. `docs/domain/funnel-definitions.md`

## 首日动作

1. 冻结来源标签字典 v1。
2. 确认每个试点渠道的 owner、入站方式、字段映射和失败兜底。
3. 抽样核验至少 1 条表单或 Webhook 入站样例。
4. 与 RevOps 确认归因时间窗和看板口径。

## 试点期间默认规则

1. 新增渠道不得绕过字段映射评审。
2. campaign、source、medium 等字段缺失时，必须记录到渠道问题台账。
3. 自动培育内容对外发送前必须经过人工确认，直到 Go/No-Go 明确放开。
4. 每周 RevOps 例会必须复盘来源效率和低质量线索来源。
