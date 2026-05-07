import type { Role } from "../iam/iam.types.js";

export interface AuditLogEntity {
  actor: {
    id: string;
    email: string;
    role: Role;
  } | null;
  action: string;
  resource: {
    type: string;
    id: string | null;
  };
  before: unknown;
  after: unknown;
  requestId: string;
  createdAt: string;
}
