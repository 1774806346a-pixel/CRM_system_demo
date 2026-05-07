import type { ConflictQueueRecord } from "../conflicts/conflict-queue.entity.js";

export const INTEGRATION_OBJECT_TYPES = [
  "Lead",
  "Account",
  "Contact",
  "SQL",
  "Opportunity"
] as const;
export type IntegrationObjectType = (typeof INTEGRATION_OBJECT_TYPES)[number];

export const INTEGRATION_SOURCE_SYSTEMS = [
  "internal",
  "hubspot",
  "salesforce",
  "email",
  "webhook"
] as const;
export type IntegrationSourceSystem = (typeof INTEGRATION_SOURCE_SYSTEMS)[number];

export type SyncDirection = "INBOUND" | "OUTBOUND";

export interface SourceOfTruthConfig {
  objectType: IntegrationObjectType;
  primarySourceSystem: IntegrationSourceSystem;
  priorityOrder: readonly IntegrationSourceSystem[];
}

export interface FieldMappingRule {
  internalField: string;
  externalField: string;
  aliases?: readonly string[];
  priorityOrder: readonly IntegrationSourceSystem[];
  highRisk?: boolean;
}

export interface FieldMappingConfig {
  objectType: IntegrationObjectType;
  sourceOfTruth: SourceOfTruthConfig;
  fields: readonly FieldMappingRule[];
}

export interface IntegrationRecordState {
  objectType: IntegrationObjectType;
  recordId: string;
  values: Record<string, unknown>;
  fieldSources: Record<string, IntegrationSourceSystem>;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterRecordInput {
  objectType: IntegrationObjectType;
  recordId: string;
  sourceSystem: IntegrationSourceSystem;
  values: Record<string, unknown>;
}

export interface SyncRecordInput {
  objectType: IntegrationObjectType;
  recordId: string;
  sourceSystem: IntegrationSourceSystem;
  direction: SyncDirection;
  changes: Record<string, unknown>;
}

export interface SyncRecordResult {
  record: IntegrationRecordState;
  appliedFields: string[];
  skippedFields: string[];
  conflictsQueued: ConflictQueueRecord[];
}

export interface ResolveConflictInput {
  resolvedBy: string;
  finalWriteValue: unknown;
}

export interface ResolveConflictResult {
  record: IntegrationRecordState;
  conflict: ConflictQueueRecord;
}
