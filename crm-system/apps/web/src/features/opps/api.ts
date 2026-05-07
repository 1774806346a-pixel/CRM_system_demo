export type OpportunityStage = "QUALIFIED" | "DISCOVERY" | "PROPOSAL" | "NEGOTIATION" | "WON" | "LOST";

export interface OpportunityRecord {
  id: string;
  sqlId: string;
  name: string;
  ownerId: string;
  opportunityStage: OpportunityStage;
  probability: number;
  history: Array<{ stage: OpportunityStage; reason: string; ownerId: string }>;
}

const stageReasonDictionary: Record<OpportunityStage, string[]> = {
  QUALIFIED: ["新建商机"],
  DISCOVERY: ["需求已确认"],
  PROPOSAL: ["方案已发送"],
  NEGOTIATION: ["价格谈判中"],
  WON: ["合同已签署"],
  LOST: ["预算削减", "时间不匹配", "竞争失败"]
};

export function formatOpportunityStage(stage: OpportunityStage) {
  switch (stage) {
    case "QUALIFIED":
      return "已确认";
    case "DISCOVERY":
      return "需求确认";
    case "PROPOSAL":
      return "方案阶段";
    case "NEGOTIATION":
      return "谈判阶段";
    case "WON":
      return "赢单";
    case "LOST":
      return "输单";
  }
}

const opportunities: OpportunityRecord[] = [
  {
    id: "opp-001",
    sqlId: "sql-review-001",
    name: "艾科数据集成项目",
    ownerId: "ae_001",
    opportunityStage: "QUALIFIED",
    probability: 10,
    history: [{ stage: "QUALIFIED", reason: "新建商机", ownerId: "ae_001" }]
  }
];

export async function listOpportunities() {
  return [...opportunities];
}

export async function createOpportunityFromSql(sqlId: string) {
  const next: OpportunityRecord = {
    id: `opp-${String(opportunities.length + 1).padStart(3, "0")}`,
    sqlId,
    name: `来自 ${sqlId} 的商机`,
    ownerId: "ae_auto",
    opportunityStage: "QUALIFIED",
    probability: 10,
    history: [{ stage: "QUALIFIED", reason: "新建商机", ownerId: "ae_auto" }]
  };

  opportunities.push(next);
  return next;
}

export async function transitionOpportunity(input: {
  opportunityId: string;
  nextStage: OpportunityStage;
  reason: string;
}) {
  const target = opportunities.find((item) => item.id === input.opportunityId);
  if (!target) {
    throw new Error(`Opportunity ${input.opportunityId} not found`);
  }

  target.opportunityStage = input.nextStage;
  target.history.push({
    stage: input.nextStage,
    reason: input.reason,
    ownerId: target.ownerId
  });

  return { ...target };
}

export function getStageReasons(stage: OpportunityStage) {
  return stageReasonDictionary[stage];
}
