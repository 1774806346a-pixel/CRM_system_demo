import type { CreateLeadDto } from "../../lead/dto/create-lead.dto.js";
import type { LeadCreateResult } from "../../lead/lead.entity.js";

export type ConnectorType = "hubspot" | "salesforce" | "email" | "webhook";

export interface ConnectorAuthConfig {
  scheme: string;
  tokenEnvVar: string;
  secretEnvVar: string;
  headerName: string;
}

export interface ConnectorCapabilities {
  inboundLeadWebhook: boolean;
  outboundSqlStatusSync: boolean;
}

export interface ConnectorDefinition {
  connectorType: ConnectorType;
  displayName: string;
  capabilities: ConnectorCapabilities;
  auth: ConnectorAuthConfig;
}

export interface NormalizedSqlStatus {
  sqlReviewStatus: "PENDING_REVIEW" | "APPROVED" | "REJECTED";
  opportunityCreationAllowed: boolean;
  reason: "SQL_APPROVED" | "SQL_NOT_APPROVED";
}

export interface InboundLeadMapping {
  externalRecordId: string;
  mappedLead: CreateLeadDto;
}

export interface InboundLeadWebhookResult {
  connectorType: ConnectorType;
  direction: "inbound";
  objectType: "lead";
  externalRecordId: string;
  mappedLead: CreateLeadDto;
  leadResult: LeadCreateResult;
}

export interface OutboundSqlSyncResult<TPayload = unknown> {
  connectorType: ConnectorType;
  direction: "outbound";
  objectType: "sql-status";
  status: "accepted";
  externalRecordId: string;
  auth: ConnectorAuthConfig;
  sqlId: string;
  normalizedStatus: NormalizedSqlStatus;
  payload: TPayload;
}

export interface ConnectorHeaders {
  [key: string]: string | string[] | undefined;
}

export interface MarketingSalesConnector {
  readonly definition: ConnectorDefinition;
  assertWebhookAuth?(headers: ConnectorHeaders): void;
  mapInboundLead?(payload: unknown): InboundLeadMapping;
  syncSqlStatus(externalRecordId: string, sqlId: string, status: NormalizedSqlStatus): OutboundSqlSyncResult;
}

export function readHeader(headers: ConnectorHeaders, headerName: string) {
  const directMatch = headers[headerName];
  if (typeof directMatch === "string" && directMatch.trim().length > 0) {
    return directMatch.trim();
  }

  const lowerCaseMatch = headers[headerName.toLowerCase()];
  if (typeof lowerCaseMatch === "string" && lowerCaseMatch.trim().length > 0) {
    return lowerCaseMatch.trim();
  }

  return undefined;
}

export function normalizeWhitespace(value: unknown) {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim().replace(/\s+/g, " ");
  return normalized.length > 0 ? normalized : undefined;
}

export function normalizeLowercase(value: unknown) {
  const normalized = normalizeWhitespace(value);
  return normalized ? normalized.toLowerCase() : undefined;
}

export function normalizePhone(value: unknown) {
  if (typeof value !== "string") {
    return undefined;
  }

  const digits = value.replace(/\D/g, "");
  return digits.length > 0 ? digits : undefined;
}

export function ensureObject(value: unknown, label: string) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }

  return value as Record<string, unknown>;
}
