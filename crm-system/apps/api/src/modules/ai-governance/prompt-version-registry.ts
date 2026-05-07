export type PromptVersionStatus = "draft" | "active" | "retired" | "rolled_back";

export interface PromptVersionRecord {
  promptKey: string;
  version: string;
  body: string;
  changelog: string;
  createdBy: string;
  createdAt: Date;
  activatedAt?: Date;
  status: PromptVersionStatus;
}

export interface PromptRollbackRecord {
  promptKey: string;
  fromVersion: string;
  toVersion: string;
  requestedBy: string;
  reason: string;
  rolledBackAt: Date;
}

export class PromptVersionRegistry {
  private readonly versions = new Map<string, PromptVersionRecord[]>();
  private readonly rollbacks: PromptRollbackRecord[] = [];

  register(input: {
    promptKey: string;
    version: string;
    body: string;
    changelog: string;
    createdBy: string;
    activate?: boolean;
    createdAt?: Date;
  }): PromptVersionRecord {
    const existing = this.list(input.promptKey);
    if (existing.some((record) => record.version === input.version)) {
      throw new Error(`Prompt version already exists: ${input.promptKey}@${input.version}`);
    }

    const record: PromptVersionRecord = {
      promptKey: input.promptKey,
      version: input.version,
      body: input.body,
      changelog: input.changelog,
      createdBy: input.createdBy,
      createdAt: input.createdAt ?? new Date(),
      status: input.activate || existing.length === 0 ? "active" : "draft"
    };

    this.versions.set(input.promptKey, [...existing, record]);

    if (record.status === "active") {
      this.deactivateActiveVersion(input.promptKey, record.version, "retired");
      record.activatedAt = record.createdAt;
    }
    return { ...record };
  }

  activate(promptKey: string, version: string, activatedAt = new Date()): PromptVersionRecord {
    const target = this.findMutable(promptKey, version);
    this.deactivateActiveVersion(promptKey, version, "retired");
    target.status = "active";
    target.activatedAt = activatedAt;
    return { ...target };
  }

  rollback(input: {
    promptKey: string;
    targetVersion: string;
    requestedBy: string;
    reason: string;
    rolledBackAt?: Date;
  }): PromptRollbackRecord {
    const active = this.getActive(input.promptKey);
    if (!active) {
      throw new Error(`No active prompt version for ${input.promptKey}`);
    }

    const target = this.findMutable(input.promptKey, input.targetVersion);
    if (target.version === active.version) {
      throw new Error(`Target prompt version is already active: ${input.promptKey}@${input.targetVersion}`);
    }

    this.deactivateActiveVersion(input.promptKey, target.version, "rolled_back");
    target.status = "active";
    target.activatedAt = input.rolledBackAt ?? new Date();

    const rollback: PromptRollbackRecord = {
      promptKey: input.promptKey,
      fromVersion: active.version,
      toVersion: target.version,
      requestedBy: input.requestedBy,
      reason: input.reason,
      rolledBackAt: target.activatedAt
    };
    this.rollbacks.push(rollback);
    return { ...rollback };
  }

  getActive(promptKey: string): PromptVersionRecord | null {
    return this.list(promptKey).find((record) => record.status === "active") ?? null;
  }

  list(promptKey: string): PromptVersionRecord[] {
    return (this.versions.get(promptKey) ?? []).map((record) => ({ ...record }));
  }

  listRollbacks(promptKey?: string): PromptRollbackRecord[] {
    return this.rollbacks
      .filter((record) => (promptKey ? record.promptKey === promptKey : true))
      .map((record) => ({ ...record }));
  }

  private findMutable(promptKey: string, version: string): PromptVersionRecord {
    const target = this.versions.get(promptKey)?.find((record) => record.version === version);
    if (!target) {
      throw new Error(`Unknown prompt version: ${promptKey}@${version}`);
    }

    return target;
  }

  private deactivateActiveVersion(promptKey: string, exceptVersion: string, status: PromptVersionStatus) {
    for (const record of this.versions.get(promptKey) ?? []) {
      if (record.version !== exceptVersion && record.status === "active") {
        record.status = status;
      }
    }
  }
}
