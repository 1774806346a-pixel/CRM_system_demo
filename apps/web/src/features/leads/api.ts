import { createApiClient } from "../../lib/api-client";

export interface LeadRecord {
  id: string;
  companyName: string;
  contactName: string;
  score: number;
  reviewState: "pending" | "processed" | "review";
  matchedAccount: string;
  scoreExplanation: string[];
  normalizedFields: {
    email: string;
    phone: string;
    sourceChannel: string;
  };
}

const leadStore: LeadRecord[] = [
  {
    id: "lead-web-001",
    companyName: "艾科咨询",
    contactName: "李伟",
    score: 82,
    reviewState: "pending",
    matchedAccount: "acct_dev_001",
    scoreExplanation: ["行业匹配", "企业规模匹配"],
    normalizedFields: {
      email: "li.wei@acme.example.com",
      phone: "13800000000",
      sourceChannel: "内容获客"
    }
  },
  {
    id: "lead-web-002",
    companyName: "贝塔数据系统",
    contactName: "陈宇",
    score: 64,
    reviewState: "review",
    matchedAccount: "acct_beta_data",
    scoreExplanation: ["存在技术采购信号"],
    normalizedFields: {
      email: "chen.yu@beta.example.com",
      phone: "13900000000",
      sourceChannel: "活动获客"
    }
  },
  {
    id: "lead-web-003",
    companyName: "伽马云",
    contactName: "王浩",
    score: 45,
    reviewState: "processed",
    matchedAccount: "manual-review-queue",
    scoreExplanation: ["置信度偏低"],
    normalizedFields: {
      email: "wang.hao@gamma.example.com",
      phone: "13700000000",
      sourceChannel: "人工录入"
    }
  }
];

export async function listLeads(apiBaseUrl = "") {
  const client = createApiClient(apiBaseUrl);
  return client.get("/leads", async () => [...leadStore]);
}

export async function fetchLeadById(id: string, apiBaseUrl = "") {
  const client = createApiClient(apiBaseUrl);
  return client.get(`/leads/${id}`, async () => leadStore.find((lead) => lead.id === id) ?? null);
}

export async function rerunLeadMatching(id: string) {
  const target = leadStore.find((lead) => lead.id === id);
  if (!target) {
    throw new Error(`Lead ${id} not found`);
  }

  target.matchedAccount = `${target.matchedAccount}-rerun`;
  target.reviewState = "review";
  return { ...target };
}

export async function rerunLeadScoring(id: string) {
  const target = leadStore.find((lead) => lead.id === id);
  if (!target) {
    throw new Error(`Lead ${id} not found`);
  }

  target.score += 3;
  target.scoreExplanation = [...target.scoreExplanation, "人工重跑"];
  target.reviewState = "processed";
  return { ...target };
}

export async function createDemoLead() {
  const nextLead: LeadRecord = {
    id: `lead-web-${leadStore.length + 1}`.padEnd(12, "0"),
    companyName: "新收入机会",
    contactName: "演示联系人",
    score: 58,
    reviewState: "pending",
    matchedAccount: "manual-review-queue",
    scoreExplanation: ["新进线索"],
    normalizedFields: {
      email: "demo.contact@new.example.com",
      phone: "13600000000",
      sourceChannel: "内容获客"
    }
  };

  leadStore.unshift(nextLead);
  return nextLead;
}
