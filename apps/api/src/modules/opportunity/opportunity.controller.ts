import { Body, Controller, Inject, Param, Post, UseGuards } from "@nestjs/common";
import { Audit } from "../audit/audit.decorators.js";
import { DataScopeGuard } from "../iam/data-scope.guard.js";
import { IamAuthGuard } from "../iam/iam-auth.guard.js";
import { RequirePermission, RequireScope } from "../iam/iam.decorators.js";
import { PermissionGuard } from "../iam/permission.guard.js";
import { OpportunityService } from "./opportunity.service.js";

@Controller("opportunities")
@UseGuards(IamAuthGuard, PermissionGuard, DataScopeGuard)
export class OpportunityController {
  constructor(@Inject(OpportunityService) private readonly opportunityService: OpportunityService) {}

  @Post()
  @RequirePermission("opportunity.create")
  @RequireScope({
    resourceType: "opportunity",
    lookup: {
      kind: "body-owner",
      key: "ownerId"
    }
  })
  @Audit({ action: "opportunity.create", resourceType: "opportunity" })
  create(
    @Body()
    body: {
      sqlId: string;
      name: string;
      ownerId: string;
      expectedValue?: number;
      expectedCloseDate?: string;
    }
  ) {
    return this.opportunityService.create(body);
  }

  @Post(":id/stage")
  @RequirePermission("opportunity.update-stage")
  @RequireScope({
    resourceType: "opportunity",
    lookup: {
      kind: "param",
      key: "id"
    }
  })
  @Audit({ action: "opportunity.update-stage", resourceType: "opportunity" })
  updateStage(
    @Param("id") id: string,
    @Body()
    body: {
      nextStage: "QUALIFIED" | "DISCOVERY" | "PROPOSAL" | "NEGOTIATION" | "WON" | "LOST";
      reason?: string;
      expectedVersion?: number;
    }
  ) {
    return this.opportunityService.updateStage(id, body.nextStage, body.reason, body.expectedVersion);
  }
}
