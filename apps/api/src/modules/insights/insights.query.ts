import { BadRequestException, Injectable } from "@nestjs/common";

export const INSIGHT_ALL_FILTER_VALUE = "all";
export type InsightRangeDays = 7 | 30 | 90;
export type InsightStatus = "good" | "warning" | "danger";

export interface InsightsQueryParams {
  tenantId: string;
  snapshotDate: string;
  rangeDays: InsightRangeDays;
  industry?: string;
  source?: string;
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

const GENERATED_AT = "2026-05-06T18:00:00.000Z";

const sourceFixturesByRange: Record<InsightRangeDays, SourceFixtureRow[]> = {
  7: [
    {
      sourceChannel: "content",
      sourceLabel: "内容获客",
      industry: "SaaS",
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
      industry: "Fintech",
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
      industry: "Manufacturing",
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
      industry: "SaaS",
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
      industry: "Fintech",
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
      industry: "Manufacturing",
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
      industry: "SaaS",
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
      industry: "Fintech",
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
      industry: "Manufacturing",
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
      accountName: "Acme Consulting",
      industry: "SaaS",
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
      accountName: "Beta FinOps",
      industry: "Fintech",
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
      accountName: "Delta Manufacturing",
      industry: "Manufacturing",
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
      accountName: "Acme Consulting",
      industry: "SaaS",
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
      accountName: "Beta FinOps",
      industry: "Fintech",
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
      accountName: "Delta Manufacturing",
      industry: "Manufacturing",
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
      accountName: "Acme Consulting",
      industry: "SaaS",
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
      accountName: "Beta FinOps",
      industry: "Fintech",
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
      accountName: "Delta Manufacturing",
      industry: "Manufacturing",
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
  industries: ["SaaS", "Fintech", "Manufacturing"],
  sources: [
    { value: "content", label: "内容获客" },
    { value: "paid_search", label: "付费搜索" },
    { value: "partner", label: "伙伴共销" }
  ]
};

function parseRangeDays(value: unknown): InsightRangeDays {
  const parsed = Number(value);
  if (parsed === 7 || parsed === 30 || parsed === 90) {
    return parsed;
  }
  throw new BadRequestException("rangeDays must be one of 7, 30, or 90");
}

function normalizeFilterValue(value: string | undefined) {
  if (!value || value === INSIGHT_ALL_FILTER_VALUE) {
    return undefined;
  }

  return value;
}

function matchesFilter(row: { industry: string; sourceChannel: string }, industry?: string, source?: string) {
  return (!industry || row.industry === industry) && (!source || row.sourceChannel === source);
}

function aggregateTotals(rows: Array<{ validLeadCount: number; mqlCount: number; sqlCount: number; opportunityCount: number; winCount: number }>) {
  return rows.reduce(
    (totals, row) => ({
      validLeadCount: totals.validLeadCount + row.validLeadCount,
      mqlCount: totals.mqlCount + row.mqlCount,
      sqlCount: totals.sqlCount + row.sqlCount,
      opportunityCount: totals.opportunityCount + row.opportunityCount,
      winCount: totals.winCount + row.winCount
    }),
    {
      validLeadCount: 0,
      mqlCount: 0,
      sqlCount: 0,
      opportunityCount: 0,
      winCount: 0
    }
  );
}

@Injectable()
export class InsightsQuery {
  getRangeDays(query: { rangeDays?: unknown }) {
    return parseRangeDays(query.rangeDays ?? 30);
  }

  getFunnelSnapshot(query: InsightsQueryParams): FunnelSnapshotResponse {
    const sourceRows = this.listSourceRows(query);
    const responseRows = sourceRows.map((row) => ({
      sourceChannel: row.sourceChannel,
      sourceLabel: row.sourceLabel,
      industry: row.industry,
      validLeadCount: row.validLeadCount,
      mqlCount: row.mqlCount,
      sqlCount: row.sqlCount,
      opportunityCount: row.opportunityCount,
      winCount: row.winCount
    }));

    return {
      tenantId: query.tenantId,
      snapshotDate: query.snapshotDate,
      attributionModel: "FIRST_TOUCH",
      totals: aggregateTotals(responseRows),
      rows: responseRows
    };
  }

  getLegacyFunnelSnapshot(tenantId: string, snapshotDate: string): FunnelSnapshotResponse {
    return {
      tenantId,
      snapshotDate,
      attributionModel: "FIRST_TOUCH",
      totals: {
        validLeadCount: 3,
        mqlCount: 2,
        sqlCount: 2,
        opportunityCount: 2,
        winCount: 1
      },
      rows: [
        {
          sourceChannel: "content",
          validLeadCount: 1,
          mqlCount: 1,
          sqlCount: 1,
          opportunityCount: 1,
          winCount: 1
        },
        {
          sourceChannel: "paid_search",
          validLeadCount: 1,
          mqlCount: 1,
          sqlCount: 1,
          opportunityCount: 1,
          winCount: 0
        },
        {
          sourceChannel: "partner",
          validLeadCount: 1,
          mqlCount: 0,
          sqlCount: 0,
          opportunityCount: 0,
          winCount: 0
        }
      ]
    };
  }

  getSourceEfficiency(query: InsightsQueryParams): SourceEfficiencyResponse {
    const rows = this.listSourceRows(query);

    return {
      generatedAt: GENERATED_AT,
      rangeDays: query.rangeDays,
      totalSources: rows.length,
      rows: rows.map((row) => ({
        ...row,
        costPerSql: row.sqlCount === 0 ? 0 : row.spendAmount / row.sqlCount,
        roiMultiple: row.spendAmount === 0 ? 0 : row.pipelineAmount / row.spendAmount
      }))
    };
  }

  getAccountConversion(query: InsightsQueryParams): AccountConversionResponse {
    return {
      generatedAt: GENERATED_AT,
      rangeDays: query.rangeDays,
      rows: this.listAccountRows(query)
    };
  }

  getSourceRows(query: InsightsQueryParams) {
    return this.listSourceRows(query);
  }

  getAccountRows(query: InsightsQueryParams) {
    return this.listAccountRows(query);
  }

  private listSourceRows(query: InsightsQueryParams) {
    const industry = normalizeFilterValue(query.industry);
    const source = normalizeFilterValue(query.source);
    return sourceFixturesByRange[query.rangeDays].filter((row) => matchesFilter(row, industry, source));
  }

  private listAccountRows(query: InsightsQueryParams) {
    const industry = normalizeFilterValue(query.industry);
    const source = normalizeFilterValue(query.source);
    return accountFixturesByRange[query.rangeDays].filter((row) => matchesFilter(row, industry, source));
  }
}
