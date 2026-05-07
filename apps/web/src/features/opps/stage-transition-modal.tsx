import { useEffect, useMemo, useState } from "react";
import { formatOpportunityStage, getStageReasons, type OpportunityRecord, type OpportunityStage } from "./api";

const stageOrder: OpportunityStage[] = ["QUALIFIED", "DISCOVERY", "PROPOSAL", "NEGOTIATION", "WON", "LOST"];

export function StageTransitionModal(props: {
  opportunity: OpportunityRecord | null;
  onTransition: (stage: OpportunityStage, reason: string) => void;
}) {
  const [nextStage, setNextStage] = useState<OpportunityStage>("DISCOVERY");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const availableReasons = useMemo(() => getStageReasons(nextStage), [nextStage]);

  useEffect(() => {
    if (!props.opportunity) {
      return;
    }

    const currentIndex = stageOrder.indexOf(props.opportunity.opportunityStage);
    const nextIndex = Math.min(currentIndex + 1, stageOrder.length - 1);
    const nextStage = stageOrder[nextIndex];

    setNextStage(nextStage);
    setReason(getStageReasons(nextStage)[0] ?? "");
    setError("");
  }, [props.opportunity]);

  function handleStageChange(stage: OpportunityStage) {
    setNextStage(stage);
    setReason(getStageReasons(stage)[0] ?? "");
    setError("");
  }

  if (!props.opportunity) {
    return null;
  }

  function handleSubmit() {
    if (!reason.trim()) {
      setError("变更原因必填");
      return;
    }

    setError("");
    props.onTransition(nextStage, reason);
  }

  const currentStageIndex = stageOrder.indexOf(props.opportunity.opportunityStage);

  return (
    <section style={{ border: "1px solid #ccc", borderRadius: 12, padding: 16 }}>
      <h4>阶段变更</h4>
      <p>当前阶段：{formatOpportunityStage(props.opportunity.opportunityStage)}</p>
      <p>推进规则：仅允许向后推进，或直接标记输单。</p>
      <label htmlFor="opp-next-stage">下一阶段：</label>
      <select
        id="opp-next-stage"
        value={nextStage}
        onChange={(event) => handleStageChange(event.target.value as OpportunityStage)}
      >
        {stageOrder
          .filter((stage, index) => index > currentStageIndex || stage === "LOST")
          .map((stage) => (
            <option key={stage} value={stage}>
              {formatOpportunityStage(stage)}
            </option>
          ))}
      </select>
      <label htmlFor="opp-stage-reason">默认理由：</label>
      <select id="opp-stage-reason" value={reason} onChange={(event) => setReason(event.target.value)}>
        <option value="">请选择</option>
        {availableReasons.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
      {error ? <p>{error}</p> : null}
      <button type="button" onClick={handleSubmit}>
        确认变更
      </button>
    </section>
  );
}
