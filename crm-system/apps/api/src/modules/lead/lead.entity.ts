import type { IcpFit, LeadStatus } from "../shared/funnel-definition.js";

export interface LeadEntity {
  id: string;
  tenantId: string;
  ownerId?: string | null;
  ownerTeamId?: string | null;
  accountId?: string | null;
  contactId?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  email?: string | null;
  phone?: string | null;
  emailDomain?: string | null;
  companyName: string;
  companyNormalizedName: string;
  companyNameHash: string;
  sourceFingerprint: string;
  jobTitle?: string | null;
  sourceChannel?: string | null;
  sourceCampaign?: string | null;
  leadScore: number;
  icpFit?: IcpFit | null;
  leadStatus: LeadStatus;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface LeadIntakeEvent {
  type: "LeadCaptured";
  leadId: string;
  at: string;
  sourceFingerprint: string;
}

export interface LeadCreateResult {
  duplicate: boolean;
  lead: LeadEntity;
  intakeEvent: LeadIntakeEvent;
  asyncEnrichmentQueued: boolean;
}
