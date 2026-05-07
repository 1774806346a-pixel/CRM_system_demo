import type { OpportunityStage } from "../shared/funnel-definition.js";

export interface OpportunityEntity {
  id: string;
  tenantId: string;
  accountId: string;
  sqlId: string;
  name: string;
  ownerId: string;
  expectedValue?: number | null;
  expectedCloseDate?: Date | null;
  opportunityStage: OpportunityStage;
  probability: number;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
