import { Injectable } from "@nestjs/common";

export interface RoutingRuleInput {
  id: string;
  priority: number;
  region?: string;
  industry?: string;
  accountTier?: string;
  minLeadScore?: number;
  queueName: string;
  ownerId?: string;
  reason: string;
}

export interface RoutingEvaluationInput {
  region?: string;
  industry?: string;
  accountTier?: string;
  leadScore: number;
  manualOverrideOwnerId?: string;
  manualOverrideQueueName?: string;
}

@Injectable()
export class RuleEvaluator {
  evaluate(rules: RoutingRuleInput[], input: RoutingEvaluationInput) {
    if (input.manualOverrideOwnerId || input.manualOverrideQueueName) {
      return {
        ruleId: "manual-override",
        ownerId: input.manualOverrideOwnerId ?? null,
        queueName: input.manualOverrideQueueName ?? "manual-queue",
        reason: "manual-override"
      };
    }

    const sortedRules = [...rules].sort((a, b) => {
      const priorityDelta = a.priority - b.priority;
      if (priorityDelta !== 0) {
        return priorityDelta;
      }

      const specificity = (rule: RoutingRuleInput) =>
        [rule.region, rule.industry, rule.accountTier, rule.minLeadScore].filter(Boolean).length;
      return specificity(b) - specificity(a);
    });
    const matchedRule = sortedRules.find((rule) => {
      if (rule.region && rule.region !== input.region) return false;
      if (rule.industry && rule.industry !== input.industry) return false;
      if (rule.accountTier && rule.accountTier !== input.accountTier) return false;
      if (rule.minLeadScore && input.leadScore < rule.minLeadScore) return false;
      return true;
    });

    if (!matchedRule) {
      return {
        ruleId: "default-fallback",
        ownerId: null,
        queueName: "manual-review-queue",
        reason: "manual-review-required"
      };
    }

    return {
      ruleId: matchedRule.id,
      ownerId: matchedRule.ownerId ?? null,
      queueName: matchedRule.queueName,
      reason: matchedRule.reason
    };
  }
}
