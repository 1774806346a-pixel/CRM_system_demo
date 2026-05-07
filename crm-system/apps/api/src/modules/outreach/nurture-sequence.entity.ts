export interface NurtureSequenceEntity {
  id: string;
  tenantId: string;
  name: string;
  channel: string;
  objective?: string | null;
  stepCount: number;
  active: boolean;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface NurtureEnrollmentEntity {
  id: string;
  tenantId: string;
  nurtureSequenceId: string;
  leadId?: string | null;
  accountId?: string | null;
  status: string;
  currentStep: number;
  enrolledAt: Date;
  completedAt?: Date | null;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
