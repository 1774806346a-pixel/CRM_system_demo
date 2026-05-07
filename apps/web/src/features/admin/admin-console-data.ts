export interface MetricDefinition {
  label: string;
  detail: string;
}

export interface ScoreWeight {
  id: string;
  label: string;
  value: number;
}

export interface RouteRule {
  id: string;
  label: string;
  condition: string;
  destination: string;
}

export interface FieldMapping {
  id: string;
  label: string;
  source: string;
  target: string;
}

export interface VersionRecord {
  id: string;
  name: string;
  status: "LIVE" | "CANDIDATE" | "DRAFT";
  summary: string;
  updatedAt: string;
}

export interface ConflictRecord {
  id: string;
  entity: string;
  impact: string;
  owner: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
}

export interface ReleaseRecord {
  id: string;
  publishedAt: string;
  note: string;
  summary: string[];
}

export const mqlSqlDefinitions: MetricDefinition[] = [
  {
    label: "市场合格线索",
    detail: "理想客户画像匹配 >= 70，且近 14 天出现高意向行为或人工补录优先级。"
  },
  {
    label: "销售合格线索",
    detail: "完成预算、权限、需求、时间窗口校验，具备明确商机负责人和下一步推进动作。"
  }
];

export const returnReasonDefinitions: MetricDefinition[] = [
  {
    label: "信息不足",
    detail: "线索关键信息缺失，需要销售回补联系人或需求背景。"
  },
  {
    label: "不在目标客群",
    detail: "客户规模、区域或行业不在当前市场覆盖范围内。"
  },
  {
    label: "暂无活跃项目",
    detail: "暂无立项信号，建议转入培育序列。"
  }
];

export const slaDefinitions: MetricDefinition[] = [
  {
    label: "市场合格线索首响",
    detail: "30 分钟内完成首次触达。"
  },
  {
    label: "销售合格线索审核",
    detail: "4 小时内完成审批或退回。"
  },
  {
    label: "冲突队列处理",
    detail: "1 个工作日内完成归因与裁决。"
  }
];

export const initialScoreWeights: ScoreWeight[] = [
  { id: "icp", label: "理想客户画像", value: 40 },
  { id: "intent", label: "意向信号", value: 35 },
  { id: "engagement", label: "互动热度", value: 25 }
];

export const initialRouteRules: RouteRule[] = [
  {
    id: "east-smb",
    label: "华东区中小企业",
    condition: "区域 = 华东 且 客群 = 中小企业",
    destination: "revops-pod-a"
  },
  {
    id: "strategic",
    label: "战略大客户",
    condition: "tier = Strategic",
    destination: "ae-strategic-desk"
  }
];

export const initialFieldMappings: FieldMapping[] = [
  {
    id: "wechat-owner",
    label: "企业微信字段映射",
    source: "wechat_owner",
    target: "owner_id"
  },
  {
    id: "utm-campaign",
    label: "投放活动字段映射",
    source: "utm_campaign",
    target: "campaign_name"
  }
];

export const initialPromptVersions: VersionRecord[] = [
  {
    id: "prompt-v12",
    name: "线索资格判断提示词 v12",
    status: "LIVE",
    summary: "当前线上版本，适配行业词典与最近一次拒绝原因枚举。",
    updatedAt: "2026-05-03 10:20"
  },
  {
    id: "prompt-v13",
    name: "线索资格判断提示词 v13",
    status: "CANDIDATE",
    summary: "新增医疗与制造场景推理模板，待管理台发布。",
    updatedAt: "2026-05-06 09:30"
  }
];

export const initialRuleVersions: VersionRecord[] = [
  {
    id: "rule-v8",
    name: "路由规则集 v8",
    status: "LIVE",
    summary: "当前分配策略，覆盖中小企业与战略客户双通路。",
    updatedAt: "2026-05-01 18:40"
  },
  {
    id: "rule-v9",
    name: "路由规则集 v9",
    status: "DRAFT",
    summary: "华东中小企业改派收入运营二组，增加冲突回补兜底。",
    updatedAt: "2026-05-06 11:05"
  }
];

export const initialConflicts: ConflictRecord[] = [
  {
    id: "cl-204",
    entity: "艾科咨询 / lead_dev_001",
    impact: "评分 74 与路由规则冲突，需要复核负责人，阻塞销售合格线索提交。",
    owner: "收入运营管理员",
    status: "PENDING"
  },
  {
    id: "cl-205",
    entity: "伽马制造 / lead_dev_009",
    impact: "字段映射丢失采购角色，导致退回原因不完整。",
    owner: "运营质检",
    status: "PENDING"
  }
];

export const initialReleaseHistory: ReleaseRecord[] = [
  {
    id: "release-2026-05-01-01",
    publishedAt: "2026-05-01 20:10",
    note: "五月路由基线发布。",
    summary: [
      "评分权重：理想客户画像 40%",
      "路由规则：华东区中小企业 -> revops-pod-a",
      "字段映射：wechat_owner -> owner_id"
    ]
  },
  {
    id: "release-2026-04-30-02",
    publishedAt: "2026-04-30 18:00",
    note: "四月末回滚保护点。",
    summary: [
      "评分权重：理想客户画像 38%",
      "路由规则：华东区中小企业 -> revops-backup",
      "字段映射：wechat_owner -> owner_id"
    ]
  }
];

export function buildPreviewSummary(
  weights: ScoreWeight[],
  routes: RouteRule[],
  mappings: FieldMapping[],
  promptVersions: VersionRecord[],
  ruleVersions: VersionRecord[]
) {
  const icpWeight = weights.find((item) => item.id === "icp");
  const eastRoute = routes.find((item) => item.id === "east-smb");
  const wechatMapping = mappings.find((item) => item.id === "wechat-owner");
  const candidatePrompt = promptVersions.find((item) => item.status === "CANDIDATE");
  const selectedRules = ruleVersions.find((item) => item.status === "CANDIDATE") ?? ruleVersions[0];

  return [
    `评分权重：理想客户画像 ${icpWeight?.value ?? 0}%`,
    `路由规则：华东区中小企业 -> ${eastRoute?.destination ?? "未分配"}`,
    `字段映射：${wechatMapping?.source ?? "wechat_owner"} -> ${wechatMapping?.target ?? "owner_id"}`,
    `提示词版本：${candidatePrompt?.name ?? promptVersions[0]?.name ?? "未选择"}`,
    `规则版本：${selectedRules?.name ?? "未选择"}`
  ];
}
