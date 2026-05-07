import type { RunMigrationDto } from "./dto/run-migration.dto.js";

export type EntityKey = "accounts" | "contacts" | "leads" | "opportunities";
export type ImportStatus = "READY" | "BLOCKED" | "COMMITTED" | "ROLLED_BACK";
export type IssueSeverity = "blocking" | "warning";

export interface SummaryBucket {
  received: number;
  eligible: number;
  created: number;
  skipped: number;
  duplicates: number;
  manualReview: number;
}

export interface OverallSummary {
  blockingIssues: number;
  warnings: number;
  createdRecords: number;
  rolledBackRecords: number;
}

export interface MigrationIssue {
  code: string;
  entityType: "account" | "contact" | "lead" | "opportunity" | "rollback" | "file";
  severity: IssueSeverity;
  manualReview: boolean;
  rowNumber?: number;
  message: string;
  suggestedAction: string;
  sourceValue?: string;
}

export interface MigrationReport {
  runId: string;
  mode: RunMigrationDto["mode"];
  status: ImportStatus;
  applied: boolean;
  targetRunId?: string;
  mappings: Record<EntityKey, Record<string, string>>;
  summary: Record<EntityKey, SummaryBucket> & { overall: OverallSummary };
  manualReview: MigrationIssue[];
}

export interface ParsedCsv {
  headers: string[];
  rows: string[][];
}

export interface ImportedAccount {
  id: string;
  importRunId: string;
  legacyId?: string;
  accountName: string;
  normalizedName: string;
  domain?: string;
  ownerId: string;
  status: string;
  tier?: string;
  industry?: string;
  region?: string;
}

export interface ImportedContact {
  id: string;
  importRunId: string;
  accountKey: string;
  fullName?: string;
  email?: string;
  status: string;
  role?: string;
}

export interface ImportedLead {
  id: string;
  importRunId: string;
  accountKey: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  ownerId: string;
  leadStatus: string;
  leadScore: number;
  sourceFingerprint: string;
  legacyId?: string;
  createdDate?: string;
}

export interface ImportedOpportunitySummary {
  id: string;
  importRunId: string;
  accountKey: string;
  name: string;
  ownerId: string;
  stage: string;
  amount?: number;
  closeDate?: string;
  keySummary?: string;
  legacyId?: string;
}

export interface CommittedRunRecord {
  runId: string;
  committedAt: string;
  rolledBackAt?: string;
  createdIds: Record<EntityKey, string[]>;
}

export interface MigrationEvaluation {
  mappings: Record<EntityKey, Record<string, string>>;
  summary: Record<EntityKey, SummaryBucket> & { overall: OverallSummary };
  manualReview: MigrationIssue[];
  staged: {
    accounts: ImportedAccount[];
    contacts: ImportedContact[];
    leads: ImportedLead[];
    opportunities: ImportedOpportunitySummary[];
  };
}

export const ACCOUNT_FIELD_ALIASES = {
  accountName: ["account name", "name", "company", "company name"],
  domain: ["domain", "website domain", "web domain"],
  ownerId: ["owner", "owner id", "account owner"],
  status: ["status", "account status", "is active"],
  tier: ["tier", "account tier"],
  industry: ["industry"],
  region: ["region"],
  legacyId: ["legacy id", "source record id", "external id"]
} as const;

export const CONTACT_FIELD_ALIASES = {
  fullName: ["full name", "contact name", "name"],
  email: ["email", "email address"],
  accountName: ["account name", "company", "company name"],
  status: ["status", "contact status", "is active"],
  role: ["role", "role label", "persona"],
  legacyId: ["legacy id", "source record id", "external id"]
} as const;

export const LEAD_FIELD_ALIASES = {
  firstName: ["first name", "firstname"],
  lastName: ["last name", "lastname"],
  email: ["email", "email address"],
  companyName: ["company", "company name", "account name"],
  ownerId: ["owner", "owner id", "lead owner"],
  leadStatus: ["lead status", "status"],
  leadScore: ["lead score", "score"],
  sourceFingerprint: ["source fingerprint", "fingerprint", "source key"],
  isValid: ["valid", "is valid", "is_valid"],
  legacyId: ["legacy id", "source record id", "external id"],
  createdDate: ["created date", "created at", "created", "imported at", "lead created date"]
} as const;

export const OPPORTUNITY_FIELD_ALIASES = {
  name: ["opportunity name", "name"],
  accountName: ["account name", "company", "company name"],
  ownerId: ["owner", "owner id", "opportunity owner"],
  stage: ["stage", "opportunity stage"],
  amount: ["amount", "expected value", "value"],
  closeDate: ["close date", "expected close date"],
  keySummary: ["key summary", "summary", "notes"],
  legacyId: ["legacy id", "source record id", "external id"]
} as const;
