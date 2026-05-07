import { Controller, Get, Inject, Param, Query, UseGuards } from "@nestjs/common";
import { Audit } from "../audit/audit.decorators.js";
import { attachAuditMetadata } from "../audit/audit.utils.js";
import { DataScopeGuard } from "../iam/data-scope.guard.js";
import { IamAuthGuard } from "../iam/iam-auth.guard.js";
import { RequirePermission, RequireScope } from "../iam/iam.decorators.js";
import { PermissionGuard } from "../iam/permission.guard.js";
import { Account360Service } from "./account-360.service.js";

@Controller("accounts")
@UseGuards(IamAuthGuard, PermissionGuard, DataScopeGuard)
export class Account360Controller {
  constructor(@Inject(Account360Service) private readonly account360Service: Account360Service) {}

  @Get(":id/360")
  @RequirePermission("account.read-360")
  @RequireScope({
    resourceType: "account",
    lookup: {
      kind: "param",
      key: "id"
    }
  })
  @Audit({ action: "account.read-360", resourceType: "account" })
  getAccount360(@Param("id") id: string, @Query("scope") scope?: string) {
    const summary = this.account360Service.getAccount360(id, scope);
    return attachAuditMetadata(summary, {
      resourceId: id,
      before: null,
      after: summary
    });
  }
}
