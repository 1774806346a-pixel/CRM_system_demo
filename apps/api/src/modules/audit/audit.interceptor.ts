import { CallHandler, ExecutionContext, Inject, Injectable, NestInterceptor } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { randomUUID } from "node:crypto";
import { Observable, tap } from "rxjs";
import type { IamRequest } from "../iam/iam.request.js";
import { AUDIT_METADATA_KEY } from "./audit.constants.js";
import type { AuditConfig } from "./audit.decorators.js";
import { AuditService } from "./audit.service.js";
import { extractAuditMetadata, snapshotAuditValue } from "./audit.utils.js";

interface HttpResponseLike {
  setHeader(name: string, value: string): void;
}

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(AuditService) private readonly auditService: AuditService
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const config = this.reflector.getAllAndOverride<AuditConfig>(AUDIT_METADATA_KEY, [
      context.getHandler(),
      context.getClass()
    ]);

    if (!config) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<IamRequest>();
    const response = context.switchToHttp().getResponse<HttpResponseLike>();
    const requestId = request.headers["x-request-id"] ?? randomUUID();
    response.setHeader("X-Request-Id", requestId);

    return next.handle().pipe(
      tap((result) => {
        const metadata = extractAuditMetadata(result);

        this.auditService.record({
          actor: request.actor
            ? {
                id: request.actor.id,
                email: request.actor.email,
                role: request.actor.role
              }
            : null,
          action: config.action,
          resource: {
            type: config.resourceType,
            id: metadata?.resourceId ?? null
          },
          before: snapshotAuditValue(metadata?.before ?? null),
          after: snapshotAuditValue(metadata?.after ?? result),
          requestId,
          createdAt: new Date().toISOString()
        });
      })
    );
  }
}
