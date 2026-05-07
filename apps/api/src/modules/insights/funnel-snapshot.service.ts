import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { AttributionQuery } from "../attribution/attribution.query.js";
import { AttributionService } from "../attribution/attribution.service.js";
import { FUNNEL_DEFINITION_VERSION } from "../shared/funnel-definition.js";
import { FUNNEL_SNAPSHOT_CONFIG } from "./funnel-snapshot.config.js";

interface FunnelSnapshotCounts {
  validLeadCount: number;
  mqlCount: number;
  sqlCount: number;
  opportunityCount: number;
  winCount: number;
}

interface FunnelSnapshotRow extends FunnelSnapshotCounts {
  sourceChannel: string;
}

@Injectable()
export class FunnelSnapshotService {
  constructor(
    @Inject(AttributionQuery) private readonly attributionQuery: AttributionQuery,
    @Inject(AttributionService) private readonly attributionService: AttributionService
  ) {}

  generateSnapshot(tenantId: string, snapshotDate: string) {
    const snapshotBoundary = new Date(`${snapshotDate}T23:59:59.999Z`);
    if (Number.isNaN(snapshotBoundary.getTime())) {
      throw new BadRequestException("snapshotDate must be YYYY-MM-DD");
    }

    const rowsBySourceChannel = new Map<string, FunnelSnapshotRow>();
    const journeys = this.attributionQuery
      .listJourneys(tenantId)
      .filter((journey) => journey.leadAt.getTime() <= snapshotBoundary.getTime());

    for (const journey of journeys) {
      const sourceChannel = this.resolveSourceChannel(tenantId, journey.leadId);
      const row = rowsBySourceChannel.get(sourceChannel) ?? this.createEmptyRow(sourceChannel);

      row.validLeadCount += this.hasReachedStage(journey.leadAt, snapshotBoundary) ? 1 : 0;
      row.mqlCount += this.hasReachedStage(journey.mqlAt, snapshotBoundary) ? 1 : 0;
      row.sqlCount += this.hasReachedStage(journey.sqlAt, snapshotBoundary) ? 1 : 0;
      row.opportunityCount += this.hasReachedStage(journey.opportunityAt, snapshotBoundary) ? 1 : 0;
      row.winCount += this.hasReachedStage(journey.winAt, snapshotBoundary) ? 1 : 0;

      rowsBySourceChannel.set(sourceChannel, row);
    }

    const rows = Array.from(rowsBySourceChannel.values()).sort((left, right) =>
      left.sourceChannel.localeCompare(right.sourceChannel)
    );

    return {
      tenantId,
      snapshotDate,
      generatedAt: snapshotBoundary.toISOString(),
      attributionModel: FUNNEL_SNAPSHOT_CONFIG.defaultAttributionModel,
      definitionVersion: FUNNEL_DEFINITION_VERSION,
      stages: [...FUNNEL_SNAPSHOT_CONFIG.stageOrder],
      schedule: {
        ...FUNNEL_SNAPSHOT_CONFIG.schedule,
        stagePath: [...FUNNEL_SNAPSHOT_CONFIG.stageOrder]
      },
      totals: rows.reduce(
        (totals, row) => {
          totals.validLeadCount += row.validLeadCount;
          totals.mqlCount += row.mqlCount;
          totals.sqlCount += row.sqlCount;
          totals.opportunityCount += row.opportunityCount;
          totals.winCount += row.winCount;
          return totals;
        },
        this.createEmptyCounts()
      ),
      rows
    };
  }

  private resolveSourceChannel(tenantId: string, leadId: string) {
    try {
      return this.attributionService.resolveFirstTouch(tenantId, leadId).touch.sourceChannel;
    } catch {
      return "unattributed";
    }
  }

  private hasReachedStage(value: Date | null | undefined, boundary: Date) {
    return Boolean(value) && (value as Date).getTime() <= boundary.getTime();
  }

  private createEmptyRow(sourceChannel: string): FunnelSnapshotRow {
    return {
      sourceChannel,
      ...this.createEmptyCounts()
    };
  }

  private createEmptyCounts(): FunnelSnapshotCounts {
    return {
      validLeadCount: 0,
      mqlCount: 0,
      sqlCount: 0,
      opportunityCount: 0,
      winCount: 0
    };
  }
}
