import { Injectable } from "@nestjs/common";
import { getRequestTraceContext } from "./tracing.js";

export type StructuredLogLevel = "debug" | "info" | "warn" | "error";

@Injectable()
export class StructuredLogger {
  log(level: StructuredLogLevel, message: string, attributes: Record<string, unknown> = {}) {
    const trace = getRequestTraceContext();
    const entry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      requestId: trace?.requestId,
      traceId: trace?.traceId,
      ...attributes
    };
    const serialized = JSON.stringify(entry);

    if (level === "error") {
      console.error(serialized);
      return;
    }

    if (level === "warn") {
      console.warn(serialized);
      return;
    }

    console.log(serialized);
  }

  info(message: string, attributes: Record<string, unknown> = {}) {
    this.log("info", message, attributes);
  }

  warn(message: string, attributes: Record<string, unknown> = {}) {
    this.log("warn", message, attributes);
  }

  error(message: string, attributes: Record<string, unknown> = {}) {
    this.log("error", message, attributes);
  }
}
