import { Inject, Injectable, Logger, Optional } from "@nestjs/common";
import type { DomainEventEnvelope, DomainEventName } from "../events/domain-events.js";
import { EventBusService } from "../events/event-bus.service.js";
import { MetricsRegistry } from "../observability/metrics.js";

export interface WorkflowQueueJobDefinition<TName extends DomainEventName> {
  jobName: string;
  eventName: TName;
  maxAttempts?: number;
  handler: (event: DomainEventEnvelope<TName>) => Promise<void> | void;
}

interface WorkflowQueueItem {
  jobName: string;
  event: DomainEventEnvelope;
  attempts: number;
  maxAttempts: number;
  queuedAt: string;
}

export interface WorkflowDeadLetterRecord {
  deadLetterId: string;
  jobName: string;
  event: DomainEventEnvelope;
  attempts: number;
  maxAttempts: number;
  failedAt: string;
  errorMessage: string;
}

@Injectable()
export class WorkflowQueueService {
  private readonly logger = new Logger(WorkflowQueueService.name);
  private readonly jobDefinitions = new Map<string, WorkflowQueueJobDefinition<DomainEventName>>();
  private readonly queue: WorkflowQueueItem[] = [];
  private readonly queuedKeys = new Set<string>();
  private readonly inflightKeys = new Set<string>();
  private readonly processedKeys = new Set<string>();
  private readonly attemptsByKey = new Map<string, number>();
  private readonly deadLetters = new Map<string, WorkflowDeadLetterRecord>();
  private idleWaiters: Array<() => void> = [];
  private draining = false;

  constructor(
    @Inject(EventBusService) private readonly eventBus: EventBusService,
    @Optional() @Inject(MetricsRegistry) private readonly metrics?: MetricsRegistry
  ) {}

  registerJob<TName extends DomainEventName>(definition: WorkflowQueueJobDefinition<TName>) {
    if (this.jobDefinitions.has(definition.jobName)) {
      return;
    }

    this.jobDefinitions.set(
      definition.jobName,
      definition as unknown as WorkflowQueueJobDefinition<DomainEventName>
    );
    this.eventBus.subscribe(definition.eventName, (event) => {
      this.enqueue(definition.jobName, event);
    });
  }

  async awaitIdle() {
    if (this.queue.length === 0 && this.inflightKeys.size === 0 && !this.draining) {
      return;
    }

    await new Promise<void>((resolve) => {
      this.idleWaiters.push(resolve);
    });
  }

  getAttemptsForKey(processedKey: string) {
    return this.attemptsByKey.get(processedKey) ?? 0;
  }

  listDeadLetters() {
    return Array.from(this.deadLetters.values());
  }

  getSnapshot() {
    return {
      queuedCount: this.queue.length,
      inflightCount: this.inflightKeys.size,
      processedKeys: Array.from(this.processedKeys.values()),
      deadLetterCount: this.deadLetters.size
    };
  }

  async replayDeadLetter(deadLetterId: string) {
    const record = this.deadLetters.get(deadLetterId);
    if (!record) {
      return false;
    }

    this.deadLetters.delete(deadLetterId);
    this.enqueue(record.jobName, record.event, true);
    return true;
  }

  private enqueue(jobName: string, event: DomainEventEnvelope, force = false) {
    const processedKey = this.buildProcessedKey(jobName, event.idempotencyKey);
    if (!force && (this.processedKeys.has(processedKey) || this.queuedKeys.has(processedKey) || this.inflightKeys.has(processedKey))) {
      return false;
    }

    const definition = this.jobDefinitions.get(jobName);
    if (!definition) {
      return false;
    }

    this.queue.push({
      jobName,
      event,
      attempts: 0,
      maxAttempts: definition.maxAttempts ?? 3,
      queuedAt: new Date().toISOString()
    });
    this.metrics?.incrementCounter("queue_jobs_enqueued_total", {
      jobName,
      eventName: event.name
    });
    this.metrics?.setGauge("queue_backlog", this.queue.length, { queue: "workflow" });
    this.queuedKeys.add(processedKey);
    this.scheduleDrain();
    return true;
  }

  private scheduleDrain() {
    if (this.draining) {
      return;
    }

    this.draining = true;
    queueMicrotask(() => {
      void this.drain();
    });
  }

  private async drain() {
    while (this.queue.length > 0) {
      const item = this.queue.shift()!;
      const definition = this.jobDefinitions.get(item.jobName);
      const processedKey = this.buildProcessedKey(item.jobName, item.event.idempotencyKey);

      this.queuedKeys.delete(processedKey);
      this.inflightKeys.add(processedKey);
      item.attempts += 1;
      this.attemptsByKey.set(processedKey, item.attempts);

      if (!definition) {
        this.inflightKeys.delete(processedKey);
        continue;
      }

      try {
        await definition.handler(item.event as never);
        this.processedKeys.add(processedKey);
        this.inflightKeys.delete(processedKey);
        this.metrics?.incrementCounter("queue_jobs_completed_total", {
          jobName: item.jobName,
          eventName: item.event.name
        });
        this.metrics?.observeHistogram("queue_job_latency_ms", Date.now() - Date.parse(item.queuedAt), {
          jobName: item.jobName,
          eventName: item.event.name
        });
      } catch (error) {
        this.logger.warn(
          `Job ${item.jobName} failed for ${item.event.name}:${item.event.idempotencyKey} on attempt ${item.attempts}`,
          error instanceof Error ? error.stack : undefined
        );
        this.metrics?.incrementCounter("queue_jobs_failed_total", {
          jobName: item.jobName,
          eventName: item.event.name
        });
        this.inflightKeys.delete(processedKey);

        if (item.attempts < item.maxAttempts) {
          this.queue.push(item);
          this.queuedKeys.add(processedKey);
          this.metrics?.setGauge("queue_backlog", this.queue.length, { queue: "workflow" });
          continue;
        }

        const deadLetterId = `${processedKey}:${item.attempts}`;
        this.deadLetters.set(deadLetterId, {
          deadLetterId,
          jobName: item.jobName,
          event: item.event,
          attempts: item.attempts,
          maxAttempts: item.maxAttempts,
          failedAt: new Date().toISOString(),
          errorMessage: error instanceof Error ? error.message : "unknown_error"
        });
        this.metrics?.incrementCounter("queue_dead_letters_total", {
          jobName: item.jobName,
          eventName: item.event.name
        });
      }

      this.metrics?.setGauge("queue_backlog", this.queue.length, { queue: "workflow" });
      this.metrics?.setGauge("queue_inflight", this.inflightKeys.size, { queue: "workflow" });
    }

    this.draining = false;

    if (this.queue.length > 0) {
      this.scheduleDrain();
      return;
    }

    if (this.inflightKeys.size === 0) {
      this.flushIdleWaiters();
    }
  }

  private flushIdleWaiters() {
    const waiters = this.idleWaiters;
    this.idleWaiters = [];
    this.metrics?.setGauge("queue_backlog", this.queue.length, { queue: "workflow" });
    this.metrics?.setGauge("queue_inflight", this.inflightKeys.size, { queue: "workflow" });
    for (const waiter of waiters) {
      waiter();
    }
  }

  private buildProcessedKey(jobName: string, eventIdempotencyKey: string) {
    return `${jobName}:${eventIdempotencyKey}`;
  }
}
