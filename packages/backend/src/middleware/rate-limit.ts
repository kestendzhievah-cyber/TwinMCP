/**
 * Rate Limiting Middleware for Hono
 * Enforces per-user rate limits based on tier
 * Supports circuit breaker, fail-closed/fail-open modes
 */

import { createMiddleware } from "hono/factory";
import { env, rateLimitConfig } from "../config/env";
import { rateLimitCheck, rateLimitConfig as redisRateLimitConfig } from "../lib/cache/redis";
import { getAuthContext } from "./auth";
import { RateLimitError } from "@twinmcp/core/errors";

export const rateLimitMiddleware = createMiddleware(async (c, next) => {
  // Skip if disabled
  if (!rateLimitConfig.enabled) {
    await next();
    return;
  }

  // Get auth context (set by authMiddleware)
  const auth = c.get("auth");
  if (!auth) {
    // No auth context - this shouldn't happen if authMiddleware runs first
    await next();
    return;
  }

  const key = `user:${auth.userId}`;
  const limit = auth.rateLimit.limit;

  try {
    const result = await rateLimitCheck(key, limit, rateLimitConfig.windowMs);

    // Set rate limit headers
    c.res.headers.set("X-RateLimit-Limit", result.limit.toString());
    c.res.headers.set("X-RateLimit-Remaining", result.remaining.toString());
    c.res.headers.set("X-RateLimit-Reset", result.reset.toString());

    if (!result.allowed) {
      c.res.headers.set("Retry-After", (result.retryAfter ?? 60).toString());
      throw new RateLimitError(
        `Rate limit exceeded. Limit: ${limit} requests per hour.`,
        {
          limit: result.limit,
          remaining: result.remaining,
          reset: result.reset,
          tier: auth.tier,
        }
      );
    }

    await next();
  } catch (error) {
    if (error instanceof RateLimitError) {
      throw error;
    }
    // Log error but don't block request on rate limiter failure
    console.error("Rate limit check failed:", error);
    await next();
  }
});

// Per-endpoint rate limiting (stricter limits for expensive operations)
export function createEndpointRateLimit(options: {
  limit: number;
  windowMs?: number;
  keyPrefix?: string;
}) {
  const { limit, windowMs = 60000, keyPrefix = "endpoint" } = options;

  return createMiddleware(async (c, next) => {
    const auth = c.get("auth");
    if (!auth) {
      await next();
      return;
    }

    const endpoint = c.req.path;
    const key = `${keyPrefix}:${auth.userId}:${endpoint}`;

    try {
      const result = await rateLimitCheck(key, limit, windowMs);

      c.res.headers.set("X-RateLimit-Limit", result.limit.toString());
      c.res.headers.set("X-RateLimit-Remaining", result.remaining.toString());
      c.res.headers.set("X-RateLimit-Reset", result.reset.toString());

      if (!result.allowed) {
        c.res.headers.set("Retry-After", (result.retryAfter ?? 60).toString());
        throw new RateLimitError(
          `Endpoint rate limit exceeded. Limit: ${limit} requests per minute.`,
          {
            limit: result.limit,
            remaining: result.remaining,
            reset: result.reset,
            tier: auth.tier,
          }
        );
      }

      await next();
    } catch (error) {
      if (error instanceof RateLimitError) {
        throw error;
      }
      console.error("Endpoint rate limit check failed:", error);
      await next();
    }
  });
}

// Predefined stricter rate limits for expensive operations
export const strictRateLimit = createEndpointRateLimit({
  limit: 10,
  windowMs: 60000, // 10 requests per minute
  keyPrefix: "strict",
});

export const searchRateLimit = createEndpointRateLimit({
  limit: 30,
  windowMs: 60000, // 30 searches per minute
  keyPrefix: "search",
});

export const contextRateLimit = createEndpointRateLimit({
  limit: 20,
  windowMs: 60000, // 20 context requests per minute
  keyPrefix: "context",
});

// Export circuit breaker state for monitoring
export function getRateLimitCircuitBreakerState() {
  // Import dynamically to avoid circular dependency
  const { rateLimitCircuitBreaker } = require("../lib/cache/redis");
  return rateLimitCircuitBreaker.getState();
}

// Export cache circuit breaker state for monitoring
export function getCacheCircuitBreakerState() {
  const { cacheCircuitBreaker } = require("../lib/cache/redis");
  return cacheCircuitBreaker.getState();
}

// Health check endpoint helper
export async function checkRateLimitHealth() {
  const { checkRedisHealth, rateLimitCircuitBreaker, cacheCircuitBreaker } = require("../lib/cache/redis");

  const [redisHealth, rateLimitState, cacheState] = await Promise.all([
    checkRedisHealth(),
    Promise.resolve(getRateLimitCircuitBreakerState()),
    Promise.resolve(getCacheCircuitBreakerState()),
  ]);

  return {
    redis: redisHealth,
    rateLimiter: rateLimitState,
    cache: cacheState,
    timestamp: Date.now(),
  };
}