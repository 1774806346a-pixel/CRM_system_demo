import { Inject, Injectable, OnModuleDestroy, Optional } from "@nestjs/common";
import {
  AiEvidenceKind as PrismaAiEvidenceKind,
  AiHumanConfirmationStatus as PrismaHumanConfirmationStatus,
  Prisma,
  PrismaClient
} from "@prisma/client";
import { AiPrismaService } from "./ai-prisma.service.js";

export interface AiEvidenceRecord<T> {
  id: string;
  sourceFingerprint: string;
  kind: "enrichment" | "scoring";
  payload: T;
  provider: string;
  modelVersion: string;
  promptVersion?: string | null;
  humanConfirmationStatus: "pending_confirmation" | "confirmed" | "overridden";
  createdAt: string;
}

@Injectable()
export class AiEvidenceStore implements OnModuleDestroy {
  private static readonly inMemoryRecords: AiEvidenceRecord<unknown>[] = [];
  private readonly prisma: PrismaClient;
  private readonly ownsPrismaClient: boolean;
  private useInMemoryStore: boolean;
  private readonly allowMemoryFallback: boolean;

  constructor(@Optional() @Inject(AiPrismaService) prisma?: AiPrismaService) {
    this.prisma = prisma ?? new PrismaClient();
    this.ownsPrismaClient = prisma == null;
    const configuredStorage = process.env.AI_EVIDENCE_STORAGE;
    this.useInMemoryStore =
      configuredStorage === "memory" || (configuredStorage !== "prisma" && process.env.NODE_ENV === "test");
    this.allowMemoryFallback = this.useInMemoryStore;
  }

  private toPrismaKind(kind: AiEvidenceRecord<unknown>["kind"]) {
    return kind === "enrichment" ? PrismaAiEvidenceKind.ENRICHMENT : PrismaAiEvidenceKind.SCORING;
  }

  private fromPrismaKind(kind: PrismaAiEvidenceKind): AiEvidenceRecord<unknown>["kind"] {
    return kind === PrismaAiEvidenceKind.ENRICHMENT ? "enrichment" : "scoring";
  }

  private toPrismaHumanConfirmationStatus(status: AiEvidenceRecord<unknown>["humanConfirmationStatus"]) {
    switch (status) {
      case "confirmed":
        return PrismaHumanConfirmationStatus.CONFIRMED;
      case "overridden":
        return PrismaHumanConfirmationStatus.OVERRIDDEN;
      case "pending_confirmation":
      default:
        return "PENDING_CONFIRMATION";
    }
  }

  private fromPrismaHumanConfirmationStatus(
    status: PrismaHumanConfirmationStatus | "PENDING_CONFIRMATION" | "PENDING_REVIEW"
  ): AiEvidenceRecord<unknown>["humanConfirmationStatus"] {
    switch (status) {
      case PrismaHumanConfirmationStatus.CONFIRMED:
        return "confirmed";
      case PrismaHumanConfirmationStatus.OVERRIDDEN:
        return "overridden";
      case "PENDING_CONFIRMATION":
      case "PENDING_REVIEW":
      default:
        return "pending_confirmation";
    }
  }

  private mapToRecord(row: {
    id: string;
    sourceFingerprint: string;
    kind: PrismaAiEvidenceKind;
    payload: Prisma.JsonValue;
    provider: string;
    modelVersion: string;
    promptVersion: string | null;
    humanConfirmationStatus: PrismaHumanConfirmationStatus;
    createdAt: Date;
  }): AiEvidenceRecord<unknown> {
    return {
      id: row.id,
      sourceFingerprint: row.sourceFingerprint,
      kind: this.fromPrismaKind(row.kind),
      payload: row.payload,
      provider: row.provider,
      modelVersion: row.modelVersion,
      promptVersion: row.promptVersion,
      humanConfirmationStatus: this.fromPrismaHumanConfirmationStatus(row.humanConfirmationStatus),
      createdAt: row.createdAt.toISOString()
    };
  }

  async write<T>(record: AiEvidenceRecord<T>) {
    if (this.useInMemoryStore) {
      AiEvidenceStore.inMemoryRecords.push(record as AiEvidenceRecord<unknown>);
      return record;
    }

    const row = await this.prisma.aiEvidence.create({
      data: {
        id: record.id,
        sourceFingerprint: record.sourceFingerprint,
        kind: this.toPrismaKind(record.kind),
        payload: record.payload as Prisma.InputJsonValue,
        provider: record.provider,
        modelVersion: record.modelVersion,
        promptVersion: record.promptVersion ?? null,
        humanConfirmationStatus: this.toPrismaHumanConfirmationStatus(record.humanConfirmationStatus),
        createdAt: new Date(record.createdAt)
      }
    }).catch((error) => {
      if (!this.allowMemoryFallback) {
        throw error;
      }
      this.useInMemoryStore = true;
      AiEvidenceStore.inMemoryRecords.push(record as AiEvidenceRecord<unknown>);
      return null;
    });

    return row ? (this.mapToRecord(row) as AiEvidenceRecord<T>) : record;
  }

  async listByFingerprint(sourceFingerprint: string): Promise<AiEvidenceRecord<unknown>[]> {
    if (this.useInMemoryStore) {
      return AiEvidenceStore.inMemoryRecords
        .filter((record) => record.sourceFingerprint === sourceFingerprint)
        .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
    }

    const rows = await this.prisma.aiEvidence.findMany({
      where: { sourceFingerprint },
      orderBy: { createdAt: "asc" }
    }).catch((error) => {
      if (!this.allowMemoryFallback) {
        throw error;
      }
      this.useInMemoryStore = true;
      return [];
    });

    if (this.useInMemoryStore) {
      return this.listByFingerprint(sourceFingerprint);
    }

    return rows.map((row) => this.mapToRecord(row));
  }

  async latestByFingerprint(
    sourceFingerprint: string,
    kind?: "enrichment" | "scoring"
  ): Promise<AiEvidenceRecord<unknown> | null> {
    if (this.useInMemoryStore) {
      const matches = AiEvidenceStore.inMemoryRecords
        .filter((record) => record.sourceFingerprint === sourceFingerprint && (kind ? record.kind === kind : true))
        .sort((left, right) => {
          const createdAtDelta = right.createdAt.localeCompare(left.createdAt);
          if (createdAtDelta !== 0) {
            return createdAtDelta;
          }

          return right.id.localeCompare(left.id);
        });
      return matches[0] ?? null;
    }

    const row = await this.prisma.aiEvidence.findFirst({
      where: {
        sourceFingerprint,
        kind: kind ? this.toPrismaKind(kind) : undefined
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }]
    }).catch((error) => {
      if (!this.allowMemoryFallback) {
        throw error;
      }
      this.useInMemoryStore = true;
      return null;
    });

    if (this.useInMemoryStore) {
      return this.latestByFingerprint(sourceFingerprint, kind);
    }

    return row ? this.mapToRecord(row) : null;
  }

  async onModuleDestroy() {
    if (!this.ownsPrismaClient) {
      return;
    }
    await this.prisma.$disconnect();
  }

  async dispose() {
    await this.onModuleDestroy();
  }
}
