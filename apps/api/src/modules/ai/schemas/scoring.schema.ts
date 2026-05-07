export interface LeadScoringResult {
  score: number;
  explanationFactors: string[];
  routeCandidate: string;
  modelVersion: string;
  humanConfirmationStatus: "pending_confirmation" | "confirmed" | "overridden";
  requiresManualReview: boolean;
}

export function validateScoringPayload(payload: unknown): LeadScoringResult {
  if (typeof payload !== "object" || payload === null) {
    throw new Error("Invalid scoring payload");
  }

  const candidate = payload as Record<string, unknown>;
  if (typeof candidate.score !== "number" || !Array.isArray(candidate.explanationFactors)) {
    throw new Error("Missing scoring fields");
  }

  return {
    score: candidate.score,
    explanationFactors: candidate.explanationFactors.map((value) => String(value)),
    routeCandidate: typeof candidate.routeCandidate === "string" ? candidate.routeCandidate : "nurture-pool",
    modelVersion: typeof candidate.modelVersion === "string" ? candidate.modelVersion : "simulated-v1",
    humanConfirmationStatus: normalizeHumanConfirmationStatus(candidate.humanConfirmationStatus),
    requiresManualReview: Boolean(candidate.requiresManualReview)
  };
}

function normalizeHumanConfirmationStatus(value: unknown): LeadScoringResult["humanConfirmationStatus"] {
  if (value === "confirmed" || value === "overridden" || value === "pending_confirmation") {
    return value;
  }

  if (value === "pending_review") {
    return "pending_confirmation";
  }

  return "pending_confirmation";
}
