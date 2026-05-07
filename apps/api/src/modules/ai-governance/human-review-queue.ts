export type HumanReviewStatus = "pending" | "escalated" | "completed";
export type HumanReviewDecisionKind = "enrichment" | "scoring" | "routing" | "outreach";

export interface HumanReviewQueueOptions {
  confidenceThreshold: number;
  slaHours: number;
  defaultOwner?: string;
  escalationOwner?: string;
}

export interface HumanReviewItem {
  id: string;
  sourceFingerprint: string;
  decisionKind: HumanReviewDecisionKind;
  confidence: number;
  modelVersion: string;
  promptVersion?: string | null;
  status: HumanReviewStatus;
  owner: string;
  escalationOwner: string;
  createdAt: Date;
  dueAt: Date;
  escalatedAt?: Date;
  completedAt?: Date;
}

export class HumanReviewQueue {
  private readonly items: HumanReviewItem[] = [];

  constructor(private readonly options: HumanReviewQueueOptions) {}

  enqueueLowConfidence(input: {
    sourceFingerprint: string;
    decisionKind: HumanReviewDecisionKind;
    confidence: number;
    modelVersion: string;
    promptVersion?: string | null;
    createdAt?: Date;
  }): HumanReviewItem | null {
    if (input.confidence >= this.options.confidenceThreshold) {
      return null;
    }

    const createdAt = input.createdAt ?? new Date();
    const item: HumanReviewItem = {
      id: `${input.decisionKind}-${input.sourceFingerprint}-${createdAt.getTime()}`,
      sourceFingerprint: input.sourceFingerprint,
      decisionKind: input.decisionKind,
      confidence: input.confidence,
      modelVersion: input.modelVersion,
      promptVersion: input.promptVersion ?? null,
      status: "pending",
      owner: this.options.defaultOwner ?? "revops-review@example.com",
      escalationOwner: this.options.escalationOwner ?? "ai-governance-oncall@example.com",
      createdAt,
      dueAt: new Date(createdAt.getTime() + this.options.slaHours * 60 * 60 * 1000)
    };

    this.items.push(item);
    return { ...item };
  }

  escalateOverdue(now = new Date()): HumanReviewItem[] {
    const escalated: HumanReviewItem[] = [];

    for (const item of this.items) {
      if (item.status === "pending" && item.dueAt.getTime() < now.getTime()) {
        item.status = "escalated";
        item.escalatedAt = now;
        escalated.push({ ...item });
      }
    }

    return escalated;
  }

  complete(id: string, completedAt = new Date()): HumanReviewItem {
    const item = this.items.find((candidate) => candidate.id === id);
    if (!item) {
      throw new Error(`Unknown human review item: ${id}`);
    }

    item.status = "completed";
    item.completedAt = completedAt;
    return { ...item };
  }

  list(status?: HumanReviewStatus): HumanReviewItem[] {
    return this.items.filter((item) => (status ? item.status === status : true)).map((item) => ({ ...item }));
  }
}
