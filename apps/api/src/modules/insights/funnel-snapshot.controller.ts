import { BadRequestException, Controller, Get, Inject, Query } from "@nestjs/common";
import { FunnelSnapshotService } from "./funnel-snapshot.service.js";

@Controller("insights")
export class FunnelSnapshotController {
  constructor(@Inject(FunnelSnapshotService) private readonly funnelSnapshotService: FunnelSnapshotService) {}

  @Get("funnel-snapshots")
  getSnapshot(@Query("tenantId") tenantId?: string, @Query("snapshotDate") snapshotDate?: string) {
    if (!tenantId) {
      throw new BadRequestException("tenantId is required");
    }
    if (!snapshotDate) {
      throw new BadRequestException("snapshotDate is required");
    }

    return this.funnelSnapshotService.generateSnapshot(tenantId, snapshotDate);
  }
}
