export const LEAD_SCORE_THRESHOLD_MQL = 60;

export const ICP_FIT_ALLOWED_FOR_MQL = ["A", "B"] as const;
export type IcpFit = (typeof ICP_FIT_ALLOWED_FOR_MQL)[number] | "C" | "D";

export const LEAD_STATUS = [
  "NEW",
  "VALIDATED",
  "MQL",
  "ROUTED",
  "DISCARDED"
] as const;
export type LeadStatus = (typeof LEAD_STATUS)[number];

export const SQL_REVIEW_STATUS = [
  "PENDING_REVIEW",
  "APPROVED",
  "REJECTED"
] as const;
export type SqlReviewStatus = (typeof SQL_REVIEW_STATUS)[number];

export const OPPORTUNITY_STAGE = [
  "QUALIFIED",
  "DISCOVERY",
  "PROPOSAL",
  "NEGOTIATION",
  "WON",
  "LOST"
] as const;
export type OpportunityStage = (typeof OPPORTUNITY_STAGE)[number];

export const SQL_REJECTION_REASON = [
  "INSUFFICIENT_INFORMATION",
  "NOT_ICP",
  "WRONG_TIMING",
  "DUPLICATE_OPPORTUNITY"
] as const;
export type SqlRejectionReason = (typeof SQL_REJECTION_REASON)[number];

export const LEAD_ROUTING_PRIORITY = [
  "REGION",
  "INDUSTRY",
  "ACCOUNT_TIER",
  "WORKLOAD",
  "MANUAL_OVERRIDE"
] as const;

export const SQL_REQUIRED_EVIDENCE_FIELDS = [
  "needScenario",
  "keyRoles",
  "timeWindow",
  "constraints",
  "latestInteractionSummary"
] as const;

export const SQL_REVIEW_SLA_HOURS = 24;

export const FUNNEL_DEFINITION_VERSION = "v1";
export const FUNNEL_DEFINITION_STATUS = "APPROVED_FOR_IMPLEMENTATION";
