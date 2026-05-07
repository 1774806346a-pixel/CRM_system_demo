import "reflect-metadata";
import { describe, expect, it } from "vitest";
import { AiOrchestratorService } from "../src/modules/ai/ai-orchestrator.service.js";
import type { LlmProvider } from "../src/modules/ai/providers/llm-provider.interface.js";

describe("AiOrchestratorService", () => {
  it("returns structured data on success", async () => {
    const provider: LlmProvider = {
      providerName: "openai",
      async generate() {
        return {
          rawContent: JSON.stringify({ score: 77, confidence: 0.9 }),
          modelVersion: "provider-v1",
          latencyMs: 10
        };
      }
    };

    const service = new AiOrchestratorService(provider);
    const result = await service.runStructured({
      promptVersion: "test-v1",
      inputSummary: "demo",
      prompt: "demo prompt",
      fallbackFactory: () => ({ score: 0 }),
      validator: (parsed) => parsed as { score: number }
    });

    expect(result.fallback).toBe(false);
    expect(result.data.score).toBe(77);
    expect(result.provenance.modelVersion).toBe("provider-v1");
  });

  it("falls back on timeout", async () => {
    const originalTimeout = process.env.AI_TIMEOUT_MS;
    process.env.AI_TIMEOUT_MS = "1";
    try {
      const provider: LlmProvider = {
        providerName: "openai",
        async generate() {
          await new Promise((resolve) => setTimeout(resolve, 20));
          return {
            rawContent: JSON.stringify({ score: 77 }),
            modelVersion: "provider-v1",
            latencyMs: 20
          };
        }
      };

      const service = new AiOrchestratorService(provider);
      const result = await service.runStructured({
        promptVersion: "test-v1",
        inputSummary: "demo",
        prompt: "demo prompt",
        fallbackFactory: () => ({ score: 12 }),
        validator: (parsed) => parsed as { score: number }
      });

      expect(result.fallback).toBe(true);
      expect(result.data.score).toBe(12);
    } finally {
      if (originalTimeout == null) {
        delete process.env.AI_TIMEOUT_MS;
      } else {
        process.env.AI_TIMEOUT_MS = originalTimeout;
      }
    }
  });

  it("retries once before succeeding", async () => {
    let attempts = 0;
    const provider: LlmProvider = {
      providerName: "openai",
      async generate() {
        attempts += 1;
        if (attempts === 1) {
          throw new Error("temporary-provider-error");
        }

        return {
          rawContent: JSON.stringify({ score: 88, confidence: 0.92 }),
          modelVersion: "provider-v1",
          latencyMs: 10
        };
      }
    };

    const service = new AiOrchestratorService(provider);
    const result = await service.runStructured({
      promptVersion: "test-v1",
      inputSummary: "demo",
      prompt: "demo prompt",
      fallbackFactory: () => ({ score: 0 }),
      validator: (parsed) => parsed as { score: number }
    });

    expect(result.fallback).toBe(false);
    expect(result.data.score).toBe(88);
    expect(attempts).toBe(2);
  });

  it("falls back on invalid json", async () => {
    const provider: LlmProvider = {
      providerName: "openai",
      async generate() {
        return {
          rawContent: "not-json",
          modelVersion: "provider-v1",
          latencyMs: 5
        };
      }
    };

    const service = new AiOrchestratorService(provider);
    const result = await service.runStructured({
      promptVersion: "test-v1",
      inputSummary: "demo",
      prompt: "demo prompt",
      fallbackFactory: () => ({ score: 5 }),
      validator: (parsed) => parsed as { score: number }
    });

    expect(result.fallback).toBe(true);
    expect(result.data.score).toBe(5);
  });

  it("cleans prompt and input summary before running the provider", async () => {
    let observedPrompt = "";
    let observedSummaryHash = "";
    const provider: LlmProvider = {
      providerName: "openai",
      async generate(input) {
        observedPrompt = input.prompt;
        return {
          rawContent: JSON.stringify({ score: 91, confidence: 0.8 }),
          modelVersion: "provider-v1",
          latencyMs: 8
        };
      }
    };

    const service = new AiOrchestratorService(provider);
    const result = await service.runStructured({
      promptVersion: "test-v1",
      inputSummary: "   demo summary   ",
      prompt: "   demo prompt   ",
      fallbackFactory: () => ({ score: 0 }),
      validator: (parsed) => parsed as { score: number }
    });

    observedSummaryHash = result.provenance.inputSummaryHash;

    expect(observedPrompt).toBe("demo prompt");
    expect(observedSummaryHash).toBeTruthy();
    expect(result.fallback).toBe(false);
  });
});
