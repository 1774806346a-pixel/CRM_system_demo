import { AsyncLocalStorage } from "node:async_hooks";
import { Injectable } from "@nestjs/common";
import type { TenantContext } from "./tenant.entity.js";
import { DEFAULT_TENANT_ID } from "./tenant.entity.js";

@Injectable()
export class TenantContextStore {
  private readonly storage = new AsyncLocalStorage<TenantContext>();

  run<T>(context: TenantContext, callback: () => T): T {
    return this.storage.run(context, callback);
  }

  getContext() {
    return this.storage.getStore() ?? {
      tenantId: DEFAULT_TENANT_ID,
      source: "default" as const
    };
  }

  getTenantId() {
    return this.getContext().tenantId;
  }
}
