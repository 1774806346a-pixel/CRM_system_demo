import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { LeadService } from "../lead/lead.service.js";
import { SqlReviewService } from "../sql-review/sql-review.service.js";

type StepKind = "initial-touch" | "reminder" | "follow-up" | "manual";
type StepStatus = "pending" | "paused" | "sent" | "replied" | "booked";
type SequenceStatus = "active" | "paused" | "completed";

interface SequenceStep {
  id: string;
  kind: StepKind;
  dueAt: string;
  status: StepStatus;
  content: string;
  sentAt?: string;
}

interface SequenceRecord {
  id: string;
  leadId?: string;
  sqlId?: string;
  status: SequenceStatus;
  currentStep: number;
  steps: SequenceStep[];
  updatedAt: string;
}

interface ScheduledJob {
  id: string;
  sequenceId: string;
  stepId: string;
  runAt: string;
  queueName: string;
  status: "scheduled" | "paused" | "sent";
}

@Injectable()
export class NurtureOrchestratorService {
  private readonly sequences = new Map<string, SequenceRecord>();
  private readonly sentTaskIds = new Set<string>();
  private readonly scheduledJobs = new Map<string, ScheduledJob[]>();

  constructor(
    @Inject(LeadService) private readonly leadService: LeadService,
    @Inject(SqlReviewService) private readonly sqlReviewService: SqlReviewService
  ) {}

  startSequence(input: { leadId?: string; sqlId?: string; assignedTo: string }) {
    const now = Date.now();
    const sequence: SequenceRecord = {
      id: randomUUID(),
      leadId: input.leadId,
      sqlId: input.sqlId,
      status: "active",
      currentStep: 0,
      updatedAt: new Date().toISOString(),
      steps: [
        {
          id: randomUUID(),
          kind: "initial-touch",
          dueAt: new Date(now).toISOString(),
          status: "pending",
          content: `Intro outreach for ${input.assignedTo}`
        },
        {
          id: randomUUID(),
          kind: "reminder",
          dueAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
          status: "pending",
          content: "Reminder outreach"
        },
        {
          id: randomUUID(),
          kind: "follow-up",
          dueAt: new Date(now + 3 * 24 * 60 * 60 * 1000).toISOString(),
          status: "pending",
          content: "Follow-up outreach"
        }
      ]
    };

    this.sequences.set(sequence.id, sequence);
    this.scheduledJobs.set(
      sequence.id,
      sequence.steps.map((step) => ({
        id: randomUUID(),
        sequenceId: sequence.id,
        stepId: step.id,
        runAt: step.dueAt,
        queueName: "outreach-dispatch",
        status: "scheduled"
      }))
    );

    return this.withQueue(sequence);
  }

  pauseSequence(sequenceId: string) {
    const sequence = this.getSequence(sequenceId);
    sequence.status = "paused";
    sequence.steps = sequence.steps.map((step) =>
      step.status === "pending" ? { ...step, status: "paused" } : step
    );
    this.scheduledJobs.set(
      sequence.id,
      (this.scheduledJobs.get(sequence.id) ?? []).map((job) => ({ ...job, status: "paused" }))
    );
    sequence.updatedAt = new Date().toISOString();
    return this.withQueue(sequence);
  }

  resumeSequence(sequenceId: string) {
    const sequence = this.getSequence(sequenceId);
    sequence.status = "active";
    sequence.steps = sequence.steps.map((step) =>
      step.status === "paused" ? { ...step, status: "pending" } : step
    );
    this.scheduledJobs.set(
      sequence.id,
      (this.scheduledJobs.get(sequence.id) ?? []).map((job) => ({
        ...job,
        status: job.status === "paused" ? "scheduled" : job.status
      }))
    );
    sequence.updatedAt = new Date().toISOString();
    return this.withQueue(sequence);
  }

  rescheduleStep(sequenceId: string, stepId: string, dueAt: string) {
    const sequence = this.getSequence(sequenceId);
    sequence.steps = sequence.steps.map((step) => (step.id === stepId ? { ...step, dueAt } : step));
    this.scheduledJobs.set(
      sequence.id,
      (this.scheduledJobs.get(sequence.id) ?? []).map((job) => (job.stepId === stepId ? { ...job, runAt: dueAt } : job))
    );
    sequence.updatedAt = new Date().toISOString();
    return this.withQueue(sequence);
  }

  insertManualStep(sequenceId: string, content: string, dueAt: string) {
    const sequence = this.getSequence(sequenceId);
    const manualStep: SequenceStep = {
      id: randomUUID(),
      kind: "manual",
      dueAt,
      status: sequence.status === "paused" ? "paused" : "pending",
      content
    };

    sequence.steps.splice(sequence.currentStep + 1, 0, manualStep);
    const jobs = this.scheduledJobs.get(sequence.id) ?? [];
    jobs.splice(sequence.currentStep + 1, 0, {
      id: randomUUID(),
      sequenceId: sequence.id,
      stepId: manualStep.id,
      runAt: dueAt,
      queueName: "outreach-dispatch",
      status: manualStep.status === "paused" ? "paused" : "scheduled"
    });
    this.scheduledJobs.set(sequence.id, jobs);
    sequence.updatedAt = new Date().toISOString();
    return manualStep;
  }

  recordDeliveryResult(
    sequenceId: string,
    stepId: string,
    result: "sent" | "opened" | "replied" | "booked"
  ) {
    const sequence = this.getSequence(sequenceId);
    const step = sequence.steps.find((candidate) => candidate.id === stepId);
    if (!step) {
      throw new NotFoundException(`Step ${stepId} not found`);
    }

    if (this.sentTaskIds.has(stepId) && result === "sent") {
      return {
        duplicateSuppressed: true,
        sequence
      };
    }

    if (result === "sent") {
      this.sentTaskIds.add(stepId);
      step.status = "sent";
      step.sentAt = new Date().toISOString();
      this.markJobStatus(sequence.id, stepId, "sent");
    }
    if (result === "opened") {
      step.status = "sent";
    }
    if (result === "replied") {
      step.status = "replied";
    }
    if (result === "booked") {
      step.status = "booked";
      sequence.status = "completed";
    }

    if (sequence.leadId) {
      this.leadService.markOutreachSignal(sequence.leadId, result);
    }
    if (sequence.sqlId) {
      this.sqlReviewService.attachOutreachSignal(sequence.sqlId, result);
    }

    sequence.currentStep = Math.min(sequence.currentStep + 1, sequence.steps.length - 1);
    sequence.updatedAt = new Date().toISOString();

    return {
      duplicateSuppressed: false,
      sequence: this.withQueue(sequence)
    };
  }

  getSequence(sequenceId: string) {
    const sequence = this.sequences.get(sequenceId);
    if (!sequence) {
      throw new NotFoundException(`Sequence ${sequenceId} not found`);
    }
    return this.withQueue(sequence);
  }

  private markJobStatus(sequenceId: string, stepId: string, status: ScheduledJob["status"]) {
    this.scheduledJobs.set(
      sequenceId,
      (this.scheduledJobs.get(sequenceId) ?? []).map((job) => (job.stepId === stepId ? { ...job, status } : job))
    );
  }

  private withQueue(sequence: SequenceRecord) {
    return {
      ...sequence,
      scheduledJobs: this.scheduledJobs.get(sequence.id) ?? []
    };
  }
}
