import { BadRequestException, Controller, Get, Inject, Query } from "@nestjs/common";
import { FunnelSnapshotService } from "./funnel-snapshot.service.js";
import { AiCostMetricsService } from "./ai-cost-metrics.service.js";
import { InsightsQuery, type InsightsQueryParams } from "./insights.query.js";
import { RoiMetricsService } from "./roi-metrics.service.js";

type RawInsightsQuery = {
  tenantId?: string;
  snapshotDate?: string;
  rangeDays?: string;
  industry?: string;
  source?: string;
};

@Controller("insights")
export class InsightsController {
  constructor(
    @Inject(FunnelSnapshotService) private readonly funnelSnapshotService: FunnelSnapshotService,
    @Inject(InsightsQuery) private readonly insightsQuery: InsightsQuery,
    @Inject(RoiMetricsService) private readonly roiMetricsService: RoiMetricsService,
    @Inject(AiCostMetricsService) private readonly aiCostMetricsService: AiCostMetricsService
  ) {}

  @Get("funnel-snapshots")
  getFunnelSnapshot(@Query() query: RawInsightsQuery) {
    const tenantId = this.requireTenantId(query.tenantId);
    const snapshotDate = this.requireSnapshotDate(query.snapshotDate);

    if (!query.rangeDays) {
      return this.funnelSnapshotService.generateSnapshot(tenantId, snapshotDate);
    }

    return this.insightsQuery.getFunnelSnapshot(this.parseDashboardQuery(query, tenantId, snapshotDate));
  }

  @Get("source-efficiency")
  getSourceEfficiency(@Query() query: RawInsightsQuery) {
    return this.insightsQuery.getSourceEfficiency(
      this.parseDashboardQuery(query, this.requireTenantId(query.tenantId), this.requireSnapshotDate(query.snapshotDate))
    );
  }

  @Get("account-conversion")
  getAccountConversion(@Query() query: RawInsightsQuery) {
    return this.insightsQuery.getAccountConversion(
      this.parseDashboardQuery(query, this.requireTenantId(query.tenantId), this.requireSnapshotDate(query.snapshotDate))
    );
  }

  @Get("roi-metrics")
  getRoiMetrics(@Query() query: RawInsightsQuery) {
    return this.roiMetricsService.getMetrics(
      this.parseDashboardQuery(query, this.requireTenantId(query.tenantId), this.requireSnapshotDate(query.snapshotDate))
    );
  }

  @Get("ai-cost-metrics")
  getAiCostMetrics(@Query() query: RawInsightsQuery) {
    return this.aiCostMetricsService.getMetrics(
      this.parseDashboardQuery(query, this.requireTenantId(query.tenantId), this.requireSnapshotDate(query.snapshotDate))
    );
  }

  private parseDashboardQuery(query: RawInsightsQuery, tenantId: string, snapshotDate: string): InsightsQueryParams {
    return {
      tenantId,
      snapshotDate,
      rangeDays: this.insightsQuery.getRangeDays({ rangeDays: query.rangeDays }),
      industry: query.industry,
      source: query.source
    };
  }

  private requireTenantId(tenantId?: string) {
    if (!tenantId) {
      throw new BadRequestException("tenantId is required");
    }

    return tenantId;
  }

  private requireSnapshotDate(snapshotDate?: string) {
    if (!snapshotDate) {
      throw new BadRequestException("snapshotDate is required");
    }

    return snapshotDate;
  }
}
