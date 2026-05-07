# Funnel Definitions V1

## 生效信息

- 版本：`v1`
- 状态：`APPROVED_FOR_IMPLEMENTATION`
- 生效日期：`2026-05-05`
- 口径 owner：`RevOps`
- 适用范围：`Lead -> MQL -> SQL -> Opportunity`

## 对象定义

- `Valid Lead`
  - 满足：姓名/公司/联系方式至少两项有效
  - 非黑名单
  - 非重复合并后的废弃记录

- `MQL`
  - 满足 `Valid Lead`
  - `leadScore >= 60`
  - `ICP_Fit in {A, B}`

- `SQL`
  - 由 `SDR/AE` 提交资格判断
  - 必填证据：需求场景、关键角色、时间窗口、主要约束、最近互动摘要
  - 经理审核通过后才成立

- `Opportunity`
  - 仅允许由 `SQL_APPROVED` 创建
  - 必须具备：账户、owner、预计金额、预计时间、阶段

## 字段口径

- `leadScore`: 0-100
- `icpFit`: `A | B | C | D`
- `leadStatus`:
  - `NEW`
  - `VALIDATED`
  - `MQL`
  - `ROUTED`
  - `DISCARDED`
- `sqlReviewStatus`:
  - `PENDING_REVIEW`
  - `APPROVED`
  - `REJECTED`
- `opportunityStage`:
  - `QUALIFIED`
  - `DISCOVERY`
  - `PROPOSAL`
  - `NEGOTIATION`
  - `WON`
  - `LOST`

## 状态机迁移图

```mermaid
stateDiagram-v2
  [*] --> NEW
  NEW --> VALIDATED
  VALIDATED --> MQL
  VALIDATED --> DISCARDED
  MQL --> ROUTED
  ROUTED --> SQL_PENDING_REVIEW
  SQL_PENDING_REVIEW --> SQL_APPROVED
  SQL_PENDING_REVIEW --> SQL_REJECTED
  SQL_REJECTED --> ROUTED
  SQL_APPROVED --> OPPORTUNITY
  OPPORTUNITY --> WON
  OPPORTUNITY --> LOST
```

## 唯一口径来源声明

以下文件共同构成 Foundation 阶段唯一口径来源：

1. `docs/domain/funnel-definitions.md`
2. `docs/domain/sql-review-policy.md`
3. `docs/domain/lead-routing-policy.md`
4. `apps/api/src/modules/shared/funnel-definition.ts`
