import { BadRequestException, Inject, Injectable, NestMiddleware } from "@nestjs/common";
import { DEFAULT_TENANT_ID, type TenantContext } from "./tenant.entity.js";
import { TenantContextStore } from "./tenant-context.store.js";

interface TenantRequest {
  headers: Record<string, string | string[] | undefined>;
  query?: Record<string, unknown>;
  tenant?: TenantContext;
}

const TENANT_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,63}$/;

function readSingleHeader(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function readSingleQuery(value: unknown) {
  return Array.isArray(value) ? String(value[0] ?? "") : typeof value === "string" ? value : undefined;
}

@Injectable()
export class TenantContextMiddleware implements NestMiddleware {
  constructor(@Inject(TenantContextStore) private readonly tenantContextStore: TenantContextStore) {}

  use(request: TenantRequest, _response: unknown, next: () => void) {
    const headerTenantId = readSingleHeader(request.headers["x-tenant-id"]);
    const queryTenantId = readSingleQuery(request.query?.tenantId);
    const tenantId = (headerTenantId ?? queryTenantId ?? DEFAULT_TENANT_ID).trim();

    if (!TENANT_ID_PATTERN.test(tenantId)) {
      throw new BadRequestException("Invalid tenant id");
    }

    const context: TenantContext = {
      tenantId,
      source: headerTenantId ? "header" : queryTenantId ? "query" : "default"
    };

    request.tenant = context;
    this.tenantContextStore.run(context, next);
  }
}
