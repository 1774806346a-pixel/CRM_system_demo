export interface OutreachTaskEntity {
  id: string;
  tenantId: string;
  leadId?: string | null;
  accountId?: string | null;
  sqlId?: string | null;
  opportunityId?: string | null;
  nurtureSequenceId?: string | null;
  enrollmentId?: string | null;
  channel: string;
  subject?: string | null;
  recommendedContent?: string | null;
  finalContent?: string | null;
  assignedTo: string;
  dueAt?: Date | null;
  completedAt?: Date | null;
  status: string;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
