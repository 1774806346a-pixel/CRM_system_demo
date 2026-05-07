export interface AccountSummaryQueryResult {
  account: {
    id: string;
    name: string;
    domain?: string;
    industry?: string;
    region?: string;
    accountTier?: string;
  };
  leads: Array<{
    id: string;
    fullName?: string;
    companyName: string;
    leadStatus: string;
    leadScore: number;
  }>;
  contacts: Array<{
    id: string;
    fullName: string;
    roleLabel: string;
    email?: string;
  }>;
  sqlRecords: Array<{
    id: string;
    sqlReviewStatus: string;
    timeWindow: string;
  }>;
  opportunities: Array<{
    id: string;
    name: string;
    opportunityStage: string;
    probability: number;
  }>;
  recentInteractions: Array<{
    type: string;
    at: string;
    summary: string;
  }>;
  timeline: Array<{
    type: string;
    at: string;
    summary: string;
  }>;
  coverageGaps: string[];
  riskSignals: string[];
  requiredRolesCovered: string[];
  contactGraphVersion: string;
  contactGraphUpdatedAt: string;
  defaultAccountPageUrl: string;
}

export function getAccountBase(accountId: string) {
  if (accountId === "acct_dev_001") {
    return {
      id: "acct_dev_001",
      name: "Acme Consulting",
      domain: "acme.example.com",
      industry: "IT Services",
      region: "CN-East",
      accountTier: "A"
    };
  }

  if (accountId === "acct_ext_001") {
    return {
      id: "acct_ext_001",
      name: "Fabrikam Energy",
      domain: "fabrikam.example.com",
      industry: "Energy",
      region: "CN-North",
      accountTier: "B"
    };
  }

  return null;
}

export function getAccountSqlRecords(accountId: string) {
  if (accountId !== "acct_dev_001") {
    return [];
  }

  return [
    {
      id: "sql_dev_001",
      sqlReviewStatus: "APPROVED",
      timeWindow: "2026-Q3"
    }
  ];
}

export function getAccountOpportunities(accountId: string) {
  if (accountId !== "acct_dev_001") {
    return [];
  }

  return [
    {
      id: "opp_dev_001",
      name: "Acme Data Integration Program",
      opportunityStage: "QUALIFIED",
      probability: 35
    }
  ];
}

export function getAccountTimeline(accountId: string) {
  if (accountId !== "acct_dev_001") {
    return [];
  }

  return [
    {
      type: "LeadCaptured",
      at: "2026-05-05T09:00:00.000Z",
      summary: "首条线索进入系统"
    },
    {
      type: "SqlApproved",
      at: "2026-05-05T11:00:00.000Z",
      summary: "SQL 审核通过"
    },
    {
      type: "OpportunityCreated",
      at: "2026-05-05T12:00:00.000Z",
      summary: "商机已创建"
    }
  ];
}

export function getAccountAccessContext(accountId: string) {
  if (accountId === "acct_dev_001") {
    return {
      resourceType: "account" as const,
      resourceId: "acct_dev_001",
      ownerId: "user_mgr_001",
      teamId: "team-revenue-alpha"
    };
  }

  if (accountId === "acct_ext_001") {
    return {
      resourceType: "account" as const,
      resourceId: "acct_ext_001",
      ownerId: "user_sdr_beta_001",
      teamId: "team-revenue-beta"
    };
  }

  return {
    resourceType: "account" as const,
    resourceId: accountId,
    ownerId: null,
    teamId: null
  };
}
