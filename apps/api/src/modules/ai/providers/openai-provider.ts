import { Injectable } from "@nestjs/common";
import { createHash } from "node:crypto";
import { loadAppConfig } from "@crm/config";
import type { LlmGenerateRequest, LlmGenerateResponse, LlmProvider } from "./llm-provider.interface.js";

@Injectable()
export class OpenAIProvider implements LlmProvider {
  private readonly config = loadAppConfig();
  readonly providerName: "openai" | "deepseek" = this.config.ai.provider === "deepseek" ? "deepseek" : "openai";

  async generate(request: LlmGenerateRequest): Promise<LlmGenerateResponse> {
    const startedAt = Date.now();
    const promptHash = createHash("sha1").update(request.prompt).digest("hex").slice(0, 8);

    return {
      rawContent: JSON.stringify({
        summary: `simulated-openai-${promptHash}`,
        confidence: 0.81
      }),
      modelVersion: this.providerName === "deepseek" ? "deepseek-simulated-v1" : "openai-simulated-v1",
      latencyMs: Date.now() - startedAt
    };
  }
}
