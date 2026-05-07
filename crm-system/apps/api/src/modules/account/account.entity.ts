export interface AccountEntity {
  id: string;
  tenantId: string;
  name: string;
  normalizedName: string;
  normalizedNameHash: string;
  website?: string | null;
  domain?: string | null;
  industry?: string | null;
  region?: string | null;
  accountTier?: string | null;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
