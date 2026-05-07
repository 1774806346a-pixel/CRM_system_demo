import { Inject, Injectable, Optional } from "@nestjs/common";
import { createHash } from "node:crypto";
import { loadAppConfig } from "@crm/config";
import type { LlmGenerateResponse, LlmProvider } from "./providers/llm-provider.interface.js";
import { MetricsRegistry, defaultMetricsRegistry } from "../observability/metrics.js";

export interface AiRunResult<T> {
  data: T;
  fallback: boolean;
  provenance: {
    provider: string;
    modelVersion: string;
    promptVersion: string;
    inputSummaryHash: string;
    confidence: number;
    latencyMs: number;
  };
}

@Injectable()
export class AiOrchestratorService {
  private readonly config = loadAppConfig();
  private readonly debugLog: Array<AiRunResult<unknown>> = [];
  private readonly metrics: MetricsRegistry;

  constructor(
    @Inject("LLM_PROVIDER") private readonly llmProvider: LlmProvider,
    @Optional() @Inject(MetricsRegistry) metrics?: MetricsRegistry
  ) {
    this.metrics = metrics ?? defaultMetricsRegistry;
  }

  private normalizeTextInput(value: string) {
    return value.trim().replace(/\s+/g, " ");
  }

  async runStructured<T>(input: {
    promptVersion: string;
    inputSummary: string;
    prompt: string;
    fallbackFactory: () => T;
    validator: (parsed: unknown) => T;
  }): Promise<AiRunResult<T>> {
    const startedAt = Date.now();
    const cleanedInputSummary = this.normalizeTextInput(input.inputSummary);
    const cleanedPrompt = this.normalizeTextInput(input.prompt);
    const inputSummaryHash = createHash("sha256").update(cleanedInputSummary).digest("hex");

    let response: LlmGenerateResponse;
    try {
      let lastError: unknown;

      for (let attempt = 0; attempt <= this.config.ai.maxRetries; attempt += 1) {
        try {
          response = await Promise.race([
            this.llmProvider.generate({
              prompt: cleanedPrompt,
              timeoutMs: this.config.ai.timeoutMs,
              maxRetries: this.config.ai.maxRetries
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error("AI_TIMEOUT")), this.config.ai.timeoutMs)
            )
          ]);
          lastError = null;
          break;
        } catch (error) {
          lastError = error;
        }
      }

      if (!response!) {
        throw lastError ?? new Error("AI_FAILED");
      }
    } catch {
      const fallbackResult: AiRunResult<T> = {
        data: input.fallbackFactory(),
        fallback: true,
        provenance: {
          provider: this.llmProvider.providerName,
          modelVersion: "fallback",
          promptVersion: input.promptVersion,
          inputSummaryHash,
          confidence: 0.2,
          latencyMs: this.config.ai.timeoutMs
        }
      };
      this.debugLog.push(fallbackResult);
      this.metrics.incrementCounter("ai_requests_total", {
        provider: this.llmProvider.providerName,
        modelVersion: "fallback",
        outcome: "fallback"
      });
      this.metrics.observeHistogram("ai_latency_ms", Date.now() - startedAt, {
        provider: this.llmProvider.providerName,
        modelVersion: "fallback",
        outcome: "fallback"
      });
      this.metrics.incrementCounter("ai_fallbacks_total", {
        provider: this.llmProvider.providerName,
        reason: "request_failed"
      });
      return fallbackResult;
    }

    try {
      const parsed = JSON.parse(response.rawContent);
      const validated = input.validator(parsed);
      const confidence =
        typeof parsed === "object" && parsed !== null && typeof (parsed as { confidence?: unknown }).confidence === "number"
          ? ((parsed as { confidence: number }).confidence ?? 0.5)
          : 0.5;

      const result: AiRunResult<T> = {
        data: validated,
        fallback: false,
        provenance: {
          provider: this.llmProvider.providerName,
          modelVersion: response.modelVersion,
          promptVersion: input.promptVersion,
          inputSummaryHash,
          confidence,
          latencyMs: response.latencyMs
        }
      };
      this.debugLog.push(result);
      this.metrics.incrementCounter("ai_requests_total", {
        provider: this.llmProvider.providerName,
        modelVersion: response.modelVersion,
        outcome: "success"
      });
      this.metrics.observeHistogram("ai_latency_ms", response.latencyMs, {
        provider: this.llmProvider.providerName,
        modelVersion: response.modelVersion,
        outcome: "success"
      });
      return result;
    } catch {
      const fallbackResult: AiRunResult<T> = {
        data: input.fallbackFactory(),
        fallback: true,
        provenance: {
          provider: this.llmProvider.providerName,
          modelVersion: response.modelVersion,
          promptVersion: input.promptVersion,
          inputSummaryHash,
          confidence: 0.15,
          latencyMs: response.latencyMs
        }
      };
      this.debugLog.push(fallbackResult);
      this.metrics.incrementCounter("ai_requests_total", {
        provider: this.llmProvider.providerName,
        modelVersion: response.modelVersion,
        outcome: "fallback"
      });
      this.metrics.observeHistogram("ai_latency_ms", response.latencyMs, {
        provider: this.llmProvider.providerName,
        modelVersion: response.modelVersion,
        outcome: "fallback"
      });
      this.metrics.incrementCounter("ai_fallbacks_total", {
        provider: this.llmProvider.providerName,
        reason: "invalid_response"
      });
      return fallbackResult;
    }
  }

  getDebugLog() {
    return this.debugLog;
  }
}
