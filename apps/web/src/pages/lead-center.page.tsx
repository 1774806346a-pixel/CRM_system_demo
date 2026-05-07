import { useEffect, useMemo, useState } from "react";
import {
  createDemoLead,
  fetchLeadById,
  listLeads,
  rerunLeadMatching,
  rerunLeadScoring,
  type LeadRecord
} from "../features/leads/api";
import { LeadDetailDrawer } from "../features/leads/lead-detail-drawer";
import { LeadList } from "../features/leads/lead-list";

export function LeadCenterPage(props: { apiBaseUrl: string }) {
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [selectedLead, setSelectedLead] = useState<LeadRecord | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "processed" | "review">("all");
  const [sortKey, setSortKey] = useState<"score" | "name">("score");

  useEffect(() => {
    listLeads(props.apiBaseUrl).then((items) => {
      setLeads(items);
      setSelectedLeadId(items[0]?.id ?? null);
    });
  }, [props.apiBaseUrl]);

  useEffect(() => {
    if (!selectedLeadId) {
      setSelectedLead(null);
      return;
    }

    fetchLeadById(selectedLeadId, props.apiBaseUrl).then(setSelectedLead);
  }, [props.apiBaseUrl, selectedLeadId]);

  const visibleLeads = useMemo(() => {
    const filtered =
      statusFilter === "all" ? leads : leads.filter((lead) => lead.reviewState === statusFilter);

    return [...filtered].sort((left, right) => {
      if (sortKey === "score") {
        return right.score - left.score;
      }
      return left.companyName.localeCompare(right.companyName);
    });
  }, [leads, sortKey, statusFilter]);

  async function handleRerunMatch() {
    if (!selectedLead) return;
    const nextLead = await rerunLeadMatching(selectedLead.id);
    setLeads((current) => current.map((lead) => (lead.id === nextLead.id ? nextLead : lead)));
    setSelectedLead(nextLead);
  }

  async function handleRerunScore() {
    if (!selectedLead) return;
    const nextLead = await rerunLeadScoring(selectedLead.id);
    setLeads((current) => current.map((lead) => (lead.id === nextLead.id ? nextLead : lead)));
    setSelectedLead(nextLead);
  }

  async function handleCreateLead() {
    const nextLead = await createDemoLead();
    setLeads((current) => [nextLead, ...current]);
    setSelectedLeadId(nextLead.id);
  }

  return (
    <section className="ops-page">
      <div className="ops-page-hero ops-card">
        <div>
          <p className="ops-eyebrow">线索路由</p>
          <h2>线索中心</h2>
          <p>当前接口地址：{props.apiBaseUrl}</p>
        </div>
        <button type="button" onClick={handleCreateLead} className="ops-button">
          新增演示线索
        </button>
      </div>
      <div className="ops-two-column">
        <LeadList
          leads={visibleLeads}
          selectedLeadId={selectedLeadId}
          onSelect={setSelectedLeadId}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          sortKey={sortKey}
          onSortKeyChange={setSortKey}
        />
        <LeadDetailDrawer
          lead={selectedLead}
          onRerunMatch={handleRerunMatch}
          onRerunScore={handleRerunScore}
        />
      </div>
    </section>
  );
}
