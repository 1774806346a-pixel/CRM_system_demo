export interface ContactEntity {
  id: string;
  tenantId: string;
  accountId: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  emailDomain?: string | null;
  roleLabel?: string | null;
  jobTitle?: string | null;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
