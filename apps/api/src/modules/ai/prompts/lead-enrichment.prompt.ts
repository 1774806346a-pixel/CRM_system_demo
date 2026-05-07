export const LEAD_ENRICHMENT_PROMPT_VERSION = "lead-enrichment-v1";

export function buildLeadEnrichmentPrompt(input: {
  companyName: string;
  emailDomain?: string | null;
  sourceChannel?: string | null;
  leadScore?: number;
}) {
  return [
    `Prompt-Version: ${LEAD_ENRICHMENT_PROMPT_VERSION}`,
    `Company: ${input.companyName}`,
    `EmailDomain: ${input.emailDomain ?? "unknown"}`,
    `SourceChannel: ${input.sourceChannel ?? "unknown"}`,
    `LeadScore: ${input.leadScore ?? 0}`,
    "Return compact JSON with enrichment and scoring hints."
  ].join("\n");
}
