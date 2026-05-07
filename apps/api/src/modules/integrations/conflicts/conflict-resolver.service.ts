import { Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type {
  ConflictQueueRecord,
  ConflictResolutionRecord,
  QueueConflictInput
} from "./conflict-queue.entity.js";

@Injectable()
export class ConflictResolverService {
  private readonly conflicts = new Map<string, ConflictQueueRecord>();

  queueConflict(input: QueueConflictInput) {
    const conflict: ConflictQueueRecord = {
      id: randomUUID(),
      detectedAt: new Date().toISOString(),
      status: "OPEN",
      ...input
    };

    this.conflicts.set(conflict.id, conflict);
    return this.cloneConflict(conflict);
  }

  getConflict(id: string) {
    const conflict = this.conflicts.get(id);
    if (!conflict) {
      throw new NotFoundException(`Conflict ${id} not found`);
    }

    return this.cloneConflict(conflict);
  }

  listConflicts() {
    return Array.from(this.conflicts.values())
      .sort((left, right) => left.detectedAt.localeCompare(right.detectedAt))
      .map((conflict) => this.cloneConflict(conflict));
  }

  markResolved(id: string, resolution: ConflictResolutionRecord) {
    const conflict = this.conflicts.get(id);
    if (!conflict) {
      throw new NotFoundException(`Conflict ${id} not found`);
    }

    conflict.status = "RESOLVED";
    conflict.arbiter = resolution.arbiter;
    conflict.arbiterAt = resolution.arbiterAt ?? new Date().toISOString();
    conflict.finalWriteValue = resolution.finalWriteValue;

    return this.cloneConflict(conflict);
  }

  private cloneConflict(conflict: ConflictQueueRecord): ConflictQueueRecord {
    return {
      ...conflict
    };
  }
}
