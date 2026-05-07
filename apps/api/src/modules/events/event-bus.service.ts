import { Injectable, Logger } from "@nestjs/common";
import type { DomainEventEnvelope, DomainEventName, DomainEventPayloadMap } from "./domain-events.js";
import { createDomainEvent } from "./domain-events.js";

type DomainEventHandler<TName extends DomainEventName> = (
  event: DomainEventEnvelope<TName>
) => Promise<void> | void;

@Injectable()
export class EventBusService {
  private readonly logger = new Logger(EventBusService.name);
  private readonly subscribers = new Map<DomainEventName, Set<DomainEventHandler<DomainEventName>>>();
  private readonly events: DomainEventEnvelope[] = [];

  publish<TName extends DomainEventName>(
    name: TName,
    payload: DomainEventPayloadMap[TName],
    options?: {
      occurredAt?: string;
      correlationId?: string;
      causationId?: string;
      retryCount?: number;
    }
  ) {
    const event = createDomainEvent(name, payload, options);
    return this.publishEvent(event);
  }

  publishEvent<TName extends DomainEventName>(event: DomainEventEnvelope<TName>) {
    this.events.push(event);
    void this.dispatch(event);

    return event;
  }

  subscribe<TName extends DomainEventName>(name: TName, handler: DomainEventHandler<TName>) {
    const handlers = this.subscribers.get(name) ?? new Set<DomainEventHandler<DomainEventName>>();
    handlers.add(handler as DomainEventHandler<DomainEventName>);
    this.subscribers.set(name, handlers);

    return () => {
      handlers.delete(handler as DomainEventHandler<DomainEventName>);
      if (handlers.size === 0) {
        this.subscribers.delete(name);
      }
    };
  }

  listEvents() {
    return [...this.events];
  }

  private async dispatch<TName extends DomainEventName>(event: DomainEventEnvelope<TName>) {
    const handlers = this.subscribers.get(event.name);
    if (!handlers || handlers.size === 0) {
      return;
    }

    for (const handler of handlers) {
      try {
        await handler(event);
      } catch (error) {
        this.logger.error(
          `Unhandled subscriber failure for ${event.name}:${event.idempotencyKey}`,
          error instanceof Error ? error.stack : undefined
        );
      }
    }
  }
}
