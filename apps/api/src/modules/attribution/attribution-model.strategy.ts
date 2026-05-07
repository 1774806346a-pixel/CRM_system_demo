import type { AttributionTouchEntity } from "./attribution-touch.entity.js";
import type { AttributionModel, LeadAttributionResult, LeadJourneyRecord } from "./attribution.types.js";

export interface AttributionModelStrategy {
  readonly model: AttributionModel;
  resolve(journey: LeadJourneyRecord, touches: AttributionTouchEntity[]): LeadAttributionResult;
}
