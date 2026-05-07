import { Injectable, NotFoundException } from "@nestjs/common";
import { ATTRIBUTION_FOUNDATION_CONFIG } from "./attribution.config.js";
import type { AttributionTouchEntity } from "./attribution-touch.entity.js";
import type { AttributionModelStrategy } from "./attribution-model.strategy.js";
import type { LeadAttributionResult, LeadJourneyRecord } from "./attribution.types.js";
import { getHighestAchievedStage, selectEligibleDedupedTouches } from "./touch-selection.js";

@Injectable()
export class FirstTouchAttributionStrategy implements AttributionModelStrategy {
  readonly model = "FIRST_TOUCH" as const;

  resolve(journey: LeadJourneyRecord, touches: AttributionTouchEntity[]): LeadAttributionResult {
    const dedupedTouches = selectEligibleDedupedTouches(journey, touches);
    const winningTouch = dedupedTouches[0];
    if (!winningTouch) {
      throw new NotFoundException(`No eligible touches found for lead ${journey.leadId}`);
    }

    return {
      tenantId: journey.tenantId,
      leadId: journey.leadId,
      model: this.model,
      attributionWindowDays: ATTRIBUTION_FOUNDATION_CONFIG.attributionWindowDays,
      dedupWindowHours: ATTRIBUTION_FOUNDATION_CONFIG.dedupWindowHours,
      highestAchievedStage: getHighestAchievedStage(journey),
      touch: winningTouch,
      consideredTouchIds: dedupedTouches.map((touch) => touch.id),
      journey
    };
  }
}
