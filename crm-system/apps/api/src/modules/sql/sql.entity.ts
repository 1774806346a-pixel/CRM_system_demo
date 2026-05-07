import type { SqlReviewStatus } from "../shared/funnel-definition.js";

export interface SqlEntity {
  id: string;
  tenantId: string;
  leadId: string;
  accountId: string;
  primaryContactId?: string | null;
  sqlReviewStatus: SqlReviewStatus;
  rejectionReason?: string | null;
  needScenario: string;
  keyRoles: string;
  timeWindow: string;
  constraints: string;
  latestInteractionSummary: string;
  submittedBy: string;
  reviewedBy?: string | null;
  reviewedAt?: Date | null;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
