import { Injectable } from "@nestjs/common";

export type MetricLabels = Record<string, string | number | boolean | null | undefined>;

interface HistogramRecord {
  labels: MetricLabels;
  values: number[];
}

function sanitizeMetricName(name: string) {
  return name.replace(/[^a-zA-Z0-9_:]/g, "_");
}

function normalizeLabels(labels: MetricLabels = {}) {
  return Object.fromEntries(
    Object.entries(labels)
      .filter(([, value]) => value !== undefined && value !== null)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, value]) => [key, String(value)])
  );
}

function labelKey(labels: MetricLabels = {}) {
  return JSON.stringify(normalizeLabels(labels));
}

function renderLabelSet(labels: MetricLabels = {}) {
  const normalized = normalizeLabels(labels);
  const entries = Object.entries(normalized);
  if (entries.length === 0) {
    return "";
  }

  const rendered = entries
    .map(([key, value]) => `${key}="${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`)
    .join(",");
  return `{${rendered}}`;
}

function percentile(values: number[], target: number) {
  if (values.length === 0) {
    return 0;
  }

  const sorted = [...values].sort((left, right) => left - right);
  const index = Math.min(sorted.length - 1, Math.ceil((target / 100) * sorted.length) - 1);
  return Math.round(sorted[index] * 100) / 100;
}

@Injectable()
export class MetricsRegistry {
  private readonly counters = new Map<string, { labels: MetricLabels; value: number }>();
  private readonly gauges = new Map<string, { labels: MetricLabels; value: number }>();
  private readonly histograms = new Map<string, HistogramRecord>();

  incrementCounter(name: string, labels: MetricLabels = {}, amount = 1) {
    const key = `${sanitizeMetricName(name)}:${labelKey(labels)}`;
    const current = this.counters.get(key);
    this.counters.set(key, {
      labels,
      value: (current?.value ?? 0) + amount
    });
  }

  setGauge(name: string, value: number, labels: MetricLabels = {}) {
    this.gauges.set(`${sanitizeMetricName(name)}:${labelKey(labels)}`, {
      labels,
      value
    });
  }

  observeHistogram(name: string, value: number, labels: MetricLabels = {}) {
    const key = `${sanitizeMetricName(name)}:${labelKey(labels)}`;
    const record = this.histograms.get(key) ?? { labels, values: [] };
    record.values.push(value);
    this.histograms.set(key, record);
  }

  getDashboardSummary() {
    const latencyValues = Array.from(this.histograms.entries())
      .filter(([key]) => key.startsWith("http_request_latency_ms:"))
      .flatMap(([, record]) => record.values);
    const requestCounters = Array.from(this.counters.entries()).filter(([key]) =>
      key.startsWith("http_requests_total:")
    );
    const totalRequests = requestCounters.reduce((total, [, record]) => total + record.value, 0);
    const failedRequests = requestCounters
      .filter(([, record]) => Number(record.labels.status_code ?? 0) >= 500)
      .reduce((total, [, record]) => total + record.value, 0);
    const latencySum = latencyValues.reduce((total, value) => total + value, 0);

    return {
      reliability: {
        totalRequests,
        failedRequests,
        errorRate: totalRequests === 0 ? 0 : failedRequests / totalRequests
      },
      latency: {
        averageMs: latencyValues.length === 0 ? 0 : Math.round((latencySum / latencyValues.length) * 100) / 100,
        p95Ms: percentile(latencyValues, 95)
      }
    };
  }

  renderPrometheus() {
    const lines: string[] = [];

    for (const [key, record] of Array.from(this.counters.entries()).sort()) {
      const name = key.split(":")[0]!;
      lines.push(`${name}${renderLabelSet(record.labels)} ${record.value}`);
    }

    for (const [key, record] of Array.from(this.gauges.entries()).sort()) {
      const name = key.split(":")[0]!;
      lines.push(`${name}${renderLabelSet(record.labels)} ${record.value}`);
    }

    for (const [key, record] of Array.from(this.histograms.entries()).sort()) {
      const name = key.split(":")[0]!;
      const labels = renderLabelSet(record.labels);
      const count = record.values.length;
      const sum = record.values.reduce((total, value) => total + value, 0);

      lines.push(`${name}_count${labels} ${count}`);
      lines.push(`${name}_sum${labels} ${Math.round(sum * 100) / 100}`);
      lines.push(`${name}_p95${labels} ${percentile(record.values, 95)}`);
    }

    return `${lines.join("\n")}\n`;
  }

  reset() {
    this.counters.clear();
    this.gauges.clear();
    this.histograms.clear();
  }
}

export const defaultMetricsRegistry = new MetricsRegistry();
