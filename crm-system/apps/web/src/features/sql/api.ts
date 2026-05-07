export interface SqlReviewRecord {
  id: string;
  accountName: string;
  sqlReviewStatus: "PENDING_REVIEW" | "APPROVED" | "REJECTED";
  slaStatus: "WITHIN_SLA" | "OVERDUE";
  slaDeadlineAt: string;
  needScenario: string;
  keyRoles: string;
  timeWindow: string;
  constraints: string;
  latestInteractionSummary: string;
  rejectionReason?: string;
  opportunityCreationAllowed: boolean;
}

const initialQueue: SqlReviewRecord[] = [
  {
    id: "sql-review-001",
    accountName: "艾科咨询",
    sqlReviewStatus: "PENDING_REVIEW",
    slaStatus: "WITHIN_SLA",
    slaDeadlineAt: "2026-05-07T10:00:00.000Z",
    needScenario: "客户计划推进数据治理项目",
    keyRoles: "信息技术负责人、采购负责人",
    timeWindow: "2026-Q3",
    constraints: "预算审批中",
    latestInteractionSummary: "已完成首次需求确认",
    opportunityCreationAllowed: false
  },
  {
    id: "sql-review-002",
    accountName: "贝塔数据系统",
    sqlReviewStatus: "REJECTED",
    slaStatus: "OVERDUE",
    slaDeadlineAt: "2026-05-05T10:00:00.000Z",
    needScenario: "客户想做数据中台评估",
    keyRoles: "业务发起人",
    timeWindow: "2026-Q4",
    constraints: "缺少预算确认",
    latestInteractionSummary: "等待补充材料",
    rejectionReason: "信息不足",
    opportunityCreationAllowed: false
  }
];

let queue: SqlReviewRecord[] = initialQueue.map((item) => ({ ...item }));

export async function listSqlReviews() {
  return [...queue];
}

export async function reviewSql(id: string, status: "APPROVED" | "REJECTED", rejectionReason?: string) {
  const target = queue.find((item) => item.id === id);
  if (!target) {
    throw new Error(`SQL review ${id} not found`);
  }

  if (status === "REJECTED" && !rejectionReason) {
    throw new Error("rejectionReason is required");
  }

  target.sqlReviewStatus = status;
  target.rejectionReason = rejectionReason;
  target.opportunityCreationAllowed = status === "APPROVED";
  return { ...target };
}

export async function createOpportunityFromSql(id: string) {
  const target = queue.find((item) => item.id === id);
  if (!target) {
    throw new Error(`SQL review ${id} not found`);
  }

  if (!target.opportunityCreationAllowed) {
    throw new Error("SQL not approved");
  }

  return {
    id: `opp-from-${id}`,
    sqlId: id
  };
}

export async function submitSqlReview() {
  const next: SqlReviewRecord = {
    id: `sql-review-${String(queue.length + 1).padStart(3, "0")}`,
    accountName: "新收入机会",
    sqlReviewStatus: "PENDING_REVIEW",
    slaStatus: "WITHIN_SLA",
    slaDeadlineAt: "2026-05-07T12:00:00.000Z",
    needScenario: "客户提出新的数据治理需求",
    keyRoles: "信息技术负责人",
    timeWindow: "2026-Q4",
    constraints: "待补预算信息",
    latestInteractionSummary: "新提交的销售合格线索记录",
    opportunityCreationAllowed: false
  };

  queue.unshift(next);
  return next;
}

export function resetSqlReviewStore() {
  queue = initialQueue.map((item) => ({ ...item }));
}
