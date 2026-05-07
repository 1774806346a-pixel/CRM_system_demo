import { Inject, Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { AiEvidenceStore } from "../ai-evidence.store.js";
import { AiOrchestratorService } from "../ai-orchestrator.service.js";
import { buildLeadEnrichmentPrompt, LEAD_ENRICHMENT_PROMPT_VERSION } from "../prompts/lead-enrichment.prompt.js";
import { type LeadEnrichmentResult, validateEnrichmentPayload } from "../schemas/enrichment.schema.js";

@Injectable()
export class EnrichLeadUseCase {
  private readonly history: Array<{
    companyName: string;
    result: Awaited<ReturnType<AiOrchestratorService["runStructured"]>>;
  }> = [];

  constructor(
    @Inject(AiOrchestratorService) private readonly aiOrchestrator: AiOrchestratorService,
    @Inject(AiEvidenceStore) private readonly aiEvidenceStore: AiEvidenceStore
  ) {}

  async execute(input: {
    companyName: string;
    emailDomain?: string | null;
    sourceChannel?: string | null;
    leadScore?: number;
  }) {
    const result = await this.aiOrchestrator.runStructured<LeadEnrichmentResult>({
      promptVersion: LEAD_ENRICHMENT_PROMPT_VERSION,
      inputSummary: JSON.stringify(input),
      prompt: buildLeadEnrichmentPrompt(input),
      validator: validateEnrichmentPayload,
      fallbackFactory: () => ({
        companySize: "mid",
        industry: "IT Services",
        techSignals: ["unknown-stack"],
        modelVersion: "fallback",
        humanConfirmationStatus: "pending_confirmation"
      })
    });

    this.history.push({
      companyName: input.companyName,
      result
    });

    await this.aiEvidenceStore.write({
      id: randomUUID(),
      sourceFingerprint: input.emailDomain ?? input.companyName.toLowerCase(),
      kind: "enrichment",
      payload: result.data,
      provider: result.provenance.provider,
      modelVersion: result.provenance.modelVersion,
      promptVersion: result.provenance.promptVersion,
      humanConfirmationStatus: result.data.humanConfirmationStatus,
      createdAt: new Date().toISOString()
    });

    return result;
  }

  getHistory() {
    return this.history;
  }
}
