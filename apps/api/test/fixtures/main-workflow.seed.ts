export const MAIN_REVENUE_WORKFLOW_SMOKE_ONLY = "local-ci-smoke-only" as const;

export const MAIN_REVENUE_WORKFLOW_SEED = {
  scope: MAIN_REVENUE_WORKFLOW_SMOKE_ONLY,
  tenantId: "tenant-dev",
  accounts: {
    primary: {
      id: "acct_dev_001",
      name: "Acme Consulting",
      domain: "acme.example.com",
      industry: "IT Services",
      region: "CN-East",
      accountTier: "A"
    }
  },
  leads: {
    captured: {
      id: "lead-web-001",
      companyName: "Acme Consulting",
      contactName: "Li Wei",
      normalizedEmail: "li.wei@acme.example.com",
      sourceChannel: "content",
      sourceFingerprint: "lead-fingerprint-001"
    },
    newCapture: {
      companyName: "New Revenue Prospect",
      sourceChannel: "content"
    }
  },
  scoring: {
    expectedScore: 82,
    expectedFactors: ["industry-fit", "enterprise-size"]
  },
  routing: {
    ruleId: "rule-region-industry-tier",
    ownerId: "ae_east_001",
    queueName: "ae-east-enterprise",
    salesQueueTitle: "Acme 首触达",
    fallbackQueueName: "manual-review-queue"
  },
  sql: {
    id: "sql-review-001",
    statusAfterReview: "APPROVED",
    needScenario: "客户计划推进数据治理项目",
    keyRoles: "IT Director, Procurement Manager"
  },
  opportunity: {
    createdFromSqlId: "opp-from-sql-review-001",
    initialStage: "QUALIFIED",
    discoveryReason: "requirements-confirmed"
  },
  attribution: {
    model: "FIRST_TOUCH",
    primarySourceChannel: "content",
    primaryCampaign: "whitepaper-q2"
  },
  metrics: {
    snapshotDate: "2026-05-06",
    defaultSourceCount: 3,
    primarySourceLabel: "内容获客",
    primarySourceSqlCount: 8,
    primarySourceOpportunityCount: 5
  },
  routingRules: [
    {
      id: "rule-region-industry-tier",
      priority: 1,
      region: "CN-East",
      industry: "IT Services",
      accountTier: "A",
      minLeadScore: 70,
      ownerId: "ae_east_001",
      queueName: "ae-east-enterprise"
    }
  ]
} as const;

export type MainRevenueWorkflowSeed = typeof MAIN_REVENUE_WORKFLOW_SEED;
