import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";

export interface RequestTraceContext {
  requestId: string;
  traceId: string;
  method: string;
  route: string;
  startedAt: number;
}

const requestTraceStorage = new AsyncLocalStorage<RequestTraceContext>();

function firstHeaderValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

export function normalizeRoute(url: string | undefined) {
  const path = (url ?? "/").split("?")[0] ?? "/";
  return path.length === 0 ? "/" : path;
}

export function buildRequestTraceContext(input: {
  headers: Record<string, string | string[] | undefined>;
  method?: string;
  url?: string;
}) {
  const requestId = firstHeaderValue(input.headers["x-request-id"])?.trim() || randomUUID();
  const traceId = firstHeaderValue(input.headers["x-trace-id"])?.trim() || requestId;

  return {
    requestId,
    traceId,
    method: input.method ?? "UNKNOWN",
    route: normalizeRoute(input.url),
    startedAt: Date.now()
  };
}

export function runWithRequestTrace<T>(context: RequestTraceContext, callback: () => T) {
  return requestTraceStorage.run(context, callback);
}

export function getRequestTraceContext() {
  return requestTraceStorage.getStore();
}

export function getRequestId() {
  return getRequestTraceContext()?.requestId;
}
