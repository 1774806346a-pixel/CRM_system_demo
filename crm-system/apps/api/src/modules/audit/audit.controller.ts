import { Controller, Get, Inject, Query, UseGuards } from "@nestjs/common";
import { DataScopeGuard } from "../iam/data-scope.guard.js";
import { IamAuthGuard } from "../iam/iam-auth.guard.js";
import { RequirePermission } from "../iam/iam.decorators.js";
import { PermissionGuard } from "../iam/permission.guard.js";
import { AuditService } from "./audit.service.js";

@Controller("audit")
@UseGuards(IamAuthGuard, PermissionGuard, DataScopeGuard)
export class AuditController {
  constructor(@Inject(AuditService) private readonly auditService: AuditService) {}

  @Get("logs")
  @RequirePermission("audit.read")
  findLogs(@Query("requestId") requestId?: string, @Query("action") action?: string, @Query("resource") resource?: string) {
    return this.auditService.query({
      requestId,
      action,
      resourceType: resource
    });
  }
}
