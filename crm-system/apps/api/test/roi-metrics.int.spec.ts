import "reflect-metadata";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AttributionQuery } from "../src/modules/attribution/attribution.query.js";
import { AttributionService } from "../src/modules/attribution/attribution.service.js";
import { FirstTouchAttributionStrategy } from "../src/modules/attribution/first-touch-attribution.strategy.js";
import { MultiTouchAttributionStrategy } from "../src/modules/attribution/multi-touch-attribution.strategy.js";
import { FunnelSnapshotService } from "../src/modules/insights/funnel-snapshot.service.js";
import { InsightsController } from "../src/modules/insights/insights.controller.js";
import { InsightsQuery } from "../src/modules/insights/insights.query.js";
import { AiCostMetricsService } from "../src/modules/insights/ai-cost-metrics.service.js";
import { RoiMetricsService } from "../src/modules/insights/roi-metrics.service.js";

describe("Revenue Insights API", () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [InsightsController],
      providers: [
        InsightsQuery,
        RoiMetricsService,
        AiCostMetricsService,
        FunnelSnapshotService,
        AttributionQuery,
        FirstTouchAttributionStrategy,
        MultiTouchAttributionStrategy,
        AttributionService
      ]
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true
      })
    );
    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it("returns filtered funnel, source efficiency, and account conversion data for the current frontend contract", async () => {
    const server = app.getHttpServer();
    const query = {
      tenantId: "tenant-dev",
      snapshotDate: "2026-05-06",
      rangeDays: 7,
      industry: "Manufacturing",
      source: "partner"
    };

    const funnelResponse = await request(server).get("/insights/funnel-snapshots").query(query).expect(200);
    expect(funnelResponse.body).toMatchObject({
      tenantId: "tenant-dev",
      snapshotDate: "2026-05-06",
      attributionModel: "FIRST_TOUCH",
      totals: {
        validLeadCount: 4,
        mqlCount: 3,
        sqlCount: 2,
        opportunityCount: 1,
        winCount: 1
      },
      rows: [
        {
          sourceChannel: "partner",
          sourceLabel: "伙伴共销",
          industry: "Manufacturing",
          validLeadCount: 4,
          mqlCount: 3,
          sqlCount: 2,
          opportunityCount: 1,
          winCount: 1
        }
      ]
    });

    const sourceEfficiencyResponse = await request(server).get("/insights/source-efficiency").query(query).expect(200);
    expect(sourceEfficiencyResponse.body).toMatchObject({
      rangeDays: 7,
      totalSources: 1,
      rows: [
        {
          sourceChannel: "partner",
          sourceLabel: "伙伴共销",
          industry: "Manufacturing",
          validLeadCount: 4,
          sqlCount: 2,
          opportunityCount: 1,
          winCount: 1,
          pipelineAmount: 110000,
          spendAmount: 3500,
          avgSalesCycleDays: 18,
          costPerSql: 1750,
          roiMultiple: 31.428571428571427
        }
      ]
    });

    const accountConversionResponse = await request(server).get("/insights/account-conversion").query(query).expect(200);
    expect(accountConversionResponse.body).toMatchObject({
      rangeDays: 7,
      rows: [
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
      ]
    });
  });

  it("returns ROI cards with the frontend threshold labels and statuses", async () => {
    const response = await request(app.getHttpServer())
      .get("/insights/roi-metrics")
      .query({
        tenantId: "tenant-dev",
        snapshotDate: "2026-05-06",
        rangeDays: 30
      })
      .expect(200);

    expect(response.body.rangeDays).toBe(30);
    expect(response.body.cards).toEqual([
      {
        id: "pipeline",
        title: "新增 Pipeline",
        value: "$610,000",
        helper: "3 个来源贡献",
        thresholdLabel: "默认阈值 >= $220k",
        status: "good",
        statusLabel: "健康"
      },
      {
        id: "cost-per-sql",
        title: "每 SQL 成本",
        value: "$3,176",
        helper: "17 条 SQL",
        thresholdLabel: "默认阈值 <= $3.5k",
        status: "warning",
        statusLabel: "逼近阈值"
      },
      {
        id: "cost-per-opportunity",
        title: "每 Opportunity 成本",
        value: "$4,909",
        helper: "11 个商机",
        thresholdLabel: "默认阈值 <= $9k",
        status: "good",
        statusLabel: "健康"
      },
      {
        id: "hours-saved",
        title: "人均节省工时",
        value: "21.0h",
        helper: "ROI 11.3x",
        thresholdLabel: "默认阈值 >= 8h / 人",
        status: "good",
        statusLabel: "健康"
      }
    ]);
  });

  it("returns AI cost metrics with budget usage states aligned to the selected time window", async () => {
    const response = await request(app.getHttpServer())
      .get("/insights/ai-cost-metrics")
      .query({
        tenantId: "tenant-dev",
        snapshotDate: "2026-05-06",
        rangeDays: 30
      })
      .expect(200);

    expect(response.body.rangeDays).toBe(30);
    expect(response.body.rows).toEqual([
      {
        scope: "lead",
        scopeLabel: "Lead 分诊",
        costUsd: 1008,
        budgetUsd: 1200,
        usageRate: 0.84,
        status: "warning",
        statusLabel: "逼近阈值",
        unitCostLabel: "$24 / 有效线索"
      },
      {
        scope: "sql",
        scopeLabel: "SQL 审核",
        costUsd: 1955,
        budgetUsd: 1300,
        usageRate: 1.5038461538461538,
        status: "danger",
        statusLabel: "超阈值",
        unitCostLabel: "$115 / SQL"
      },
      {
        scope: "opportunity",
        scopeLabel: "Opportunity 摘要",
        costUsd: 2310,
        budgetUsd: 1500,
        usageRate: 1.54,
        status: "danger",
        statusLabel: "超阈值",
        unitCostLabel: "$210 / 商机"
      }
    ]);
  });
});
