import { Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";

export interface DraftRevisionRecord {
  id: string;
  outreachTaskId: string;
  aiSuggestedContent: string;
  finalSentContent: string;
  editedBy: string;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  diffStatus: "unchanged" | "modified";
  createdAt: string;
}

@Injectable()
export class DiffTrackerService {
  private readonly revisions = new Map<string, DraftRevisionRecord[]>();

  recordRevision(input: {
    outreachTaskId: string;
    aiSuggestedContent: string;
    finalSentContent: string;
    editedBy: string;
    reviewedBy?: string;
    reviewedAt?: string;
  }) {
    const revision: DraftRevisionRecord = {
      id: randomUUID(),
      outreachTaskId: input.outreachTaskId,
      aiSuggestedContent: input.aiSuggestedContent,
      finalSentContent: input.finalSentContent,
      editedBy: input.editedBy,
      reviewedBy: input.reviewedBy ?? null,
      reviewedAt: input.reviewedAt ?? null,
      diffStatus: input.aiSuggestedContent === input.finalSentContent ? "unchanged" : "modified",
      createdAt: new Date().toISOString()
    };

    const history = this.revisions.get(input.outreachTaskId) ?? [];
    history.push(revision);
    this.revisions.set(input.outreachTaskId, history);

    return revision;
  }

  getHistory(outreachTaskId: string) {
    return this.revisions.get(outreachTaskId) ?? [];
  }
}
