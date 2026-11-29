/**
 * Redis Client for Caching and Rate Limiting
 * Uses ioredis with connection pooling, HA support (Sentinel/Cluster), circuit breaker
 */

import Redis from "ioredis";
import { env } from "../../config/env";

// Global variable for singleton in development
const globalForRedis = globalThis as unknown as {
  redis: Redis | Redis.Cluster | Redis.Sentinel | undefined;
  redisSubscriber: Redis | Redis.Cluster | Redis.Sentinel | undefined;
};

/**
 * Redis client configuration with HA support
 * Supports: Single node, Redis Sentinel, Redis Cluster
 */
function createRedisClient(options: {
  urls: string | string[];
  role?: "master" | "slave";
  name?: string; // Sentinel master name
  options?: Redis.RedisOptions;
} = { urls: env.REDIS_URL }): Redis | Redis.Cluster | Redis.Sentinel {
  const { urls, role, name, options = {} } = options;

  const defaultOptions: Redis.RedisOptions = {
    maxRetriesPerRequest: 3,
    retryStrategy: (times: number) => {
      if (times > 10) return null; // Stop retrying after 10 attempts
      return Math.min(times * 100, 3000); // Exponential backoff up to 3s
    },
    lazyConnect: true,
    enableReadyCheck: true,
    family: 4, // IPv4
    ...options,
  };

  const urlArray = Array.isArray(urls) ? urls : [urls];

  // Redis Cluster mode (multiple URLs)
  if (urlArray.length > 1 && !name) {
    return new Redis.Cluster(urlArray.map(url => ({ url })), {
      ...defaultOptions,
      scaleReads: "slave",
      maxRedirections: 16,
    });
  }

  // Redis Sentinel mode (single URL + name for master)
  if (name && role) {
    return new Redis.Sentinel(urlArray, name, {
      ...defaultOptions,
      role,
      sentinelRetryStrategy: (times: number) => {
        if (times > 10) return null;
        return Math.min(times * 100, 3000);
      },
    });
  }

  // Single node (default)
  return new Redis(env.REDIS_URL, defaultOptions);
}

// Single node client (default)
export const redis =
  globalForRedis.redis ??
  createRedisClient({
    urls: env.REDIS_URL,
  });

export const redisSubscriber =
  globalForRedis.redisSubscriber ??
  createRedisClient({
    urls: env.REDIS_URL,
  });

// Sentinel/Cluster support (lazy initialization)
let _redisCluster: Redis.Cluster | undefined;
let _redisSentinel: Redis.Sentinel | undefined;

export function getRedisCluster(): Redis.Cluster {
  if (!_redisCluster) {
    const urls = env.REDIS_CLUSTER_URLS?.split(",").map(u => u.trim()) ?? [];
    if (urls.length < 2) {
      throw new Error("REDIS_CLUSTER_URLS must contain at least 2 URLs for cluster mode");
    }
    _redisCluster = createRedisClient({ urls });
  }
  return _redisCluster;
}

export function getRedisSentinel(masterName: string): Redis.Sentinel {
  if (!_redisSentinel) {
    const urls = env.REDIS_SENTINEL_URLS?.split(",").map(u => u.trim()) ?? [];
    if (urls.length === 0) {
      throw new Error("REDIS_SENTINEL_URLS must be set for sentinel mode");
    }
    _redisSentinel = createRedisClient({
      urls,
      name: masterName,
      role: "master",
    });
  }
  return _redisSentinel;
}

if (env.NODE_ENV !== "production") {
  globalForRedis.redis = redis;
  globalForRedis.redisSubscriber = redisSubscriber;
}

// Connection event handlers
redis.on("connect", () => console.log("📦 Redis connected"));
redis.on("error", (err) => console.error("❌ Redis error:", err));
redis.on("close", () => console.log("📦 Redis connection closed"));
redis.on("reconnecting", () => console.warn("📦 Redis reconnecting..."));

// Graceful shutdown
process.on("beforeExit", async () => {
  await redis.quit();
  await redisSubscriber.quit();
  if (_redisCluster) await _redisCluster.quit();
  if (_redisSentinel) await _redisSentinel.quit();
});

// ============================================================================
// Circuit Breaker for Redis operations
// ============================================================================

export type CircuitState = "closed" | "open" | "half-open";

export interface CircuitBreakerConfig {
  failureThreshold: number; // Number of failures before opening
  successThreshold: number; // Successes in half-open before closing
  timeout: number; // Time in ms before transitioning from open to half-open
}

export interface CircuitBreakerState {
  state: CircuitState;
  failures: number;
  successes: number;
  lastFailure: number;
  nextAttempt: number;
}

export class CircuitBreaker {
  private state: CircuitBreakerState = {
    state: "closed",
    failures: 0,
    successes: 0,
    lastFailure: 0,
    nextAttempt: 0,
  };

  constructor(private config: CircuitBreakerConfig = {
    failureThreshold: 5,
    successThreshold: 2,
    timeout: 30000,
  }) {}

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (!this.canExecute()) {
      throw new Error("Circuit breaker is open");
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private canExecute(): boolean {
    const now = Date.now();

    switch (this.state.state) {
      case "closed":
        return true;
      case "open":
        if (now >= this.state.nextAttempt) {
          this.state.state = "half-open";
          this.state.successes = 0;
          return true;
        }
        return false;
      case "half-open":
        return true;
    }
  }

  private onSuccess(): void {
    this.state.failures = 0;

    if (this.state.state === "half-open") {
      this.state.successes++;
      if (this.state.successes >= this.config.successThreshold) {
        this.state.state = "closed";
        this.state.successes = 0;
      }
    }
  }

  private onFailure(): void {
    this.state.failures++;
    this.state.lastFailure = Date.now();

    if (this.state.state === "half-open") {
      this.state.state = "open";
      this.state.nextAttempt = Date.now() + this.config.timeout;
    } else if (this.state.failures >= this.config.failureThreshold) {
      this.state.state = "open";
      this.state.nextAttempt = Date.now() + this.config.timeout;
    }
  }

  getState(): CircuitBreakerState {
    return { ...this.state };
  }

  reset(): void {
    this.state = {
      state: "closed",
      failures: 0,
      successes: 0,
      lastFailure: 0,
      nextAttempt: 0,
    };
  }
}

// Global circuit breakers for different operations
export const cacheCircuitBreaker = new CircuitBreaker({
  failureThreshold: 5,
  successThreshold: 2,
  timeout: 30000,
});

export const rateLimitCircuitBreaker = new CircuitBreaker({
  failureThreshold: 3, // More sensitive for rate limiting
  successThreshold: 2,
  timeout: 15000, // Faster recovery for rate limiting
});

// ============================================================================
// Cache utilities
// ============================================================================

export interface CacheOptions {
  ttl?: number; // TTL in seconds
  prefix?: string;
}

const DEFAULT_TTL = 300; // 5 minutes
const DEFAULT_PREFIX = "twinmcp:cache";

export async function cacheGet<T>(key: string, options: CacheOptions = {}): Promise<T | null> {
  const { prefix = DEFAULT_PREFIX } = options;
  const fullKey = `${prefix}:${key}`;

  return cacheCircuitBreaker.execute(async () => {
    const data = await redis.get(fullKey);
    if (!data) return null;
    return JSON.parse(data) as T;
  }).catch((error) => {
    console.error(`Cache GET error for key ${fullKey}:`, error);
    return null; // Fail open for cache gets
  });
}

export async function cacheSet<T>(key: string, value: T, options: CacheOptions = {}): Promise<void> {
  const { ttl = DEFAULT_TTL, prefix = DEFAULT_PREFIX } = options;
  const fullKey = `${prefix}:${key}`;

  return cacheCircuitBreaker.execute(async () => {
    await redis.setex(fullKey, ttl, JSON.stringify(value));
  }).catch((error) => {
    console.error(`Cache SET error for key ${fullKey}:`, error);
  });
}

export async function cacheDelete(key: string, options: CacheOptions = {}): Promise<void> {
  const { prefix = DEFAULT_PREFIX } = options;
  const fullKey = `${prefix}:${key}`;

  return cacheCircuitBreaker.execute(async () => {
    await redis.del(fullKey);
  }).catch((error) => {
    console.error(`Cache DELETE error for key ${fullKey}:`, error);
  });
}

export async function cacheDeletePattern(pattern: string, options: CacheOptions = {}): Promise<void> {
  const { prefix = DEFAULT_PREFIX } = options;
  const fullPattern = `${prefix}:${pattern}`;

  return cacheCircuitBreaker.execute(async () => {
    let cursor = "0";
    do {
      const [newCursor, keys] = await redis.scan(cursor, "MATCH", fullPattern, "COUNT", 100);
      cursor = newCursor;
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } while (cursor !== "0");
  }).catch((error) => {
    console.error(`Cache DELETE PATTERN error for ${fullPattern}:`, error);
  });
}

export async function cacheExists(key: string, options: CacheOptions = {}): Promise<boolean> {
  const { prefix = DEFAULT_PREFIX } = options;
  const fullKey = `${prefix}:${key}`;

  return cacheCircuitBreaker.execute(async () => {
    return (await redis.exists(fullKey)) === 1;
  }).catch((error) => {
    console.error(`Cache EXISTS error for key ${fullKey}:`, error);
    return false;
  });
}

// ============================================================================
// Rate limiting utilities with Circuit Breaker
// ============================================================================

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  reset: number; // Unix timestamp in seconds
  retryAfter?: number; // Seconds until reset
}

export interface RateLimitConfig {
  enabled: boolean;
  failClosed: boolean; // If true, block requests when Redis is down (fail-closed)
  windowMs: number;
  defaultLimit: number;
  tierLimits: {
    FREE: number;
    PRO: number;
    ENTERPRISE: number;
  };
}

// Default config - failClosed can be overridden via env
export const rateLimitConfig: RateLimitConfig = {
  enabled: true,
  failClosed: process.env.RATE_LIMIT_FAIL_CLOSED === "true", // Default fail-open for backward compat
  windowMs: 60 * 60 * 1000, // 1 hour
  defaultLimit: 100,
  tierLimits: {
    FREE: 100,
    PRO: 1000,
    ENTERPRISE: 10000,
  },
};

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  reset: number; // Unix timestamp in seconds
  retryAfter?: number; // Seconds until reset
}

export async function rateLimitCheck(
  key: string,
  limit: number,
  windowMs: number,
  prefix: string = "twinmcp:ratelimit"
): Promise<RateLimitResult> {
  const fullKey = `twinmcp:ratelimit:${key}`;
  const now = Date.now();
  const windowSec = Math.ceil(windowMs / 1000);
  const reset = Math.ceil((now + windowMs) / 1000);

  return rateLimitCircuitBreaker.execute(async () => {
    // Use Lua script for atomic increment and TTL setting
    const script = `
      local current = redis.call("INCR", KEYS[1])
      if current == 1 then
        redis.call("EXPIRE", KEYS[1], ARGV[1])
      end
      local ttl = redis.call("TTL", KEYS[1])
      return {current, ttl}
    `;

    const result = await redis.eval(script, 1, fullKey, windowSec) as [number, number];
    const [count, ttl] = result;

    const remaining = Math.max(0, limit - count);
    const resetTime = Math.ceil((now + ttl * 1000) / 1000);

    return {
      allowed: count <= limit,
      limit,
      remaining,
      reset: resetTime,
      retryAfter: count > limit ? ttl : undefined,
    };
  }).catch((error) => {
    console.error(`Rate limit check error for key ${fullKey}:`, error);

    // Fail-closed if configured, otherwise fail-open
    if (rateLimitConfig.failClosed) {
      console.error(`Rate limit fail-closed: blocking request for key ${fullKey}`);
      return {
        allowed: false,
        limit,
        remaining: 0,
        reset: Math.ceil((Date.now() + 60000) / 1000), // 1 minute retry
        retryAfter: 60,
      };
    }

    // Fail open (default behavior for backward compatibility)
    console.warn(`Rate limit fail-open: allowing request for key ${fullKey}`);
    return {
      allowed: true,
      limit,
      remaining: limit,
      reset,
    };
  });
}

export async function rateLimitReset(key: string, prefix: string = "twinmcp:ratelimit"): Promise<void> {
  const fullKey = `twinmcp:ratelimit:${key}`;
  await redis.del(fullKey);
}

// Health check utilities
export async function checkRedisHealth(): Promise<{ healthy: boolean; latency?: number; error?: string }> {
  const start = Date.now();
  try {
    await redis.ping();
    return { healthy: true, latency: Date.now() - start };
  } catch (error) {
    return { healthy: false, error: String(error) };
  }
}

export async function getRedisInfo(): Promise<Record<string, string>> {
  const info = await redis.info("memory");
  const lines = info.split("\r\n");
  const result: Record<string, string> = {};
  for (const line of lines) {
    if (line.includes(":")) {
      const [key, value] = line.split(":");
      result[key] = value;
    }
  }
  return result;
}

// Connection event handlers
redis.on("connect", () => console.log("📦 Redis connected"));
redis.on("error", (err) => console.error("❌ Redis error:", err));
redis.on("close", () => console.log("📦 Redis connection closed"));
redis.on("reconnecting", () => console.warn("📦 Redis reconnecting..."));

// Graceful shutdown
process.on("beforeExit", async () => {
  await redis.quit();
  await redisSubscriber.quit();
  if (_redisCluster) await _redisCluster.quit();
  if (_redisSentinel) await _redisSentinel.quit();
});

export { redis, redisSubscriber };