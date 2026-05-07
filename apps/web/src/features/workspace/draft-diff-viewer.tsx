export function DraftDiffViewer(props: { original: string; current: string }) {
  const changed = props.original !== props.current;

  return (
    <section>
      <h4>草稿差异</h4>
      <p>{changed ? "已改写" : "未改写"}</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div>
          <strong>智能草稿</strong>
          <p>{props.original}</p>
        </div>
        <div>
          <strong>当前发送稿</strong>
          <p>{props.current}</p>
        </div>
      </div>
    </section>
  );
}
