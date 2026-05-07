import { createHash, randomUUID } from "node:crypto";
import type { LeadEntity } from "../lead.entity.js";
import type { CreateLeadDto } from "../dto/create-lead.dto.js";
import { DEFAULT_TENANT_ID } from "../../tenant/tenant.entity.js";

function normalizeWhitespace(value?: string | null) {
  return value?.trim().replace(/\s+/g, " ") || undefined;
}

function normalizeLowercase(value?: string | null) {
  const normalized = normalizeWhitespace(value);
  return normalized ? normalized.toLowerCase() : undefined;
}

function normalizePhone(value?: string | null) {
  const digits = value?.replace(/\D/g, "") ?? "";
  return digits || undefined;
}

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function normalizeLeadInput(input: CreateLeadDto, tenantId = DEFAULT_TENANT_ID): LeadEntity {
  const companyName = normalizeWhitespace(input.companyName);

  if (!companyName) {
    throw new Error("companyName is required");
  }

  const sourceFingerprint = normalizeLowercase(input.sourceFingerprint);
  if (!sourceFingerprint) {
    throw new Error("sourceFingerprint is required");
  }

  const email = normalizeLowercase(input.email);
  const phone = normalizePhone(input.phone);
  const firstName = normalizeWhitespace(input.firstName);
  const lastName = normalizeWhitespace(input.lastName);
  const explicitFullName = normalizeWhitespace(input.fullName);
  const derivedFullName = [firstName, lastName].filter(Boolean).join(" ");
  const fullName = explicitFullName ?? (derivedFullName.length > 0 ? derivedFullName : undefined);
  const companyNormalizedName = companyName.toLowerCase();

  return {
    id: randomUUID(),
    tenantId,
    firstName,
    lastName,
    fullName,
    email,
    phone,
    emailDomain: email?.split("@")[1],
    companyName,
    companyNormalizedName,
    companyNameHash: hash(companyNormalizedName),
    sourceFingerprint,
    jobTitle: normalizeWhitespace(input.jobTitle),
    sourceChannel: normalizeLowercase(input.sourceChannel),
    sourceCampaign: normalizeLowercase(input.sourceCampaign),
    leadScore: 0,
    leadStatus: "NEW",
    sourceSystem: "lead-api",
    sourceRecordId: sourceFingerprint,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  };
}
