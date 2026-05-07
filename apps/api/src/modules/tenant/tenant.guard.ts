import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import type { IamRequest } from "../iam/iam.request.js";

@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<IamRequest>();

    if (!request.tenant?.tenantId) {
      throw new UnauthorizedException("Tenant context is required");
    }

    return true;
  }
}
