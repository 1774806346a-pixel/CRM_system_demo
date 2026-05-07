import { createApiClient } from "../../lib/api-client";

export interface Account360Record {
  account: {
    id: string;
    name: string;
    domain?: string;
    industry?: string;
    region?: string;
    accountTier?: string;
  };
  leads: Array<{ id: string; fullName?: string; companyName: string; leadStatus: string; leadScore: number }>;
  contacts: Array<{ id: string; fullName: string; roleLabel: string; email?: string }>;
  sqlRecords: Array<{ id: string; sqlReviewStatus: string; timeWindow: string }>;
  opportunities: Array<{ id: string; name: string; opportunityStage: string; probability: number }>;
  recentInteractions: Array<{ type: string; at: string; summary: string }>;
  timeline: Array<{ type: string; at: string; summary: string }>;
  coverageGaps: string[];
  riskSignals: string[];
  requiredRolesCovered: string[];
  contactGraphVersion: string;
  contactGraphUpdatedAt: string;
  defaultAccountPageUrl: string;
}

const account360Fixture: Account360Record = {
  account: {
    id: "acct_dev_001",
    name: "艾科咨询",
    domain: "acme.example.com",
    industry: "信息技术服务",
    region: "华东",
    accountTier: "A"
  },
  leads: [
    {
      id: "lead_dev_001",
      fullName: "李伟",
      companyName: "艾科咨询",
      leadStatus: "ROUTED",
      leadScore: 82
    }
  ],
  contacts: [
    {
      id: "contact_dev_001",
      fullName: "李伟",
      roleLabel: "信息技术负责人",
      email: "li.wei@acme.example.com"
    }
  ],
  sqlRecords: [
    {
      id: "sql_dev_001",
      sqlReviewStatus: "APPROVED",
      timeWindow: "2026-Q3"
    }
  ],
  opportunities: [
    {
      id: "opp_dev_001",
      name: "艾科数据集成项目",
      opportunityStage: "QUALIFIED",
      probability: 35
    }
  ],
  recentInteractions: [
    {
      type: "销售合格线索已通过",
      at: "2026-05-05T11:00:00.000Z",
      summary: "销售合格线索审核通过"
    }
  ],
  timeline: [
    {
      type: "线索已捕获",
      at: "2026-05-05T09:00:00.000Z",
      summary: "首条线索进入系统"
    },
    {
      type: "销售合格线索已通过",
      at: "2026-05-05T11:00:00.000Z",
      summary: "销售合格线索审核通过"
    },
    {
      type: "商机已创建",
      at: "2026-05-05T12:00:00.000Z",
      summary: "商机已创建"
    }
  ],
  coverageGaps: ["采购负责人", "业务发起人"],
  riskSignals: ["只有 1 位关键联系人", "商机仍处于已确认初期阶段"],
  requiredRolesCovered: ["信息技术负责人"],
  contactGraphVersion: "v1",
  contactGraphUpdatedAt: "2026-05-05T12:00:00.000Z",
  defaultAccountPageUrl: "http://localhost:5173/accounts/acct_dev_001"
};

export async function fetchAccount360(apiBaseUrl: string, accountId = "acct_dev_001") {
  const client = createApiClient(apiBaseUrl);
  return client.get<Account360Record>(`/accounts/${accountId}/360`, async () => account360Fixture);
}
