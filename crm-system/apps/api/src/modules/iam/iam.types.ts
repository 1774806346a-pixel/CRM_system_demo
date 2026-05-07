export type Role = "Admin" | "MarketingOps" | "SDR" | "AE" | "Manager" | "RevOps";

export type DataScope = "self" | "team" | "global";

export type Permission =
  | "lead.create"
  | "lead.read"
  | "account.read-360"
  | "opportunity.create"
  | "opportunity.update-stage"
  | "audit.read";

export interface ActorProfile {
  id: string;
  email: string;
  name: string;
  role: Role;
  teamId: string;
  dataScope: DataScope;
}

export interface ResourceAccessContext {
  resourceType: "lead" | "account" | "opportunity";
  resourceId: string;
  ownerId?: string | null;
  teamId?: string | null;
}

export interface RequestAuditContext {
  actor: ActorProfile | null;
  requestId: string;
}
