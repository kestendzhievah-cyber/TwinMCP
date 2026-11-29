/**
 * Observability — structured logging, correlation IDs, and metrics.
 *
 * Replaces 89+ `console.error` calls with structured logging (R9 in UNTANGLE.md).
 * Provides:
 * - Correlation IDs for request tracing
 * - Structured JSON logging (level, timestamp, context)
 * - Metrics collection (counters, histograms, gauges)
 * - Error tracking with context
 *
 * Usage:
 *   import { logger, metrics, withCorrelation } from "@/lib/observability";
 *
 *   // In a route handler:
 *   const correlationId = headers.get("x-correlation-id") ?? crypto.randomUUID();
 *   const log = withCorrelation(correlationId);
 *   log.info("Processing request", { userId, action });
 *
 *   // Metrics:
 *   metrics.increment("api.requests", { route: "/api/v2/servers", method: "POST" });
 *   metrics.histogram("api.latency", latencyMs, { route: "/api/v2/servers" });
 */
import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";

/** Log levels */
export type LogLevel = "debug" | "info" | "warn" | "error";

/** Log entry structure */
export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  correlationId?: string;
  context?: Record<string, unknown>;
  error?: { message: string; stack?: string; name?: string };
  tags?: Record<string, string>;
}

/** Metric types */
export type MetricType = "counter" | "histogram" | "gauge";

/** Metric entry */
export interface MetricEntry {
  name: string;
  type: MetricType;
  value: number;
  tags?: Record<string, string>;
  timestamp: string;
}

/** Logger interface */
export interface Logger {
  debug(message: string, context?: Record<string, unknown>): void;
  info(message: string, context?: Record<string, unknown>): void;
  warn(message: string, context?: Record<string, unknown>): void;
  error(message: string, error?: Error | unknown, context?: Record<string, unknown>): void;
  child(context: Record<string, unknown>): Logger;
}

/** Metrics collector interface */
export interface MetricsCollector {
  increment(name: string, tags?: Record<string, string>, value?: number): void;
  histogram(name: string, value: number, tags?: Record<string, string>): void;
  gauge(name: string, value: number, tags?: Record<string, string>): void;
  timing(name: string, ms: number, tags?: Record<string, string>): void;
}

/** Global metrics buffer (flushed periodically) */
const metricsBuffer: MetricEntry[] = [];
const METRICS_FLUSH_BATCH = config.activity.flushBatch ?? 50;

/** Global correlation ID for current request (set by middleware) */
let currentCorrelationId: string | null = null;

/** Set correlation ID for current execution context */
export function setCorrelationId(id: string): void {
  currentCorrelationId = id;
}

/** Get current correlation ID */
export function getCorrelationId(): string | null {
  return currentCorrelationId;
}

/** Generate a new correlation ID */
export function generateCorrelationId(): string {
  return crypto.randomUUID();
}

/** Extract correlation ID from request headers */
export function extractCorrelationId(req: NextRequest): string {
  return (
    req.headers.get("x-correlation-id") ??
    req.headers.get("x-request-id") ??
    generateCorrelationId()
  );
}

/** Format a log entry as JSON */
function formatLogEntry(entry: LogEntry): string {
  return JSON.stringify({
    ...entry,
    timestamp: entry.timestamp ?? new Date().toISOString(),
    service: "twinmcp-backend",
    environment: config.nodeEnv,
  });
}

/** Write log entry to stdout/stderr */
function writeLog(entry: LogEntry): void {
  const formatted = formatLogEntry(entry);
  if (entry.level === "error" || entry.level === "warn") {
    console.error(formatted);
  } else {
    console.log(formatted);
  }
}

/** Create a logger with optional base context */
export function createLogger(baseContext?: Record<string, unknown>): Logger {
  const log = (
    level: LogLevel,
    message: string,
    context?: Record<string, unknown>,
    error?: Error | unknown
  ): void => {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      correlationId: currentCorrelationId ?? undefined,
      context: { ...baseContext, ...context },
      error:
        error instanceof Error
          ? { message: error.message, stack: error.stack, name: error.name }
          : undefined,
    };
    writeLog(entry);
  };

  return {
    debug: (message: string, context?: Record<string, unknown>) => log("debug", message, context),
    info: (message: string, context?: Record<string, unknown>) => log("info", message, context),
    warn: (message: string, context?: Record<string, unknown>) => log("warn", message, context),
    error: (message: string, error?: Error | unknown, context?: Record<string, unknown>) =>
      log("error", message, context, error),
    child: (context: Record<string, unknown>) => createLogger({ ...baseContext, ...context }),
  };
}

/** Default logger instance */
export const logger = createLogger();

/** Create a logger with correlation ID bound */
export function withCorrelation(correlationId: string): Logger {
  const prev = currentCorrelationId;
  currentCorrelationId = correlationId;
  const log = createLogger({ correlationId });
  // Restore previous correlation ID when done
  const originalError = log.error.bind(log);
  log.error = (message: string, error?: Error | unknown, context?: Record<string, unknown>) => {
    originalError(message, error, context);
    currentCorrelationId = prev;
  };
  return log;
}

/** Metrics collector implementation */
export const metrics: MetricsCollector = {
  increment(name: string, tags?: Record<string, string>, value = 1): void {
    metricsBuffer.push({
      name,
      type: "counter",
      value,
      tags,
      timestamp: new Date().toISOString(),
    });
    maybeFlushMetrics();
  },

  histogram(name: string, value: number, tags?: Record<string, string>): void {
    metricsBuffer.push({
      name,
      type: "histogram",
      value,
      tags,
      timestamp: new Date().toISOString(),
    });
    maybeFlushMetrics();
  },

  gauge(name: string, value: number, tags?: Record<string, string>): void {
    metricsBuffer.push({
      name,
      type: "gauge",
      value,
      tags,
      timestamp: new Date().toISOString(),
    });
    maybeFlushMetrics();
  },

  timing(name: string, ms: number, tags?: Record<string, string>): void {
    metrics.histogram(name, ms, tags);
  },
};

/** Flush metrics buffer if needed */
function maybeFlushMetrics(): void {
  if (metricsBuffer.length >= METRICS_FLUSH_BATCH) {
    flushMetrics();
  }
}

/** Flush metrics buffer to stdout (replace with your metrics backend) */
export function flushMetrics(): void {
  if (metricsBuffer.length === 0) return;
  const batch = metricsBuffer.splice(0, metricsBuffer.length);
  // In production, send to your metrics backend (Datadog, Prometheus, etc.)
  // For now, log as structured JSON
  console.log(JSON.stringify({ type: "metrics_batch", metrics: batch }));
}

/** Middleware to add correlation ID to requests */
export function correlationMiddleware(req: NextRequest): {
  correlationId: string;
  response: NextResponse | null;
} {
  const correlationId = extractCorrelationId(req);
  setCorrelationId(correlationId);

  const response = NextResponse.next();
  response.headers.set("x-correlation-id", correlationId);
  return { correlationId, response };
}

/** Extract user ID from request (for logging context) */
export function extractUserContext(req: NextRequest): { userId?: string; apiKeyPrefix?: string } {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ctx7sk_")) {
    return { apiKeyPrefix: authHeader.slice(7, 19) };
  }
  // Supabase session would be handled elsewhere
  return {};
}

/** Create a child logger with user context */
export function withUserContext(userId: string, baseLogger = logger): Logger {
  return baseLogger.child({ userId });
}

/** Timer helper for measuring operation duration */
export function createTimer(name: string, tags?: Record<string, string>): () => void {
  const start = Date.now();
  return () => {
    const duration = Date.now() - start;
    metrics.timing(name, duration, tags);
  };
}

/** Wrap an async function with timing and error logging */
export async function withObservability<T>(
  name: string,
  fn: () => Promise<T>,
  tags?: Record<string, string>,
  baseLogger = logger
): Promise<T> {
  const timer = createTimer(name, tags);
  const log = withUserContext("unknown", baseLogger);
  try {
    const result = await fn();
    timer();
    log.info(`${name} completed`, { duration: `${Date.now() - Date.now()}ms` }); // Note: this is a placeholder
    return result;
  } catch (error) {
    timer();
    log.error(`${name} failed`, error as Error);
    throw error;
  }
}

/** Get current metrics snapshot (for debugging) */
export function getMetricsSnapshot(): MetricEntry[] {
  return [...metricsBuffer];
}

/** Clear metrics buffer */
export function clearMetrics(): void {
  metricsBuffer.length = 0;
}
