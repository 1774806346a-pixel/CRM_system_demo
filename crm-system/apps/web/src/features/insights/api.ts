import { createApiClient } from "../../lib/api-client";

export const ALL_FILTER_VALUE = "all";
export type InsightRangeDays = 7 | 30 | 90;
export type InsightStatus = "good" | "warning" | "danger";

export interface InsightsQuery {
  rangeDays: InsightRangeDays;
  industry: string;
  source: string;
}

export interface FunnelSnapshotResponse {
  tenantId: string;
  snapshotDate: string;
  attributionModel: string;
  totals: {
    validLeadCount: number;
    mqlCount: number;
    sqlCount: number;
    opportunityCount: number;
    winCount: number;
  };
  rows: Array<{
    sourceChannel: string;
    sourceLabel?: string;
    industry?: string;
    validLeadCount: number;
    mqlCount: number;
    sqlCount: number;
    opportunityCount: number;
    winCount: number;
  }>;
}

export interface SourceEfficiencyResponse {
  generatedAt: string;
  rangeDays: InsightRangeDays;
  totalSources: number;
  rows: Array<{
    sourceChannel: string;
    sourceLabel: string;
    industry: string;
    validLeadCount: number;
    sqlCount: number;
    opportunityCount: number;
    winCount: number;
    pipelineAmount: number;
    spendAmount: number;
    avgSalesCycleDays: number;
    costPerSql: number;
    roiMultiple: number;
  }>;
}

export interface AccountConversionResponse {
  generatedAt: string;
  rangeDays: InsightRangeDays;
  rows: Array<{
    accountId: string;
    accountName: string;
    industry: string;
    sourceChannel: string;
    sourceLabel: string;
    leadToMqlRate: number;
    mqlToSqlRate: number;
    sqlToOpportunityRate: number;
    opportunityToWinRate: number;
    pipelineAmount: number;
  }>;
}

export interface RoiMetricCard {
  id: string;
  title: string;
  value: string;
  helper: string;
  thresholdLabel: string;
  status: InsightStatus;
  statusLabel: string;
}

export interface RoiMetricsResponse {
  generatedAt: string;
  rangeDays: InsightRangeDays;
  cards: RoiMetricCard[];
}

export interface AiCostMetricRow {
  scope: string;
  scopeLabel: string;
  costUsd: number;
  budgetUsd: number;
  usageRate: number;
  status: InsightStatus;
  statusLabel: string;
  unitCostLabel: string;
}

export interface AiCostMetricsResponse {
  generatedAt: string;
  rangeDays: InsightRangeDays;
  rows: AiCostMetricRow[];
}

interface SourceFixtureRow {
  sourceChannel: string;
  sourceLabel: string;
  industry: string;
  validLeadCount: number;
  mqlCount: number;
  sqlCount: number;
  opportunityCount: number;
  winCount: number;
  pipelineAmount: number;
  spendAmount: number;
  avgSalesCycleDays: number;
}

interface AccountFixtureRow {
  accountId: string;
  accountName: string;
  industry: string;
  sourceChannel: string;
  sourceLabel: string;
  leadToMqlRate: number;
  mqlToSqlRate: number;
  sqlToOpportunityRate: number;
  opportunityToWinRate: number;
  pipelineAmount: number;
}

const sourceFixturesByRange: Record<InsightRangeDays, SourceFixtureRow[]> = {
  7: [
    {
      sourceChannel: "content",
      sourceLabel: "内容获客",
      industry: "软件服务",
      validLeadCount: 7,
      mqlCount: 4,
      sqlCount: 3,
      opportunityCount: 2,
      winCount: 1,
      pipelineAmount: 90000,
      spendAmount: 6000,
      avgSalesCycleDays: 22
    },
    {
      sourceChannel: "paid_search",
      sourceLabel: "付费搜索",
      industry: "金融科技",
      validLeadCount: 5,
      mqlCount: 3,
      sqlCount: 2,
      opportunityCount: 1,
      winCount: 0,
      pipelineAmount: 55000,
      spendAmount: 9500,
      avgSalesCycleDays: 29
    },
    {
      sourceChannel: "partner",
      sourceLabel: "伙伴共销",
      industry: "制造业",
      validLeadCount: 4,
      mqlCount: 3,
      sqlCount: 2,
      opportunityCount: 1,
      winCount: 1,
      pipelineAmount: 110000,
      spendAmount: 3500,
      avgSalesCycleDays: 18
    }
  ],
  30: [
    {
      sourceChannel: "content",
      sourceLabel: "内容获客",
      industry: "软件服务",
      validLeadCount: 18,
      mqlCount: 12,
      sqlCount: 8,
      opportunityCount: 5,
      winCount: 2,
      pipelineAmount: 240000,
      spendAmount: 18000,
      avgSalesCycleDays: 27
    },
    {
      sourceChannel: "paid_search",
      sourceLabel: "付费搜索",
      industry: "金融科技",
      validLeadCount: 14,
      mqlCount: 8,
      sqlCount: 5,
      opportunityCount: 3,
      winCount: 1,
      pipelineAmount: 160000,
      spendAmount: 24000,
      avgSalesCycleDays: 31
    },
    {
      sourceChannel: "partner",
      sourceLabel: "伙伴共销",
      industry: "制造业",
      validLeadCount: 10,
      mqlCount: 7,
      sqlCount: 4,
      opportunityCount: 3,
      winCount: 1,
      pipelineAmount: 210000,
      spendAmount: 12000,
      avgSalesCycleDays: 25
    }
  ],
  90: [
    {
      sourceChannel: "content",
      sourceLabel: "内容获客",
      industry: "软件服务",
      validLeadCount: 42,
      mqlCount: 27,
      sqlCount: 18,
      opportunityCount: 11,
      winCount: 5,
      pipelineAmount: 620000,
      spendAmount: 48000,
      avgSalesCycleDays: 29
    },
    {
      sourceChannel: "paid_search",
      sourceLabel: "付费搜索",
      industry: "金融科技",
      validLeadCount: 35,
      mqlCount: 21,
      sqlCount: 14,
      opportunityCount: 9,
      winCount: 3,
      pipelineAmount: 430000,
      spendAmount: 70000,
      avgSalesCycleDays: 34
    },
    {
      sourceChannel: "partner",
      sourceLabel: "伙伴共销",
      industry: "制造业",
      validLeadCount: 24,
      mqlCount: 17,
      sqlCount: 11,
      opportunityCount: 8,
      winCount: 4,
      pipelineAmount: 510000,
      spendAmount: 25000,
      avgSalesCycleDays: 23
    }
  ]
};

const accountFixturesByRange: Record<InsightRangeDays, AccountFixtureRow[]> = {
  7: [
    {
      accountId: "acct_dev_001",
      accountName: "艾科咨询",
      industry: "软件服务",
      sourceChannel: "content",
      sourceLabel: "内容获客",
      leadToMqlRate: 0.57,
      mqlToSqlRate: 0.75,
      sqlToOpportunityRate: 0.67,
      opportunityToWinRate: 0.5,
      pipelineAmount: 90000
    },
    {
      accountId: "acct_fin_002",
      accountName: "贝塔财务运营",
      industry: "金融科技",
      sourceChannel: "paid_search",
      sourceLabel: "付费搜索",
      leadToMqlRate: 0.6,
      mqlToSqlRate: 0.67,
      sqlToOpportunityRate: 0.5,
      opportunityToWinRate: 0,
      pipelineAmount: 55000
    },
    {
      accountId: "acct_mfg_003",
      accountName: "德尔塔制造",
      industry: "制造业",
      sourceChannel: "partner",
      sourceLabel: "伙伴共销",
      leadToMqlRate: 0.75,
      mqlToSqlRate: 0.67,
      sqlToOpportunityRate: 0.5,
      opportunityToWinRate: 1,
      pipelineAmount: 110000
    }
  ],
  30: [
    {
      accountId: "acct_dev_001",
      accountName: "艾科咨询",
      industry: "软件服务",
      sourceChannel: "content",
      sourceLabel: "内容获客",
      leadToMqlRate: 0.67,
      mqlToSqlRate: 0.67,
      sqlToOpportunityRate: 0.63,
      opportunityToWinRate: 0.4,
      pipelineAmount: 240000
    },
    {
      accountId: "acct_fin_002",
      accountName: "贝塔财务运营",
      industry: "金融科技",
      sourceChannel: "paid_search",
      sourceLabel: "付费搜索",
      leadToMqlRate: 0.57,
      mqlToSqlRate: 0.63,
      sqlToOpportunityRate: 0.6,
      opportunityToWinRate: 0.33,
      pipelineAmount: 160000
    },
    {
      accountId: "acct_mfg_003",
      accountName: "德尔塔制造",
      industry: "制造业",
      sourceChannel: "partner",
      sourceLabel: "伙伴共销",
      leadToMqlRate: 0.7,
      mqlToSqlRate: 0.57,
      sqlToOpportunityRate: 0.75,
      opportunityToWinRate: 0.33,
      pipelineAmount: 210000
    }
  ],
  90: [
    {
      accountId: "acct_dev_001",
      accountName: "艾科咨询",
      industry: "软件服务",
      sourceChannel: "content",
      sourceLabel: "内容获客",
      leadToMqlRate: 0.64,
      mqlToSqlRate: 0.67,
      sqlToOpportunityRate: 0.61,
      opportunityToWinRate: 0.45,
      pipelineAmount: 620000
    },
    {
      accountId: "acct_fin_002",
      accountName: "贝塔财务运营",
      industry: "金融科技",
      sourceChannel: "paid_search",
      sourceLabel: "付费搜索",
      leadToMqlRate: 0.6,
      mqlToSqlRate: 0.67,
      sqlToOpportunityRate: 0.64,
      opportunityToWinRate: 0.33,
      pipelineAmount: 430000
    },
    {
      accountId: "acct_mfg_003",
      accountName: "德尔塔制造",
      industry: "制造业",
      sourceChannel: "partner",
      sourceLabel: "伙伴共销",
      leadToMqlRate: 0.71,
      mqlToSqlRate: 0.65,
      sqlToOpportunityRate: 0.73,
      opportunityToWinRate: 0.5,
      pipelineAmount: 510000
    }
  ]
};

export const insightFilterOptions = {
  industries: ["软件服务", "金融科技", "制造业"],
  sources: [
    { value: "content", label: "内容获客" },
    { value: "paid_search", label: "付费搜索" },
    { value: "partner", label: "伙伴共销" }
  ]
};

function buildQueryString(query: InsightsQuery) {
  const params = new URLSearchParams({
    tenantId: "tenant-dev",
    rangeDays: String(query.rangeDays),
    snapshotDate: "2026-05-06"
  });

  if (query.industry !== ALL_FILTER_VALUE) {
    params.set("industry", query.industry);
  }

  if (query.source !== ALL_FILTER_VALUE) {
    params.set("source", query.source);
  }

  return params.toString();
}

function filterSourceRows(query: InsightsQuery) {
  return sourceFixturesByRange[query.rangeDays].filter((row) => {
    const matchesIndustry = query.industry === ALL_FILTER_VALUE || row.industry === query.industry;
    const matchesSource = query.source === ALL_FILTER_VALUE || row.sourceChannel === query.source;
    return matchesIndustry && matchesSource;
  });
}

function filterAccountRows(query: InsightsQuery) {
  return accountFixturesByRange[query.rangeDays].filter((row) => {
    const matchesIndustry = query.industry === ALL_FILTER_VALUE || row.industry === query.industry;
    const matchesSource = query.source === ALL_FILTER_VALUE || row.sourceChannel === query.source;
    return matchesIndustry && matchesSource;
  });
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(amount);
}

function formatDecimal(amount: number) {
  return amount.toFixed(1);
}

function deriveStatus(ratio: number): { status: InsightStatus; statusLabel: string } {
  if (ratio <= 0.75) {
    return { status: "good", statusLabel: "健康" };
  }
  if (ratio <= 1) {
    return { status: "warning", statusLabel: "逼近阈值" };
  }
  return { status: "danger", statusLabel: "超阈值" };
}

function buildFunnelFallback(query: InsightsQuery): FunnelSnapshotResponse {
  const rows = filterSourceRows(query);
  return {
    tenantId: "tenant-dev",
    snapshotDate: "2026-05-06",
    attributionModel: "FIRST_TOUCH",
    totals: rows.reduce(
      (accumulator, row) => ({
        validLeadCount: accumulator.validLeadCount + row.validLeadCount,
        mqlCount: accumulator.mqlCount + row.mqlCount,
        sqlCount: accumulator.sqlCount + row.sqlCount,
        opportunityCount: accumulator.opportunityCount + row.opportunityCount,
        winCount: accumulator.winCount + row.winCount
      }),
      {
        validLeadCount: 0,
        mqlCount: 0,
        sqlCount: 0,
        opportunityCount: 0,
        winCount: 0
      }
    ),
    rows: rows.map((row) => ({
      sourceChannel: row.sourceChannel,
      sourceLabel: row.sourceLabel,
      industry: row.industry,
      validLeadCount: row.validLeadCount,
      mqlCount: row.mqlCount,
      sqlCount: row.sqlCount,
      opportunityCount: row.opportunityCount,
      winCount: row.winCount
    }))
  };
}

function buildSourceEfficiencyFallback(query: InsightsQuery): SourceEfficiencyResponse {
  const rows = filterSourceRows(query);
  return {
    generatedAt: "2026-05-06T18:00:00.000Z",
    rangeDays: query.rangeDays,
    totalSources: rows.length,
    rows: rows.map((row) => ({
      ...row,
      costPerSql: row.sqlCount === 0 ? 0 : row.spendAmount / row.sqlCount,
      roiMultiple: row.spendAmount === 0 ? 0 : row.pipelineAmount / row.spendAmount
    }))
  };
}

function buildAccountConversionFallback(query: InsightsQuery): AccountConversionResponse {
  return {
    generatedAt: "2026-05-06T18:00:00.000Z",
    rangeDays: query.rangeDays,
    rows: filterAccountRows(query)
  };
}

function buildRoiFallback(query: InsightsQuery): RoiMetricsResponse {
  const rows = filterSourceRows(query);
  const pipelineAmount = rows.reduce((total, row) => total + row.pipelineAmount, 0);
  const spendAmount = rows.reduce((total, row) => total + row.spendAmount, 0);
  const sqlCount = rows.reduce((total, row) => total + row.sqlCount, 0);
  const opportunityCount = rows.reduce((total, row) => total + row.opportunityCount, 0);
  const hoursSaved = rows.length * 6 + query.rangeDays / 10;
  const roiMultiple = spendAmount === 0 ? 0 : pipelineAmount / spendAmount;
  const costPerSql = sqlCount === 0 ? 0 : spendAmount / sqlCount;
  const costPerOpportunity = opportunityCount === 0 ? 0 : spendAmount / opportunityCount;

  const pipelineStatus = deriveStatus(220000 / Math.max(pipelineAmount, 1));
  const sqlStatus = deriveStatus(costPerSql / 3500);
  const opportunityStatus = deriveStatus(costPerOpportunity / 9000);
  const hoursStatus = deriveStatus(8 / Math.max(hoursSaved, 1));

  return {
    generatedAt: "2026-05-06T18:00:00.000Z",
    rangeDays: query.rangeDays,
    cards: [
      {
        id: "pipeline",
        title: "新增管道金额",
        value: formatCurrency(pipelineAmount),
        helper: `${rows.length} 个来源贡献`,
        thresholdLabel: "默认阈值不低于 22 万美元",
        status: pipelineStatus.status,
        statusLabel: pipelineStatus.statusLabel
      },
      {
        id: "cost-per-sql",
        title: "每条销售合格线索成本",
        value: formatCurrency(costPerSql),
        helper: `${sqlCount} 条销售合格线索`,
        thresholdLabel: "默认阈值不高于 3500 美元",
        status: sqlStatus.status,
        statusLabel: sqlStatus.statusLabel
      },
      {
        id: "cost-per-opportunity",
        title: "每个商机成本",
        value: formatCurrency(costPerOpportunity),
        helper: `${opportunityCount} 个商机`,
        thresholdLabel: "默认阈值不高于 9000 美元",
        status: opportunityStatus.status,
        statusLabel: opportunityStatus.statusLabel
      },
      {
        id: "hours-saved",
        title: "人均节省工时",
        value: `${formatDecimal(hoursSaved)} 小时`,
        helper: `投资回报倍数 ${formatDecimal(roiMultiple)} 倍`,
        thresholdLabel: "默认阈值人均不低于 8 小时",
        status: hoursStatus.status,
        statusLabel: hoursStatus.statusLabel
      }
    ]
  };
}

function buildAiCostFallback(query: InsightsQuery): AiCostMetricsResponse {
  const rows = filterSourceRows(query);
  const totals = rows.reduce(
    (accumulator, row) => ({
      validLeadCount: accumulator.validLeadCount + row.validLeadCount,
      sqlCount: accumulator.sqlCount + row.sqlCount,
      opportunityCount: accumulator.opportunityCount + row.opportunityCount
    }),
    {
      validLeadCount: 0,
      sqlCount: 0,
      opportunityCount: 0
    }
  );

  const leadCost = totals.validLeadCount * 24;
  const sqlCost = totals.sqlCount * 115;
  const opportunityCost = totals.opportunityCount * 210;

  const leadBudget = query.rangeDays === 90 ? 2500 : query.rangeDays === 30 ? 1200 : 450;
  const sqlBudget = query.rangeDays === 90 ? 2800 : query.rangeDays === 30 ? 1300 : 500;
  const opportunityBudget = query.rangeDays === 90 ? 3200 : query.rangeDays === 30 ? 1500 : 650;

  const leadStatus = deriveStatus(leadCost / leadBudget);
  const sqlStatus = deriveStatus(sqlCost / sqlBudget);
  const opportunityStatus = deriveStatus(opportunityCost / opportunityBudget);

  return {
    generatedAt: "2026-05-06T18:00:00.000Z",
    rangeDays: query.rangeDays,
    rows: [
      {
        scope: "lead",
        scopeLabel: "线索分诊",
        costUsd: leadCost,
        budgetUsd: leadBudget,
        usageRate: leadCost / leadBudget,
        status: leadStatus.status,
        statusLabel: leadStatus.statusLabel,
        unitCostLabel: "24 美元 / 有效线索"
      },
      {
        scope: "sql",
        scopeLabel: "销售合格线索审核",
        costUsd: sqlCost,
        budgetUsd: sqlBudget,
        usageRate: sqlCost / sqlBudget,
        status: sqlStatus.status,
        statusLabel: sqlStatus.statusLabel,
        unitCostLabel: "115 美元 / 销售合格线索"
      },
      {
        scope: "opportunity",
        scopeLabel: "商机摘要",
        costUsd: opportunityCost,
        budgetUsd: opportunityBudget,
        usageRate: opportunityCost / opportunityBudget,
        status: opportunityStatus.status,
        statusLabel: opportunityStatus.statusLabel,
        unitCostLabel: "210 美元 / 商机"
      }
    ]
  };
}

export async function fetchFunnelSnapshot(apiBaseUrl: string, query: InsightsQuery) {
  const client = createApiClient(apiBaseUrl);
  return client.get<FunnelSnapshotResponse>(`/insights/funnel-snapshots?${buildQueryString(query)}`, async () =>
    buildFunnelFallback(query)
  );
}

export async function fetchSourceEfficiency(apiBaseUrl: string, query: InsightsQuery) {
  const client = createApiClient(apiBaseUrl);
  return client.get<SourceEfficiencyResponse>(`/insights/source-efficiency?${buildQueryString(query)}`, async () =>
    buildSourceEfficiencyFallback(query)
  );
}

export async function fetchAccountConversion(apiBaseUrl: string, query: InsightsQuery) {
  const client = createApiClient(apiBaseUrl);
  return client.get<AccountConversionResponse>(`/insights/account-conversion?${buildQueryString(query)}`, async () =>
    buildAccountConversionFallback(query)
  );
}

export async function fetchRoiMetrics(apiBaseUrl: string, query: InsightsQuery) {
  const client = createApiClient(apiBaseUrl);
  return client.get<RoiMetricsResponse>(`/insights/roi-metrics?${buildQueryString(query)}`, async () =>
    buildRoiFallback(query)
  );
}

export async function fetchAiCostMetrics(apiBaseUrl: string, query: InsightsQuery) {
  const client = createApiClient(apiBaseUrl);
  return client.get<AiCostMetricsResponse>(`/insights/ai-cost-metrics?${buildQueryString(query)}`, async () =>
    buildAiCostFallback(query)
  );
}
