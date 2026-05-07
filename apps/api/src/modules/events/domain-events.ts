import { randomUUID } from "node:crypto";

export const DOMAIN_EVENT_SCHEMA_VERSION = 1 as const;

export type DomainEventName =
  | "LeadCaptured"
  | "LeadMatched"
  | "LeadScored"
  | "Routed"
  | "SQLConverted";

export interface LeadCapturedPayload {
  leadId: string;
  tenantId: string;
  sourceFingerprint: string;
  companyName: string;
  emailDomain?: string | null;
  sourceChannel?: string | null;
  sourceCampaign?: string | null;
  createdAt: string;
}

export interface LeadMatchedPayload {
  leadId: string;
  sourceFingerprint: string;
  matched: boolean;
  accountId?: string | null;
  confidence: number;
  reason: string;
  candidateCount: number;
}

export interface LeadScoredPayload {
  leadId: string;
  sourceFingerprint: string;
  score: number;
  explanationFactors: string[];
  routeCandidate: string;
  requiresManualReview: boolean;
  modelVersion: string;
  humanConfirmationStatus: "pending_confirmation" | "confirmed" | "overridden";
  industry: string;
  companySize: "small" | "mid" | "enterprise";
  techSignals: string[];
  matchedAccountId?: string | null;
}

export interface RoutedPayload {
  leadId: string;
  sourceFingerprint: string;
  leadScore: number;
  ruleId: string;
  ownerId?: string | null;
  queueName: string;
  reason: string;
  matchedAccountId?: string | null;
}

export interface SQLConvertedPayload {
  sqlId: string;
  sourceLeadId?: string | null;
  sourceFingerprint?: string | null;
  approvalStatus: "APPROVED";
  timeWindow: string;
  reviewedAt: string;
}

export interface DomainEventPayloadMap {
  LeadCaptured: LeadCapturedPayload;
  LeadMatched: LeadMatchedPayload;
  LeadScored: LeadScoredPayload;
  Routed: RoutedPayload;
  SQLConverted: SQLConvertedPayload;
}

export interface DomainEventEnvelope<TName extends DomainEventName = DomainEventName> {
  id: string;
  name: TName;
  schemaVersion: typeof DOMAIN_EVENT_SCHEMA_VERSION;
  occurredAt: string;
  idempotencyKey: string;
  retryCount: number;
  payload: DomainEventPayloadMap[TName];
  correlationId?: string;
  causationId?: string;
}

interface DomainEventDefinition<TName extends DomainEventName> {
  schemaVersion: typeof DOMAIN_EVENT_SCHEMA_VERSION;
  validatePayload: (payload: DomainEventPayloadMap[TName]) => void;
  buildIdempotencyKey: (payload: DomainEventPayloadMap[TName]) => string;
}

function assertString(value: unknown, fieldName: string) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${fieldName} must be a non-empty string`);
  }
}

function assertOptionalString(value: unknown, fieldName: string) {
  if (value == null) {
    return;
  }

  if (typeof value !== "string") {
    throw new Error(`${fieldName} must be a string when provided`);
  }
}

function assertNumber(value: unknown, fieldName: string) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    throw new Error(`${fieldName} must be a valid number`);
  }
}

function assertBoolean(value: unknown, fieldName: string) {
  if (typeof value !== "boolean") {
    throw new Error(`${fieldName} must be a boolean`);
  }
}

function assertStringArray(value: unknown, fieldName: string) {
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new Error(`${fieldName} must be a string array`);
  }
}

export const domainEventDefinitions: {
  [TName in DomainEventName]: DomainEventDefinition<TName>;
} = {
  LeadCaptured: {
    schemaVersion: DOMAIN_EVENT_SCHEMA_VERSION,
    validatePayload(payload) {
      assertString(payload.leadId, "LeadCaptured.leadId");
      assertString(payload.tenantId, "LeadCaptured.tenantId");
      assertString(payload.sourceFingerprint, "LeadCaptured.sourceFingerprint");
      assertString(payload.companyName, "LeadCaptured.companyName");
      assertOptionalString(payload.emailDomain, "LeadCaptured.emailDomain");
      assertOptionalString(payload.sourceChannel, "LeadCaptured.sourceChannel");
      assertOptionalString(payload.sourceCampaign, "LeadCaptured.sourceCampaign");
      assertString(payload.createdAt, "LeadCaptured.createdAt");
    },
    buildIdempotencyKey(payload) {
      return `lead:${payload.leadId}:captured:v1`;
    }
  },
  LeadMatched: {
    schemaVersion: DOMAIN_EVENT_SCHEMA_VERSION,
    validatePayload(payload) {
      assertString(payload.leadId, "LeadMatched.leadId");
      assertString(payload.sourceFingerprint, "LeadMatched.sourceFingerprint");
      assertBoolean(payload.matched, "LeadMatched.matched");
      assertOptionalString(payload.accountId, "LeadMatched.accountId");
      assertNumber(payload.confidence, "LeadMatched.confidence");
      assertString(payload.reason, "LeadMatched.reason");
      assertNumber(payload.candidateCount, "LeadMatched.candidateCount");
    },
    buildIdempotencyKey(payload) {
      return `lead:${payload.leadId}:matched:v1`;
    }
  },
  LeadScored: {
    schemaVersion: DOMAIN_EVENT_SCHEMA_VERSION,
    validatePayload(payload) {
      assertString(payload.leadId, "LeadScored.leadId");
      assertString(payload.sourceFingerprint, "LeadScored.sourceFingerprint");
      assertNumber(payload.score, "LeadScored.score");
      assertStringArray(payload.explanationFactors, "LeadScored.explanationFactors");
      assertString(payload.routeCandidate, "LeadScored.routeCandidate");
      assertBoolean(payload.requiresManualReview, "LeadScored.requiresManualReview");
      assertString(payload.modelVersion, "LeadScored.modelVersion");
      assertString(payload.humanConfirmationStatus, "LeadScored.humanConfirmationStatus");
      assertString(payload.industry, "LeadScored.industry");
      assertString(payload.companySize, "LeadScored.companySize");
      assertStringArray(payload.techSignals, "LeadScored.techSignals");
      assertOptionalString(payload.matchedAccountId, "LeadScored.matchedAccountId");
    },
    buildIdempotencyKey(payload) {
      return `lead:${payload.leadId}:scored:v1`;
    }
  },
  Routed: {
    schemaVersion: DOMAIN_EVENT_SCHEMA_VERSION,
    validatePayload(payload) {
      assertString(payload.leadId, "Routed.leadId");
      assertString(payload.sourceFingerprint, "Routed.sourceFingerprint");
      assertNumber(payload.leadScore, "Routed.leadScore");
      assertString(payload.ruleId, "Routed.ruleId");
      assertOptionalString(payload.ownerId, "Routed.ownerId");
      assertString(payload.queueName, "Routed.queueName");
      assertString(payload.reason, "Routed.reason");
      assertOptionalString(payload.matchedAccountId, "Routed.matchedAccountId");
    },
    buildIdempotencyKey(payload) {
      return `lead:${payload.leadId}:routed:v1`;
    }
  },
  SQLConverted: {
    schemaVersion: DOMAIN_EVENT_SCHEMA_VERSION,
    validatePayload(payload) {
      assertString(payload.sqlId, "SQLConverted.sqlId");
      assertOptionalString(payload.sourceLeadId, "SQLConverted.sourceLeadId");
      assertOptionalString(payload.sourceFingerprint, "SQLConverted.sourceFingerprint");
      assertString(payload.approvalStatus, "SQLConverted.approvalStatus");
      assertString(payload.timeWindow, "SQLConverted.timeWindow");
      assertString(payload.reviewedAt, "SQLConverted.reviewedAt");
    },
    buildIdempotencyKey(payload) {
      return `sql:${payload.sqlId}:converted:v1`;
    }
  }
};

export function createDomainEvent<TName extends DomainEventName>(
  name: TName,
  payload: DomainEventPayloadMap[TName],
  options?: {
    occurredAt?: string;
    correlationId?: string;
    causationId?: string;
    retryCount?: number;
  }
): DomainEventEnvelope<TName> {
  const definition = domainEventDefinitions[name];
  definition.validatePayload(payload);

  return {
    id: randomUUID(),
    name,
    schemaVersion: definition.schemaVersion,
    occurredAt: options?.occurredAt ?? new Date().toISOString(),
    idempotencyKey: definition.buildIdempotencyKey(payload),
    retryCount: options?.retryCount ?? 0,
    payload,
    correlationId: options?.correlationId,
    causationId: options?.causationId
  };
}
