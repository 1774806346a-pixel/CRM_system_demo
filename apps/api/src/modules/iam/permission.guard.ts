import { CanActivate, ExecutionContext, Inject, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { IAM_PERMISSION_METADATA_KEY } from "./iam.constants.js";
import type { IamRequest } from "./iam.request.js";
import { IamService } from "./iam.service.js";
import type { Permission } from "./iam.types.js";

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(IamService) private readonly iamService: IamService
  ) {}

  canActivate(context: ExecutionContext) {
    const permission = this.reflector.getAllAndOverride<Permission>(IAM_PERMISSION_METADATA_KEY, [
      context.getHandler(),
      context.getClass()
    ]);

    if (!permission) {
      return true;
    }

    const request = context.switchToHttp().getRequest<IamRequest>();
    if (!request.actor) {
      return true;
    }

    this.iamService.assertPermission(request.actor, permission);
    return true;
  }
}
