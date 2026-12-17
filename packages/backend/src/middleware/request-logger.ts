/**
 * Request Logging Middleware for Hono
 * Logs incoming requests and responses with timing
 */

import { createMiddleware } from "hono/factory";
import { env } from "../config/env";

export const requestLogger = createMiddleware(async (c, next) => {
  const start = Date.now();
  const requestId = c.get("requestId") ?? crypto.randomUUID();
  const method = c.req.method;
  const path = c.req.path;
  const ip = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const userAgent = c.req.header("user-agent") ?? "unknown";

  // Log incoming request
  if (env.LOG_LEVEL === "debug") {
    console.log(`[${requestId}] → ${method} ${path} from ${ip}`);
  }

  try {
    await next();
  } finally {
    const duration = Date.now() - start;
    const status = c.res.status;

    // Log response
    const logLevel = status >= 400 ? "warn" : "info";
    const logFn = logLevel === "warn" ? console.warn : console.log;

    if (env.LOG_LEVEL === "debug" || (env.LOG_LEVEL === "info" && status >= 400) || env.LOG_LEVEL === "warn") {
      logFn(`[${requestId}] ← ${method} ${path} ${status} ${duration}ms`);
    }

    // Log slow requests
    if (duration > 1000) {
      console.warn(`[${requestId}] ⚠ Slow request: ${method} ${path} took ${duration}ms`);
    }

    // Log usage for analytics (async, don't await)
    logUsage({
      requestId,
      method,
      path,
      status,
      duration,
      ip,
      userAgent,
    }).catch(console.error);
  }
});

interface UsageLogData {
  requestId: string;
  method: string;
  path: string;
  status: number;
  duration: number;
  ip: string;
  userAgent: string;
}

async function logUsage(data: UsageLogData): Promise<void> {
  // In production, this would go to a message queue (BullMQ) for async processing
  // For now, we'll just log to console in development
  if (env.NODE_ENV === "development") {
    console.debug("Usage:", data);
  }
}

// Structured logging helper
export function createLogger(context: string) {
  const levels = ["debug", "info", "warn", "error"] as const;
  const currentLevelIndex = levels.indexOf(env.LOG_LEVEL);

  return {
    debug: (...args: unknown[]) => {
      if (currentLevelIndex <= 0) console.debug(`[${context}]`, ...args);
    },
    info: (...args: unknown[]) => {
      if (currentLevelIndex <= 1) console.info(`[${context}]`, ...args);
    },
    warn: (...args: unknown[]) => {
      if (currentLevelIndex <= 2) console.warn(`[${context}]`, ...args);
    },
    error: (...args: unknown[]) => {
      if (currentLevelIndex <= 3) console.error(`[${context}]`, ...args);
    },
  };
}