import type {
  IntegrationObjectType,
  IntegrationSourceSystem,
  SyncDirection
} from "../field-mapping/field-mapping.entity.js";

export type ConflictStatus = "OPEN" | "RESOLVED";

export interface ConflictQueueRecord {
  id: string;
  objectType: IntegrationObjectType;
  recordId: string;
  fieldName: string;
  sourceSystem: IntegrationSourceSystem;
  direction: SyncDirection;
  reason: string;
  currentValue: unknown;
  incomingValue: unknown;
  detectedAt: string;
  status: ConflictStatus;
  arbiter?: string;
  arbiterAt?: string;
  finalWriteValue?: unknown;
}

export interface QueueConflictInput {
  objectType: IntegrationObjectType;
  recordId: string;
  fieldName: string;
  sourceSystem: IntegrationSourceSystem;
  direction: SyncDirection;
  reason: string;
  currentValue: unknown;
  incomingValue: unknown;
}

export interface ConflictResolutionRecord {
  arbiter: string;
  arbiterAt?: string;
  finalWriteValue: unknown;
}
