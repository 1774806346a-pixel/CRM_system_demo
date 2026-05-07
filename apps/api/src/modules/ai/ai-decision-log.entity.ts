export interface AiDecisionLogEntity {
  id: string;
  tenantId: string;
  leadId?: string | null;
  accountId?: string | null;
  sqlId?: string | null;
  opportunityId?: string | null;
  decisionType: string;
  modelVersion: string;
  promptVersion: string;
  inputSummaryHash: string;
  confidence: number;
  humanConfirmed: boolean;
  humanConfirmedBy?: string | null;
  humanConfirmedAt?: Date | null;
  outputSummary?: string | null;
  latencyMs?: number | null;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
