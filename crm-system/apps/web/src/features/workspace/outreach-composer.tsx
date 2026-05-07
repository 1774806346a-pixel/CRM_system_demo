import { DraftDiffViewer } from "./draft-diff-viewer";

export function OutreachComposer(props: {
  draft: string;
  currentContent: string;
  sendMode: "pending-review" | "send-now";
  onChange: (value: string) => void;
  onModeChange: (mode: "pending-review" | "send-now") => void;
}) {
  return (
    <section className="ops-card ops-panel">
      <h3>触达编辑器</h3>
      <label className="ops-field">
        发送模式：
        <select
          className="ops-input"
          value={props.sendMode}
          onChange={(event) => props.onModeChange(event.target.value as "pending-review" | "send-now")}
        >
          <option value="pending-review">待审核发送</option>
          <option value="send-now">立即发送</option>
        </select>
      </label>
      <textarea
        className="ops-input ops-textarea"
        value={props.currentContent}
        onChange={(event) => props.onChange(event.target.value)}
        rows={6}
      />
      <DraftDiffViewer original={props.draft} current={props.currentContent} />
    </section>
  );
}
