import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { TenantContextStore } from "./tenant-context.store.js";

interface TenantScopedRecord {
  id: string;
  tenantId: string;
}

@Injectable()
export class TenantQueryService {
  constructor(@Inject(TenantContextStore) private readonly tenantContextStore: TenantContextStore) {}

  currentTenantId() {
    return this.tenantContextStore.getTenantId();
  }

  scopedKey(value: string, tenantId = this.currentTenantId()) {
    return `${tenantId}:${value}`;
  }

  filter<T extends { tenantId: string }>(records: Iterable<T>, tenantId = this.currentTenantId()) {
    return Array.from(records).filter((record) => record.tenantId === tenantId);
  }

  findByIdOrThrow<T extends TenantScopedRecord>(
    records: Map<string, T>,
    id: string,
    resourceName: string,
    tenantId = this.currentTenantId()
  ) {
    const record = records.get(id);
    if (!record || record.tenantId !== tenantId) {
      throw new NotFoundException(`${resourceName} ${id} not found`);
    }

    return record;
  }

  withTenantWhere<TWhere extends Record<string, unknown>>(where: TWhere, tenantId = this.currentTenantId()) {
    return {
      ...where,
      tenantId
    };
  }
}
