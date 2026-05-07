export interface WorkQueueItem {
  id: string;
  title: string;
  type: "待触达" | "待跟进" | "待补证据销售合格线索";
}

export function WorkQueue(props: {
  items: WorkQueueItem[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <section className="ops-card ops-panel">
      <h3>销售工作队列</h3>
      <ul className="ops-list">
        {props.items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => props.onSelect(item.id)}
              className={props.selectedId === item.id ? "ops-record-card is-selected" : "ops-record-card"}
            >
              <strong>{item.title}</strong>
              <div>{item.type}</div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
