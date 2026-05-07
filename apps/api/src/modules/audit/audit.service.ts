import { Injectable } from "@nestjs/common";
import type { AuditLogEntity } from "./audit.entity.js";

@Injectable()
export class AuditService {
  private readonly logs: AuditLogEntity[] = [];

  record(entry: AuditLogEntity) {
    this.logs.push(entry);
    return entry;
  }

  query(filters: { requestId?: string; action?: string; resourceType?: string }) {
    return this.logs.filter((entry) => {
      if (filters.requestId && entry.requestId !== filters.requestId) {
        return false;
      }

      if (filters.action && entry.action !== filters.action) {
        return false;
      }

      if (filters.resourceType && entry.resource.type !== filters.resourceType) {
        return false;
      }

      return true;
    });
  }
}
