import { useMemo, useState } from "react";
import { AdminConfigStudio } from "../features/admin/admin-config-studio";
import {
  buildPreviewSummary,
  initialConflicts,
  initialFieldMappings,
  initialPromptVersions,
  initialReleaseHistory,
  initialRouteRules,
  initialRuleVersions,
  initialScoreWeights,
  mqlSqlDefinitions,
  returnReasonDefinitions,
  slaDefinitions
} from "../features/admin/admin-console-data";
import { AdminReadonlyPanel } from "../features/admin/admin-readonly-panel";
import { AdminReleaseCenter } from "../features/admin/admin-release-center";
import { AdminVersionOps } from "../features/admin/admin-version-ops";

export function AdminConsolePage() {
  const [scoreWeights, setScoreWeights] = useState(initialScoreWeights);
  const [routeRules, setRouteRules] = useState(initialRouteRules);
  const [fieldMappings, setFieldMappings] = useState(initialFieldMappings);
  const [promptVersions, setPromptVersions] = useState(initialPromptVersions);
  const [ruleVersions, setRuleVersions] = useState(initialRuleVersions);
  const [conflicts, setConflicts] = useState(initialConflicts);
  const [previewSummary, setPreviewSummary] = useState<string[]>([]);
  const [changeNote, setChangeNote] = useState("");
  const [currentReleaseId, setCurrentReleaseId] = useState(initialReleaseHistory[0].id);
  const [lastPublishedNote, setLastPublishedNote] = useState(initialReleaseHistory[0].note);
  const [releaseHistory, setReleaseHistory] = useState(initialReleaseHistory);

  const pendingConflicts = useMemo(
    () => conflicts.filter((item) => item.status === "PENDING").length,
    [conflicts]
  );

  function handleWeightChange(id: string, value: number) {
    setScoreWeights((current) =>
      current.map((item) => (item.id === id ? { ...item, value: Number.isNaN(value) ? 0 : value } : item))
    );
  }

  function handleRouteChange(id: string, value: string) {
    setRouteRules((current) => current.map((item) => (item.id === id ? { ...item, destination: value } : item)));
  }

  function handleFieldMappingChange(id: string, value: string) {
    setFieldMappings((current) => current.map((item) => (item.id === id ? { ...item, target: value } : item)));
  }

  function handlePreview() {
    setPreviewSummary(buildPreviewSummary(scoreWeights, routeRules, fieldMappings, promptVersions, ruleVersions));
  }

  function handlePromotePrompt(id: string) {
    setPromptVersions((current) =>
      current.map((item) => ({
        ...item,
        status: item.id === id ? "CANDIDATE" : item.status === "CANDIDATE" ? "DRAFT" : item.status
      }))
    );
  }

  function handlePromoteRule(id: string) {
    setRuleVersions((current) =>
      current.map((item) => ({
        ...item,
        status: item.id === id ? "CANDIDATE" : item.status === "CANDIDATE" ? "DRAFT" : item.status
      }))
    );
  }

  function handleConflictStatus(id: string, status: "APPROVED" | "REJECTED") {
    setConflicts((current) => current.map((item) => (item.id === id ? { ...item, status } : item)));
  }

  function handlePublish() {
    if (previewSummary.length === 0 || changeNote.trim().length === 0) {
      return;
    }

    const nextReleaseId = "release-2026-05-06-01";
    setCurrentReleaseId(nextReleaseId);
    setLastPublishedNote(changeNote.trim());
    setReleaseHistory((current) => [
      {
        id: nextReleaseId,
        publishedAt: "2026-05-06 16:45",
        note: changeNote.trim(),
        summary: previewSummary
      },
      ...current
    ]);
  }

  function handleRollback(targetReleaseId: string) {
    const targetRelease = releaseHistory.find((item) => item.id === targetReleaseId);
    setCurrentReleaseId(targetReleaseId);
    setLastPublishedNote(targetRelease?.note ?? lastPublishedNote);
  }

  return (
    <section style={{ display: "grid", gap: 20 }}>
      <div
        style={{
          borderRadius: 20,
          padding: 24,
          background: "linear-gradient(135deg, #102a43 0%, #1f5f8b 100%)",
          color: "#fff"
        }}
      >
        <h2 style={{ margin: 0 }}>管理控制台</h2>
        <p style={{ margin: "10px 0 0", maxWidth: 720, lineHeight: 1.6 }}>
          收入运营/管理员控制台用于查看口径、维护评分与路由配置、审批候选版本、预览发布并执行回滚。
        </p>
        <div style={{ display: "flex", gap: 12, marginTop: 16, flexWrap: "wrap" }}>
          <InfoChip label="待处理冲突" value={`${pendingConflicts} 条`} />
          <InfoChip label="候选提示词" value={promptVersions.find((item) => item.status === "CANDIDATE")?.id ?? "无"} />
          <InfoChip label="线上版本" value={currentReleaseId} />
        </div>
      </div>

      <AdminReadonlyPanel
        mqlSql={mqlSqlDefinitions}
        returnReasons={returnReasonDefinitions}
        slaThresholds={slaDefinitions}
      />

      <AdminConfigStudio
        scoreWeights={scoreWeights}
        routeRules={routeRules}
        fieldMappings={fieldMappings}
        onWeightChange={handleWeightChange}
        onRouteChange={handleRouteChange}
        onFieldMappingChange={handleFieldMappingChange}
        onPreview={handlePreview}
      />

      <AdminVersionOps
        promptVersions={promptVersions}
        ruleVersions={ruleVersions}
        conflicts={conflicts}
        onPromotePrompt={handlePromotePrompt}
        onPromoteRule={handlePromoteRule}
        onApproveConflict={(id) => handleConflictStatus(id, "APPROVED")}
        onRejectConflict={(id) => handleConflictStatus(id, "REJECTED")}
      />

      <AdminReleaseCenter
        previewSummary={previewSummary}
        changeNote={changeNote}
        currentReleaseId={currentReleaseId}
        lastPublishedNote={lastPublishedNote}
        releaseHistory={releaseHistory}
        onChangeNoteChange={setChangeNote}
        onPublish={handlePublish}
        onRollback={handleRollback}
      />
    </section>
  );
}

function InfoChip(props: { label: string; value: string }) {
  return (
    <div
      style={{
        borderRadius: 999,
        padding: "10px 14px",
        background: "rgba(255, 255, 255, 0.12)",
        border: "1px solid rgba(255, 255, 255, 0.18)"
      }}
    >
      <strong style={{ display: "block", fontSize: 12, opacity: 0.8 }}>{props.label}</strong>
      <span>{props.value}</span>
    </div>
  );
}
