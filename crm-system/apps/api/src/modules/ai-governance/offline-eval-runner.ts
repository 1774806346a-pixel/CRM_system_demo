export interface LeadQualityEvalInput {
  industry: string;
  companySize: "small" | "mid" | "enterprise";
  techSignals: string[];
}

export interface LeadQualityEvalCase {
  id: string;
  input: LeadQualityEvalInput;
  expectedScore: {
    min: number;
    max: number;
  };
  requiredExplanationFactors: string[];
}

export interface LeadQualityEvalOutput {
  score: number;
  explanationFactors: string[];
}

export interface LeadQualityCaseResult {
  id: string;
  score: number;
  consistencyPassed: boolean;
  explanationUsabilityPassed: boolean;
  passed: boolean;
  missingExplanationFactors: string[];
}

export interface OfflineEvalReport {
  totalCases: number;
  consistencyPassRate: number;
  explanationUsabilityPassRate: number;
  meanScore: number;
  caseResults: LeadQualityCaseResult[];
}

export class OfflineEvalRunner {
  run(input: {
    dataset: LeadQualityEvalCase[];
    scorer: (input: LeadQualityEvalInput) => LeadQualityEvalOutput;
  }): OfflineEvalReport {
    if (input.dataset.length === 0) {
      return {
        totalCases: 0,
        consistencyPassRate: 0,
        explanationUsabilityPassRate: 0,
        meanScore: 0,
        caseResults: []
      };
    }

    const caseResults = input.dataset.map((testCase) => {
      const output = input.scorer(testCase.input);
      const consistencyPassed = output.score >= testCase.expectedScore.min && output.score <= testCase.expectedScore.max;
      const factors = new Set(output.explanationFactors.map((factor) => factor.trim()).filter(Boolean));
      const missingExplanationFactors = testCase.requiredExplanationFactors.filter((factor) => !factors.has(factor));
      const explanationUsabilityPassed =
        missingExplanationFactors.length === 0 && output.explanationFactors.every((factor) => this.isUsableFactor(factor));

      return {
        id: testCase.id,
        score: output.score,
        consistencyPassed,
        explanationUsabilityPassed,
        passed: consistencyPassed && explanationUsabilityPassed,
        missingExplanationFactors
      };
    });

    return {
      totalCases: caseResults.length,
      consistencyPassRate: this.passRate(caseResults, "consistencyPassed"),
      explanationUsabilityPassRate: this.passRate(caseResults, "explanationUsabilityPassed"),
      meanScore: caseResults.reduce((sum, result) => sum + result.score, 0) / caseResults.length,
      caseResults
    };
  }

  private passRate(results: LeadQualityCaseResult[], key: "consistencyPassed" | "explanationUsabilityPassed") {
    return results.filter((result) => result[key]).length / results.length;
  }

  private isUsableFactor(factor: string) {
    const normalized = factor.trim().toLowerCase();
    return normalized.length >= 4 && normalized !== "good" && normalized !== "bad" && normalized !== "unknown";
  }
}
