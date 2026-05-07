export interface TenantEntity {
  id: string;
  name: string;
  phase: "foundation" | "production";
  isolationMode: "application-filter" | "database-rls";
  createdAt: Date;
  updatedAt: Date;
}

export interface TenantContext {
  tenantId: string;
  source: "header" | "query" | "default";
}

export const DEFAULT_TENANT_ID = "tenant-dev";
