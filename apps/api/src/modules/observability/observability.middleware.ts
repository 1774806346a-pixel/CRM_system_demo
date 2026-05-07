import { Inject, Injectable, NestMiddleware } from "@nestjs/common";
import { defaultMetricsRegistry, MetricsRegistry } from "./metrics.js";
import { StructuredLogger } from "./logger.js";
import { buildRequestTraceContext, runWithRequestTrace } from "./tracing.js";

interface HttpRequestLike {
  headers: Record<string, string | string[] | undefined>;
  method: string;
  url: string;
  originalUrl?: string;
  baseUrl?: string;
  route?: {
    path?: string;
  };
}

interface HttpResponseLike {
  statusCode: number;
  setHeader(name: string, value: string): void;
  once(event: "finish", listener: () => void): void;
}

type NextFunction = () => void;

function getRouteLabel(request: HttpRequestLike) {
  return request.route?.path ? normalizeRoutePattern(request.baseUrl, request.route.path) : request.originalUrl?.split("?")[0] ?? request.url;
}

function normalizeRoutePattern(baseUrl: string | undefined, routePath: string) {
  const prefix = baseUrl ?? "";
  const combined = `${prefix}${routePath}`.replace(/\/+/g, "/");
  return combined.startsWith("/") ? combined : `/${combined}`;
}

@Injectable()
export class ObservabilityMiddleware implements NestMiddleware {
  constructor(
    @Inject(MetricsRegistry) private readonly metrics: MetricsRegistry,
    @Inject(StructuredLogger) private readonly logger: StructuredLogger
  ) {}

  use(request: HttpRequestLike, response: HttpResponseLike, next: NextFunction) {
    const context = buildRequestTraceContext({
      headers: request.headers,
      method: request.method,
      url: request.originalUrl ?? request.url
    });

    response.setHeader("X-Request-Id", context.requestId);
    response.setHeader("X-Trace-Id", context.traceId);

    runWithRequestTrace(context, () => {
      const startedAt = context.startedAt;
      response.once("finish", () => {
        const latencyMs = Date.now() - startedAt;
        const route = request.route?.path ?? getRouteLabel(request);
        const labels = {
          method: request.method,
          route,
          status_code: String(response.statusCode)
        };

        this.metrics.incrementCounter("http_requests_total", labels);
        this.metrics.observeHistogram("http_request_latency_ms", latencyMs, labels);
        this.logger.info("http_request_completed", {
          method: request.method,
          route,
          statusCode: response.statusCode,
          latencyMs,
          requestId: context.requestId,
          traceId: context.traceId
        });
      });

      next();
    });
  }
}

export const observabilityMetrics = defaultMetricsRegistry;
