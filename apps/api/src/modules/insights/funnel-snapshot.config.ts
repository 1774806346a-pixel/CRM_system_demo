export const FUNNEL_SNAPSHOT_CONFIG = Object.freeze({
  defaultAttributionModel: "FIRST_TOUCH",
  defaultGroupBy: "sourceChannel",
  distinctBy: "leadId",
  stageOrder: ["LEAD", "MQL", "SQL", "OPPORTUNITY", "WIN"] as const,
  schedule: {
    cadence: "daily",
    runAtUtc: "23:59"
  }
});
