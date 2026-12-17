/**
 * Redis Client for Caching and Rate Limiting
 * Uses ioredis with connection pooling
 */

import Redis from "ioredis";
import { env } from "../../config/env";

// Global variable for singleton in development
const globalForRedis = globalThis as unknown as {
  redis: Redis | undefined;
  redisSubscriber: Redis | undefined;
};

export const redis =
  globalForRedis.redis ??
  new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    retryStrategy: (times) => {
      if (times > 3) return null; // Stop retrying
      return Math.min(times * 200, 2000);
    },
    lazyConnect: true,
    enableReadyCheck: true,
    family: 4, // IPv4
  });

export const redisSubscriber =
  globalForRedis.redisSubscriber ??
  new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    lazyConnect: true,
  });

if (env.NODE_ENV !== "production") {
  globalForRedis.redis = redis;
  globalForRedis.redisSubscriber = redisSubscriber;
}

// Connection event handlers
redis.on("connect", () => console.log("📦 Redis connected"));
redis.on("error", (err) => console.error("❌ Redis error:", err));
redis.on("close", () => console.log("📦 Redis connection closed"));

// Graceful shutdown
process.on("beforeExit", async () => {
  await redis.quit();
  await redisSubscriber.quit();
});

// Cache utilities
export interface CacheOptions {
  ttl?: number; // TTL in seconds
  prefix?: string;
}

const DEFAULT_TTL = 300; // 5 minutes
const DEFAULT_PREFIX = "twinmcp:cache";

export async function cacheGet<T>(key: string, options: CacheOptions = {}): Promise<T | null> {
  const { prefix = DEFAULT_PREFIX } = options;
  const fullKey = `${prefix}:${key}`;

  try {
    const data = await redis.get(fullKey);
    if (!data) return null;
    return JSON.parse(data) as T;
  } catch (error) {
    console.error(`Cache GET error for key ${fullKey}:`, error);
    return null;
  }
}

export async function cacheSet<T>(key: string, value: T, options: CacheOptions = {}): Promise<void> {
  const { ttl = DEFAULT_TTL, prefix = DEFAULT_PREFIX } = options;
  const fullKey = `${prefix}:${key}`;

  try {
    await redis.setex(fullKey, ttl, JSON.stringify(value));
  } catch (error) {
    console.error(`Cache SET error for key ${fullKey}:`, error);
  }
}

export async function cacheDelete(key: string, options: CacheOptions = {}): Promise<void> {
  const { prefix = DEFAULT_PREFIX } = options;
  const fullKey = `${prefix}:${key}`;

  try {
    await redis.del(fullKey);
  } catch (error) {
    console.error(`Cache DELETE error for key ${fullKey}:`, error);
  }
}

export async function cacheDeletePattern(pattern: string, options: CacheOptions = {}): Promise<void> {
  const { prefix = DEFAULT_PREFIX } = options;
  const fullPattern = `${prefix}:${pattern}`;

  try {
    let cursor = "0";
    do {
      const [newCursor, keys] = await redis.scan(cursor, "MATCH", fullPattern, "COUNT", 100);
      cursor = newCursor;
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } while (cursor !== "0");
  } catch (error) {
    console.error(`Cache DELETE PATTERN error for ${fullPattern}:`, error);
  }
}

export async function cacheExists(key: string, options: CacheOptions = {}): Promise<boolean> {
  const { prefix = DEFAULT_PREFIX } = options;
  const fullKey = `${prefix}:${key}`;

  try {
    return (await redis.exists(fullKey)) === 1;
  } catch (error) {
    console.error(`Cache EXISTS error for key ${fullKey}:`, error);
    return false;
  }
}

// Rate limiting utilities using Redis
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
  const fullKey = `${prefix}:${key}`;
  const now = Date.now();
  const windowSec = Math.ceil(windowMs / 1000);
  const reset = Math.ceil((now + windowMs) / 1000);

  try {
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
  } catch (error) {
    console.error(`Rate limit check error for key ${fullKey}:`, error);
    // Fail open - allow request if Redis is down
    return {
      allowed: true,
      limit,
      remaining: limit,
      reset,
    };
  }
}

export async function rateLimitReset(key: string, prefix: string = "twinmcp:ratelimit"): Promise<void> {
  const fullKey = `${prefix}:${key}`;
  await redis.del(fullKey);
}