import { CanActivate, ExecutionContext, Inject, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { IAM_SCOPE_METADATA_KEY } from "./iam.constants.js";
import type { ScopeRequirement } from "./iam.decorators.js";
import type { IamRequest } from "./iam.request.js";
import { IamService } from "./iam.service.js";
import { ResourceAccessService } from "./resource-access.service.js";

@Injectable()
export class DataScopeGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(IamService) private readonly iamService: IamService,
    @Inject(ResourceAccessService) private readonly resourceAccessService: ResourceAccessService
  ) {}

  canActivate(context: ExecutionContext) {
    const requirement = this.reflector.getAllAndOverride<ScopeRequirement>(IAM_SCOPE_METADATA_KEY, [
      context.getHandler(),
      context.getClass()
    ]);

    if (!requirement) {
      return true;
    }

    const request = context.switchToHttp().getRequest<IamRequest>();
    if (!request.actor) {
      return true;
    }

    const resource = this.resourceAccessService.resolve(requirement, request);
    this.iamService.assertDataScope(request.actor, resource);
    return true;
  }
}
