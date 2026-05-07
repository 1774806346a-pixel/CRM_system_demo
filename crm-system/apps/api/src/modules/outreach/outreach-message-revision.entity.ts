export interface OutreachMessageRevisionEntity {
  id: string;
  tenantId: string;
  outreachTaskId: string;
  aiSuggestedContent: string;
  finalSentContent: string;
  editedBy: string;
  reviewedBy?: string | null;
  reviewedAt?: Date | null;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
