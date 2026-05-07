import { ATTRIBUTION_FOUNDATION_CONFIG, buildTouchDedupKey, getTouchPriority } from "./attribution.config.js";
import type { AttributionTouchEntity } from "./attribution-touch.entity.js";
import type { LeadJourneyRecord } from "./attribution.types.js";

export function selectEligibleDedupedTouches(journey: LeadJourneyRecord, touches: AttributionTouchEntity[]) {
  const lookbackStart = new Date(journey.leadAt.getTime());
  lookbackStart.setUTCDate(lookbackStart.getUTCDate() - ATTRIBUTION_FOUNDATION_CONFIG.attributionWindowDays);

  const candidateTouches = touches
    .filter((touch) => touch.touchAt.getTime() <= journey.leadAt.getTime())
    .filter((touch) => touch.touchAt.getTime() >= lookbackStart.getTime())
    .sort((left, right) => {
      const timeDelta = left.touchAt.getTime() - right.touchAt.getTime();
      if (timeDelta !== 0) {
        return timeDelta;
      }

      const priorityDelta = getTouchPriority(right.touchType) - getTouchPriority(left.touchType);
      if (priorityDelta !== 0) {
        return priorityDelta;
      }

      return left.id.localeCompare(right.id);
    });

  const dedupedTouches: AttributionTouchEntity[] = [];

  for (const touch of candidateTouches) {
    const priorTouch = dedupedTouches.find((existingTouch) => {
      if (buildTouchDedupKey(existingTouch) !== buildTouchDedupKey(touch)) {
        return false;
      }

      const deltaMs = touch.touchAt.getTime() - existingTouch.touchAt.getTime();
      return deltaMs <= ATTRIBUTION_FOUNDATION_CONFIG.dedupWindowHours * 60 * 60 * 1000;
    });

    if (!priorTouch) {
      dedupedTouches.push(touch);
    }
  }

  return dedupedTouches;
}

export function getHighestAchievedStage(journey: LeadJourneyRecord) {
  if (journey.winAt) {
    return "WIN";
  }
  if (journey.opportunityAt) {
    return "OPPORTUNITY";
  }
  if (journey.sqlAt) {
    return "SQL";
  }
  if (journey.mqlAt) {
    return "MQL";
  }

  return "LEAD";
}

