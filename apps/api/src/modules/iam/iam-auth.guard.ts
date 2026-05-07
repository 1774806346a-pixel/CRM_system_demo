import { CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { AuthService } from "../auth/auth.service.js";
import { IamService } from "./iam.service.js";
import type { IamRequest } from "./iam.request.js";

@Injectable()
export class IamAuthGuard implements CanActivate {
  constructor(
    @Inject(AuthService) private readonly authService: AuthService,
    @Inject(IamService) private readonly iamService: IamService
  ) {}

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<IamRequest>();
    const authorization = request.headers.authorization;

    if (!authorization) {
      if (this.iamService.isEnforced()) {
        throw new UnauthorizedException("Bearer token is required");
      }

      return true;
    }

    if (!authorization.startsWith("Bearer ")) {
      throw new UnauthorizedException("Bearer token is required");
    }

    request.authUser = this.authService.authenticateAccessToken(authorization.slice("Bearer ".length));
    request.actor = this.iamService.resolveActor(request.authUser);
    return true;
  }
}
