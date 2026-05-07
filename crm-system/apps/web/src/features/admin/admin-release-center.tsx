import type { ReleaseRecord } from "./admin-console-data";

function cardStyle() {
  return {
    border: "1px solid #d6d9e0",
    borderRadius: 16,
    padding: 20,
    background: "#fff"
  } as const;
}

function inputStyle() {
  return {
    width: "100%",
    marginTop: 8,
    borderRadius: 10,
    border: "1px solid #cbd3dd",
    padding: "10px 12px",
    background: "#fff"
  } as const;
}

export function AdminReleaseCenter(props: {
  previewSummary: string[];
  changeNote: string;
  currentReleaseId: string;
  lastPublishedNote: string;
  releaseHistory: ReleaseRecord[];
  onChangeNoteChange: (value: string) => void;
  onPublish: () => void;
  onRollback: (id: string) => void;
}) {
  return (
    <section style={cardStyle()}>
      <div style={{ display: "grid", gap: 20, gridTemplateColumns: "1.2fr 0.8fr" }}>
        <article style={{ border: "1px solid #edf0f4", borderRadius: 12, padding: 16, background: "#fafbfc" }}>
          <h3 style={{ marginTop: 0 }}>发布预览</h3>
          <p style={{ margin: "8px 0 0", color: "#5f6b7a" }}>
            预览将随草稿配置、候选版本与冲突审批状态同步更新。
          </p>

          <div style={{ display: "grid", gap: 10, marginTop: 16 }}>
            {props.previewSummary.length === 0 ? (
              <p style={{ margin: 0, color: "#5f6b7a" }}>先生成预览，再填写变更备注并发布。</p>
            ) : (
              props.previewSummary.map((item) => (
                <div
                  key={item}
                  style={{ borderRadius: 10, border: "1px solid #dde3ea", padding: "10px 12px", background: "#fff" }}
                >
                  {item}
                </div>
              ))
            )}
          </div>
        </article>

        <article style={{ border: "1px solid #edf0f4", borderRadius: 12, padding: 16, background: "#fafbfc" }}>
          <h3 style={{ marginTop: 0 }}>发布控制</h3>
          <p style={{ margin: "8px 0 0", color: "#5f6b7a" }}>当前线上版本：{props.currentReleaseId}</p>
          <p style={{ margin: "8px 0 0", color: "#5f6b7a" }}>最近一次发布备注：{props.lastPublishedNote}</p>

          <label style={{ display: "block", marginTop: 16 }}>
            变更备注
            <textarea
              value={props.changeNote}
              onChange={(event) => props.onChangeNoteChange(event.target.value)}
              rows={4}
              style={{ ...inputStyle(), resize: "vertical" }}
            />
          </label>

          <button
            type="button"
            onClick={props.onPublish}
            disabled={props.previewSummary.length === 0 || props.changeNote.trim().length === 0}
            style={{
              marginTop: 16,
              borderRadius: 10,
              border: "1px solid #102a43",
              padding: "10px 14px",
              background:
                props.previewSummary.length === 0 || props.changeNote.trim().length === 0 ? "#c9d2dd" : "#102a43",
              color: "#fff",
              fontWeight: 700
            }}
          >
            发布配置
          </button>
        </article>
      </div>

      <article style={{ border: "1px solid #edf0f4", borderRadius: 12, padding: 16, marginTop: 20 }}>
        <h3 style={{ marginTop: 0 }}>回滚历史</h3>
        <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
          {props.releaseHistory.map((item) => (
            <div key={item.id} style={{ borderRadius: 12, border: "1px solid #dde3ea", padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                <div>
                  <strong>{item.id}</strong>
                  <p style={{ margin: "4px 0 0", color: "#5f6b7a" }}>{item.publishedAt}</p>
                </div>
                <button
                  type="button"
                  onClick={() => props.onRollback(item.id)}
                  style={{ borderRadius: 10, border: "1px solid #c6d0dc", padding: "8px 12px", background: "#fff" }}
                >
                  回滚到 {item.id}
                </button>
              </div>
              <p style={{ margin: "10px 0", color: "#44505f" }}>{item.note}</p>
              <div style={{ display: "grid", gap: 8 }}>
                {item.summary.map((summaryItem) => (
                  <span key={summaryItem} style={{ color: "#44505f" }}>
                    {summaryItem}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}
