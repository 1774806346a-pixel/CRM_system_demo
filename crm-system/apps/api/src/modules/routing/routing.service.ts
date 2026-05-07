import { Inject, Injectable } from "@nestjs/common";
import { RuleEvaluator, type RoutingEvaluationInput, type RoutingRuleInput } from "./rule-evaluator.js";

@Injectable()
export class RoutingService {
  private readonly rules: RoutingRuleInput[] = [
    {
      id: "rule-region-industry-tier",
      priority: 1,
      region: "CN-East",
      industry: "IT Services",
      accountTier: "A",
      minLeadScore: 70,
      queueName: "ae-east-enterprise",
      ownerId: "ae_east_001",
      reason: "region-industry-tier"
    },
    {
      id: "rule-industry-score",
      priority: 2,
      industry: "IT Services",
      minLeadScore: 60,
      queueName: "sdr-it-services",
      ownerId: "sdr_001",
      reason: "industry-score"
    },
    {
      id: "rule-same-priority-more-specific",
      priority: 2,
      region: "CN-East",
      industry: "IT Services",
      minLeadScore: 60,
      queueName: "sdr-east-it-services",
      ownerId: "sdr_002",
      reason: "same-priority-more-specific"
    }
  ];

  private readonly evaluations = new Map<string, ReturnType<RuleEvaluator["evaluate"]> & { idempotencyKey: string }>();

  constructor(@Inject(RuleEvaluator) private readonly ruleEvaluator: RuleEvaluator) {}

  evaluate(input: RoutingEvaluationInput & { idempotencyKey?: string }) {
    const idempotencyKey =
      input.idempotencyKey ??
      [input.region, input.industry, input.accountTier, input.leadScore, input.manualOverrideOwnerId, input.manualOverrideQueueName]
        .filter(Boolean)
        .join(":");

    const existing = this.evaluations.get(idempotencyKey);
    if (existing) {
      return existing;
    }

    const decision = this.ruleEvaluator.evaluate(this.rules, input);
    const result = {
      ...decision,
      idempotencyKey
    };

    this.evaluations.set(idempotencyKey, result);
    return result;
  }
}
