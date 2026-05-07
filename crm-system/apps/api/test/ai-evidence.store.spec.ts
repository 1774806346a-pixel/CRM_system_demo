import "reflect-metadata";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AiEvidenceStore, type AiEvidenceRecord } from "../src/modules/ai/ai-evidence.store.js";

const originalStorageMode = process.env.AI_EVIDENCE_STORAGE;

afterEach(() => {
  if (originalStorageMode == null) {
    delete process.env.AI_EVIDENCE_STORAGE;
  } else {
    process.env.AI_EVIDENCE_STORAGE = originalStorageMode;
  }
});

function createPrismaMock() {
  const rows: Array<{
    id: string;
    sourceFingerprint: string;
    kind: "ENRICHMENT" | "SCORING";
    payload: unknown;
    provider: string;
    modelVersion: string;
    promptVersion: string | null;
    humanConfirmationStatus: "PENDING_CONFIRMATION" | "CONFIRMED" | "OVERRIDDEN";
    createdAt: Date;
  }> = [];

  return {
    rows,
    aiEvidence: {
      create: vi.fn(async ({ data }) => {
        const row = {
          id: data.id,
          sourceFingerprint: data.sourceFingerprint,
          kind: data.kind,
          payload: data.payload,
          provider: data.provider,
          modelVersion: data.modelVersion,
          promptVersion: data.promptVersion ?? null,
          humanConfirmationStatus: data.humanConfirmationStatus,
          createdAt: data.createdAt
        };
        rows.push(row);
        return row;
      }),
      findFirst: vi.fn(async ({ where, orderBy }) => {
        const matches = rows
          .filter((row) => row.sourceFingerprint === where.sourceFingerprint)
          .filter((row) => (where.kind ? row.kind === where.kind : true))
          .sort((left, right) => {
            if (orderBy?.[0]?.createdAt === "desc") {
              return right.createdAt.getTime() - left.createdAt.getTime();
            }
            return left.createdAt.getTime() - right.createdAt.getTime();
          });

        return matches[0] ?? null;
      }),
      findMany: vi.fn(async ({ where }) =>
        rows.filter((row) => row.sourceFingerprint === where.sourceFingerprint)
      )
    },
    $disconnect: vi.fn()
  };
}

describe("AiEvidenceStore Prisma persistence", () => {
  it("persists provider, model version, prompt version, payload, and pending confirmation status through Prisma", async () => {
    process.env.AI_EVIDENCE_STORAGE = "prisma";
    const prisma = createPrismaMock();
    const store = new AiEvidenceStore(prisma as never);

    const record: AiEvidenceRecord<{ score: number }> = {
      id: "evidence-001",
      sourceFingerprint: "lead-001",
      kind: "scoring",
      payload: { score: 91 },
      provider: "rules-engine",
      modelVersion: "scoring-rules-v1",
      promptVersion: "not-applicable",
      humanConfirmationStatus: "pending_confirmation",
      createdAt: "2026-05-07T00:00:00.000Z"
    };

    const persisted = await store.write(record);
    const latest = await store.latestByFingerprint("lead-001", "scoring");

    expect(prisma.aiEvidence.create).toHaveBeenCalledTimes(1);
    expect(prisma.aiEvidence.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        provider: "rules-engine",
        modelVersion: "scoring-rules-v1",
        promptVersion: "not-applicable",
        humanConfirmationStatus: "PENDING_CONFIRMATION"
      })
    });
    expect(persisted.provider).toBe("rules-engine");
    expect(latest?.provider).toBe("rules-engine");
    expect(latest?.humanConfirmationStatus).toBe("pending_confirmation");
  });

  it("does not silently downgrade forced Prisma persistence to memory on write failure", async () => {
    process.env.AI_EVIDENCE_STORAGE = "prisma";
    const prisma = createPrismaMock();
    prisma.aiEvidence.create.mockRejectedValueOnce(new Error("database unavailable"));
    const store = new AiEvidenceStore(prisma as never);

    await expect(
      store.write({
        id: "evidence-002",
        sourceFingerprint: "lead-002",
        kind: "enrichment",
        payload: { industry: "IT Services" },
        provider: "openai",
        modelVersion: "gpt-test",
        promptVersion: "lead-enrichment-v1",
        humanConfirmationStatus: "confirmed",
        createdAt: "2026-05-07T00:00:00.000Z"
      })
    ).rejects.toThrow("database unavailable");
  });
});
