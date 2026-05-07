import { BadRequestException, Controller, Get, Inject, Param, Query } from "@nestjs/common";
import { AttributionService } from "./attribution.service.js";

@Controller("attribution")
export class AttributionController {
  constructor(@Inject(AttributionService) private readonly attributionService: AttributionService) {}

  @Get("models")
  listModels() {
    return this.attributionService.listSupportedModels();
  }

  @Get("first-touch/:leadId")
  getFirstTouch(@Param("leadId") leadId: string, @Query("tenantId") tenantId?: string) {
    if (!tenantId) {
      throw new BadRequestException("tenantId is required");
    }

    return this.attributionService.resolveFirstTouch(tenantId, leadId);
  }

  @Get("multi-touch/:leadId")
  getMultiTouch(@Param("leadId") leadId: string, @Query("tenantId") tenantId?: string) {
    if (!tenantId) {
      throw new BadRequestException("tenantId is required");
    }

    return this.attributionService.resolveMultiTouch(tenantId, leadId);
  }
}
