import type { DragEvent } from "react";
import { formatOpportunityStage, getStageReasons, type OpportunityRecord, type OpportunityStage } from "./api";

const stageColumns: OpportunityStage[] = ["QUALIFIED", "DISCOVERY", "PROPOSAL", "NEGOTIATION", "WON", "LOST"];

function getNextStage(stage: OpportunityStage) {
  const currentIndex = stageColumns.indexOf(stage);
  const nextStage = stageColumns[currentIndex + 1];
  return nextStage === "LOST" ? null : nextStage ?? null;
}

export function PipelineBoard(props: {
  opportunities: OpportunityRecord[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMove: (id: string, nextStage: OpportunityStage, reason: string) => void;
}) {
  function moveOpportunity(id: string, nextStage: OpportunityStage) {
    props.onMove(id, nextStage, getStageReasons(nextStage)[0] ?? "stage-updated");
  }

  function handleDragStart(event: DragEvent, id: string) {
    event.dataTransfer.setData("text/plain", id);
    event.dataTransfer.effectAllowed = "move";
  }

  function handleDrop(event: DragEvent, nextStage: OpportunityStage) {
    event.preventDefault();
    const id = event.dataTransfer.getData("text/plain");
    const opportunity = props.opportunities.find((item) => item.id === id);

    if (!opportunity || opportunity.opportunityStage === nextStage) {
      return;
    }

    moveOpportunity(id, nextStage);
  }

  return (
    <section>
      <h3>管道看板</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 12 }}>
        {stageColumns.map((stage) => (
          <div
            key={stage}
            aria-label={`${formatOpportunityStage(stage)}阶段`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => handleDrop(event, stage)}
            style={{ border: "1px solid #ccc", borderRadius: 10, padding: 12, minHeight: 180 }}
          >
            <strong>{formatOpportunityStage(stage)}</strong>
            <ul style={{ listStyle: "none", padding: 0, marginTop: 12, display: "grid", gap: 8 }}>
              {props.opportunities
                .filter((item) => item.opportunityStage === stage)
                .map((item) => {
                  const nextStage = getNextStage(item.opportunityStage);

                  return (
                    <li key={item.id} draggable onDragStart={(event) => handleDragStart(event, item.id)}>
                      <article
                        style={{
                          padding: 8,
                          borderRadius: 8,
                          border: props.selectedId === item.id ? "2px solid #111" : "1px solid #ddd",
                          background: "#fff"
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => props.onSelect(item.id)}
                          style={{
                            width: "100%",
                            textAlign: "left",
                            padding: 0,
                            border: 0,
                            background: "transparent"
                          }}
                        >
                          <strong>{item.name}</strong>
                          <div>负责人：{item.ownerId}</div>
                        </button>
                        {nextStage ? (
                          <button
                            type="button"
                            aria-label={`${item.name} 移至 ${formatOpportunityStage(nextStage)}`}
                            onClick={() => moveOpportunity(item.id, nextStage)}
                            style={{ marginTop: 8 }}
                          >
                            移至 {formatOpportunityStage(nextStage)}
                          </button>
                        ) : null}
                      </article>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
