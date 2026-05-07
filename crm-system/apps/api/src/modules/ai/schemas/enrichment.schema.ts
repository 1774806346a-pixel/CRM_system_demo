export interface LeadEnrichmentResult {
  companySize: "small" | "mid" | "enterprise";
  industry: string;
  techSignals: string[];
  modelVersion: string;
  humanConfirmationStatus: "pending_confirmation" | "confirmed" | "overridden";
}

export function validateEnrichmentPayload(payload: unknown): LeadEnrichmentResult {
  if (typeof payload !== "object" || payload === null) {
    throw new Error("Invalid enrichment payload");
  }

  const candidate = payload as Record<string, unknown>;
  if (
    typeof candidate.companySize !== "string" ||
    typeof candidate.industry !== "string" ||
    !Array.isArray(candidate.techSignals)
  ) {
    throw new Error("Missing required enrichment fields");
  }

  return {
    companySize: candidate.companySize as LeadEnrichmentResult["companySize"],
    industry: candidate.industry,
    techSignals: candidate.techSignals.map((value) => String(value)),
    modelVersion: typeof candidate.modelVersion === "string" ? candidate.modelVersion : "simulated-v1",
    humanConfirmationStatus: normalizeHumanConfirmationStatus(candidate.humanConfirmationStatus)
  };
}

function normalizeHumanConfirmationStatus(value: unknown): LeadEnrichmentResult["humanConfirmationStatus"] {
  if (value === "confirmed" || value === "overridden" || value === "pending_confirmation") {
    return value;
  }

  if (value === "pending_review") {
    return "pending_confirmation";
  }

  return "pending_confirmation";
}
