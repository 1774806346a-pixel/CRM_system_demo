export interface LlmGenerateRequest {
  prompt: string;
  timeoutMs: number;
  maxRetries: number;
}

export interface LlmGenerateResponse {
  rawContent: string;
  modelVersion: string;
  latencyMs: number;
}

export interface LlmProvider {
  readonly providerName: "openai" | "deepseek";
  generate(request: LlmGenerateRequest): Promise<LlmGenerateResponse>;
}
