import { Injectable, NotFoundException } from "@nestjs/common";
import { ATTRIBUTION_FOUNDATION_CONFIG } from "./attribution.config.js";
import type { AttributionTouchEntity } from "./attribution-touch.entity.js";
import type { AttributionModelStrategy } from "./attribution-model.strategy.js";
import type { LeadAttributionResult, LeadJourneyRecord } from "./attribution.types.js";
import { getHighestAchievedStage, selectEligibleDedupedTouches } from "./touch-selection.js";

@Injectable()
export class MultiTouchAttributionStrategy implements AttributionModelStrategy {
  readonly model = "LINEAR_MULTI_TOUCH" as const;

  resolve(journey: LeadJourneyRecord, touches: AttributionTouchEntity[]): LeadAttributionResult {
    const dedupedTouches = selectEligibleDedupedTouches(journey, touches);
    if (dedupedTouches.length === 0) {
      throw new NotFoundException(`No eligible touches found for lead ${journey.leadId}`);
    }

    const attributionCredit = 1 / dedupedTouches.length;

    return {
      tenantId: journey.tenantId,
      leadId: journey.leadId,
      model: this.model,
      attributionWindowDays: ATTRIBUTION_FOUNDATION_CONFIG.attributionWindowDays,
      dedupWindowHours: ATTRIBUTION_FOUNDATION_CONFIG.dedupWindowHours,
      highestAchievedStage: getHighestAchievedStage(journey),
      touch: dedupedTouches[0],
      touches: dedupedTouches.map((touch) => ({
        ...touch,
        attributionCredit
      })),
      totalAttributionCredit: 1,
      consideredTouchIds: dedupedTouches.map((touch) => touch.id),
      journey
    };
  }
}

