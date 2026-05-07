import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { ATTRIBUTION_FOUNDATION_CONFIG } from "./attribution.config.js";
import { AttributionQuery } from "./attribution.query.js";
import { FirstTouchAttributionStrategy } from "./first-touch-attribution.strategy.js";
import { MultiTouchAttributionStrategy } from "./multi-touch-attribution.strategy.js";
import type { AttributionModelStrategy } from "./attribution-model.strategy.js";
import type { AttributionModel } from "./attribution.types.js";

@Injectable()
export class AttributionService {
  private readonly strategies = new Map<AttributionModel, AttributionModelStrategy>();

  constructor(
    @Inject(AttributionQuery) private readonly attributionQuery: AttributionQuery,
    @Inject(FirstTouchAttributionStrategy)
    firstTouchAttributionStrategy: FirstTouchAttributionStrategy,
    @Inject(MultiTouchAttributionStrategy)
    multiTouchAttributionStrategy: MultiTouchAttributionStrategy
  ) {
    this.strategies.set(firstTouchAttributionStrategy.model, firstTouchAttributionStrategy);
    this.strategies.set(multiTouchAttributionStrategy.model, multiTouchAttributionStrategy);
  }

  listSupportedModels() {
    return {
      defaultModel: ATTRIBUTION_FOUNDATION_CONFIG.defaultModel,
      supportedModels: Array.from(this.strategies.keys()),
      config: {
        attributionWindowDays: ATTRIBUTION_FOUNDATION_CONFIG.attributionWindowDays,
        dedupWindowHours: ATTRIBUTION_FOUNDATION_CONFIG.dedupWindowHours,
        anchorStage: ATTRIBUTION_FOUNDATION_CONFIG.anchorStage,
        touchPriority: [...ATTRIBUTION_FOUNDATION_CONFIG.touchPriority],
        dedupeDimensions: [...ATTRIBUTION_FOUNDATION_CONFIG.dedupeDimensions]
      }
    };
  }

  resolveLeadAttribution(tenantId: string, leadId: string, model: AttributionModel = "FIRST_TOUCH") {
    const strategy = this.strategies.get(model);
    if (!strategy) {
      throw new BadRequestException(`Attribution model ${model} is not enabled`);
    }

    const journey = this.attributionQuery.findJourney(tenantId, leadId);
    const touches = this.attributionQuery.listTouchesForLead(tenantId, leadId);
    return strategy.resolve(journey, touches);
  }

  resolveFirstTouch(tenantId: string, leadId: string) {
    return this.resolveLeadAttribution(tenantId, leadId, "FIRST_TOUCH");
  }

  resolveMultiTouch(tenantId: string, leadId: string) {
    return this.resolveLeadAttribution(tenantId, leadId, "LINEAR_MULTI_TOUCH");
  }
}
