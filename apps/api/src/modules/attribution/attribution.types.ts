import type { AttributionTouchEntity } from "./attribution-touch.entity.js";

export const ATTRIBUTION_MODE = ["FIRST_TOUCH", "LINEAR_MULTI_TOUCH"] as const;
export type AttributionModel = (typeof ATTRIBUTION_MODE)[number];

export const FUNNEL_STAGE = ["LEAD", "MQL", "SQL", "OPPORTUNITY", "WIN"] as const;
export type FunnelStage = (typeof FUNNEL_STAGE)[number];

export interface LeadJourneyRecord {
  leadId: string;
  tenantId: string;
  accountId?: string | null;
  leadAt: Date;
  mqlAt?: Date | null;
  sqlAt?: Date | null;
  opportunityAt?: Date | null;
  winAt?: Date | null;
}

export interface LeadAttributionResult {
  tenantId: string;
  leadId: string;
  model: AttributionModel;
  attributionWindowDays: number;
  dedupWindowHours: number;
  highestAchievedStage: FunnelStage;
  touch: AttributionTouchEntity;
  touches?: Array<AttributionTouchEntity & { attributionCredit: number }>;
  totalAttributionCredit?: number;
  consideredTouchIds: string[];
  journey: LeadJourneyRecord;
}
