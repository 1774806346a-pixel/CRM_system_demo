export function LeadStatusBadge(props: { state: "pending" | "processed" | "review" }) {
  const labelMap = {
    pending: "待处理",
    processed: "已处理",
    review: "待复核"
  } as const;

  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 8px",
        borderRadius: 999,
        border: "1px solid #bbb",
        fontSize: 12
      }}
    >
      {labelMap[props.state]}
    </span>
  );
}
