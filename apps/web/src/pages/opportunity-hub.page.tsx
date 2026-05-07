import { useEffect, useMemo, useState } from "react";
import {
  createOpportunityFromSql,
  listOpportunities,
  transitionOpportunity,
  type OpportunityRecord,
  type OpportunityStage
} from "../features/opps/api";
import { OpportunityDetail } from "../features/opps/opportunity-detail";
import { PipelineBoard } from "../features/opps/pipeline-board";
import { StageTransitionModal } from "../features/opps/stage-transition-modal";

export function OpportunityHubPage() {
  const [opportunities, setOpportunities] = useState<OpportunityRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    listOpportunities().then((items) => {
      setOpportunities(items);
      setSelectedId(items[0]?.id ?? null);
    });
  }, []);

  const selectedOpportunity = useMemo(
    () => opportunities.find((item) => item.id === selectedId) ?? null,
    [opportunities, selectedId]
  );

  async function handleCreateFromSql() {
    const next = await createOpportunityFromSql("sql-review-001");
    setOpportunities((current) => [...current, next]);
    setSelectedId(next.id);
  }

  async function handleTransition(stage: OpportunityStage, reason: string) {
    if (!selectedOpportunity) return;
    await moveOpportunity(selectedOpportunity.id, stage, reason);
  }

  async function moveOpportunity(opportunityId: string, stage: OpportunityStage, reason: string) {
    const next = await transitionOpportunity({
      opportunityId,
      nextStage: stage,
      reason
    });
    setOpportunities((current) => current.map((item) => (item.id === next.id ? next : item)));
    setSelectedId(next.id);
  }

  return (
    <section>
      <h2>商机中心</h2>
      <button type="button" onClick={handleCreateFromSql}>
        从销售合格线索创建商机
      </button>
      <PipelineBoard
        opportunities={opportunities}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onMove={moveOpportunity}
      />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 24 }}>
        <OpportunityDetail opportunity={selectedOpportunity} />
        <StageTransitionModal opportunity={selectedOpportunity} onTransition={handleTransition} />
      </div>
    </section>
  );
}
