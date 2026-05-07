export interface DriftThresholds {
  maxMeanScoreDelta: number;
  maxConsistencyPassRateDrop: number;
  maxExplanationUsabilityDrop: number;
}

export interface DriftMetricSnapshot {
  label: string;
  meanScore: number;
  consistencyPassRate: number;
  explanationUsabilityPassRate: number;
}

export interface DriftComparisonResult {
  alert: boolean;
  reasons: string[];
  deltas: {
    meanScoreDelta: number;
    consistencyPassRateDrop: number;
    explanationUsabilityDrop: number;
  };
}

export class DriftMonitor {
  constructor(private readonly thresholds: DriftThresholds) {}

  compare(input: { baseline: DriftMetricSnapshot; candidate: DriftMetricSnapshot }): DriftComparisonResult {
    const deltas = {
      meanScoreDelta: Math.abs(input.candidate.meanScore - input.baseline.meanScore),
      consistencyPassRateDrop: input.baseline.consistencyPassRate - input.candidate.consistencyPassRate,
      explanationUsabilityDrop:
        input.baseline.explanationUsabilityPassRate - input.candidate.explanationUsabilityPassRate
    };
    const reasons: string[] = [];

    if (deltas.meanScoreDelta > this.thresholds.maxMeanScoreDelta) {
      reasons.push("mean_score_delta_exceeded");
    }
    if (deltas.consistencyPassRateDrop > this.thresholds.maxConsistencyPassRateDrop) {
      reasons.push("consistency_pass_rate_drop_exceeded");
    }
    if (deltas.explanationUsabilityDrop > this.thresholds.maxExplanationUsabilityDrop) {
      reasons.push("explanation_usability_drop_exceeded");
    }

    return {
      alert: reasons.length > 0,
      reasons,
      deltas
    };
  }
}
