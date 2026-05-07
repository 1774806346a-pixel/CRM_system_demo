import { AUDIT_RESULT_SYMBOL } from "./audit.constants.js";

export interface AuditResultMetadata {
  resourceId?: string | null;
  before?: unknown;
  after?: unknown;
}

type AuditCarrier = Record<string | symbol, unknown>;

export function attachAuditMetadata<T extends object>(value: T, metadata: AuditResultMetadata): T {
  Object.defineProperty(value as AuditCarrier, AUDIT_RESULT_SYMBOL, {
    value: metadata,
    configurable: true
  });

  return value;
}

export function extractAuditMetadata(value: unknown): AuditResultMetadata | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  return ((value as AuditCarrier)[AUDIT_RESULT_SYMBOL] as AuditResultMetadata | undefined) ?? null;
}

export function snapshotAuditValue<T>(value: T): T {
  if (value == null) {
    return value;
  }

  return JSON.parse(JSON.stringify(value)) as T;
}
