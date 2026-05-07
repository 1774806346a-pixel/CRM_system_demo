import { Body, Controller, Get, Inject, Param, Post, Req, UseGuards } from "@nestjs/common";
import { Audit } from "../audit/audit.decorators.js";
import { attachAuditMetadata } from "../audit/audit.utils.js";
import { DataScopeGuard } from "../iam/data-scope.guard.js";
import { IamAuthGuard } from "../iam/iam-auth.guard.js";
import { RequirePermission, RequireScope } from "../iam/iam.decorators.js";
import type { IamRequest } from "../iam/iam.request.js";
import { PermissionGuard } from "../iam/permission.guard.js";
import { TenantGuard } from "../tenant/tenant.guard.js";
import { CreateLeadDto } from "./dto/create-lead.dto.js";
import { LeadService } from "./lead.service.js";

@Controller("leads")
@UseGuards(TenantGuard, IamAuthGuard, PermissionGuard, DataScopeGuard)
export class LeadController {
  constructor(@Inject(LeadService) private readonly leadService: LeadService) {}

  @Post()
  @RequirePermission("lead.create")
  @Audit({ action: "lead.create", resourceType: "lead" })
  create(@Body() body: CreateLeadDto, @Req() request: IamRequest) {
    return this.leadService.create(
      body,
      request.actor
        ? {
            id: request.actor.id,
            teamId: request.actor.teamId
          }
        : undefined
    );
  }

  @Get(":id")
  @RequirePermission("lead.read")
  @RequireScope({
    resourceType: "lead",
    lookup: {
      kind: "param",
      key: "id"
    }
  })
  @Audit({ action: "lead.read", resourceType: "lead" })
  findOne(@Param("id") id: string) {
    const lead = this.leadService.findById(id);
    return attachAuditMetadata(lead, {
      resourceId: lead.id,
      before: null,
      after: lead
    });
  }
}
