export interface RoutingRuleEntity {
  id: string;
  tenantId: string;
  name: string;
  priority: number;
  region?: string | null;
  industry?: string | null;
  accountTier?: string | null;
  workloadBucket?: string | null;
  queueName: string;
  ownerId?: string | null;
  isManualOverride: boolean;
  active: boolean;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface RoutingHitEntity {
  id: string;
  tenantId: string;
  routingRuleId: string;
  leadId: string;
  queueName: string;
  ownerId?: string | null;
  reason?: string | null;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
