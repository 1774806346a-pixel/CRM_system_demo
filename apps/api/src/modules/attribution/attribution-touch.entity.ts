export interface AttributionTouchEntity {
  id: string;
  tenantId: string;
  leadId?: string | null;
  accountId?: string | null;
  sqlId?: string | null;
  opportunityId?: string | null;
  touchType: string;
  sourceChannel: string;
  sourceCampaign?: string | null;
  contentAsset?: string | null;
  touchAt: Date;
  weight: number;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
