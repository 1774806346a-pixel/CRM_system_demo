import { BadRequestException, Injectable } from "@nestjs/common";
import { OPPORTUNITY_STAGE, type OpportunityStage } from "../shared/funnel-definition.js";

const allowedTransitions: Record<OpportunityStage, OpportunityStage[]> = {
  QUALIFIED: ["DISCOVERY", "LOST"],
  DISCOVERY: ["PROPOSAL", "LOST"],
  PROPOSAL: ["NEGOTIATION", "LOST"],
  NEGOTIATION: ["WON", "LOST"],
  WON: [],
  LOST: []
};

@Injectable()
export class OpportunityStageMachine {
  assertTransition(current: OpportunityStage, next: OpportunityStage) {
    if (!OPPORTUNITY_STAGE.includes(current) || !OPPORTUNITY_STAGE.includes(next)) {
      throw new BadRequestException("Unknown opportunity stage");
    }

    if (!allowedTransitions[current].includes(next)) {
      throw new BadRequestException(`Illegal transition: ${current} -> ${next}`);
    }
  }
}
