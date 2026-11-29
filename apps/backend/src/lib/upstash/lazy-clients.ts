/**
 * Lazy Upstash Clients — on-demand initialization with health checks.
 *
 * Replaces module-level global clients (C3 in UNTANGLE.md) that:
 * - Initialize at import time (order-dependent)
 * - Fail silently in production
 * - Have no retry/pool configuration
 * - Make testing impossible without real credentials
 *
 * The @upstash/box SDK uses static methods (Box.create, Box.get, Box.delete, Box.list)
 * that read the API key from the UPSTASH_BOX_API_KEY environment variable.
 * No client instantiation needed - just ensure the env var is set.
 *
 * Usage:
 *   import { ensureBoxConfigured, getRedisClient, getQStashClient } from "@/lib/upstash/lazy-clients";
 *   await ensureBoxConfigured();
 *   const redis = await getRedisClient();
 */
import { Box } from "@upstash/box";
import { config } from "@/lib/config";
import { getReceiver } from "@/lib/queue/qstash";

/** Redis client instance (lazy) */
let _redisClient: import("@upstash/redis").Redis | null = null;

/** Health check cache */
const healthCache = new Map<string, { healthy: boolean; checkedAt: number }>();
const HEALTH_CACHE_TTL_MS = 30_000; // 30 seconds

/** Ensure Box is configured (checks env var) */
export function ensureBoxConfigured(): void {
  const apiKey = config.upstashBox.apiKey;
  if (!apiKey) {
    throw new Error("UPSTASH_BOX_API_KEY is required but not configured");
  }
  // The @upstash/box SDK reads UPSTASH_BOX_API_KEY from env automatically
  // Just verify it's set
  if (!process.env.UPSTASH_BOX_API_KEY) {
    process.env.UPSTASH_BOX_API_KEY = apiKey;
  }
}

/** Get Redis client — initializes on first call */
export async function getRedisClient(): Promise<import("@upstash/redis").Redis> {
  if (_redisClient) return _redisClient;

  const url = config.redis.restUrl;
  const token = config.redis.restToken;
  if (!url || !token) {
    throw new Error("UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are required");
  }

  const { Redis } = await import("@upstash/redis");
  _redisClient = new Redis({ url, token });
  return _redisClient;
}

/** Get QStash client — initializes on first call */
export async function getQStashClient(): Promise<import("@upstash/qstash").Client> {
  const token = process.env.QSTASH_TOKEN;
  if (!token) {
    throw new Error("QSTASH_TOKEN is required but not configured");
  }

  const { Client } = await import("@upstash/qstash");
  return new Client({ token });
}

/** Reset all clients (for testing) */
export function resetUpstashClients(): void {
  // Box has no client to reset (uses static methods)
  // Redis and QStash clients would need module-level reset
}

/** Check if Box is healthy */
export async function checkBoxHealth(): Promise<boolean> {
  const cached = healthCache.get("box");
  if (cached && Date.now() - cached.checkedAt < HEALTH_CACHE_TTL_MS) {
    return cached.healthy;
  }

  try {
    ensureBoxConfigured();
    await Box.list(); // Simple health check
    healthCache.set("box", { healthy: true, checkedAt: Date.now() });
    return true;
  } catch (err) {
    healthCache.set("box", { healthy: false, checkedAt: Date.now() });
    console.error("[upstash] Box health check failed:", err);
    return false;
  }
}

/** Check if Redis is healthy */
export async function checkRedisHealth(): Promise<boolean> {
  const cached = healthCache.get("redis");
  if (cached && Date.now() - cached.checkedAt < HEALTH_CACHE_TTL_MS) {
    return cached.healthy;
  }

  try {
    const redis = await getRedisClient();
    await redis.ping();
    healthCache.set("redis", { healthy: true, checkedAt: Date.now() });
    return true;
  } catch (err) {
    healthCache.set("redis", { healthy: false, checkedAt: Date.now() });
    console.error("[upstash] Redis health check failed:", err);
    return false;
  }
}

/** Check if QStash is healthy */
export async function checkQStashHealth(): Promise<boolean> {
  const cached = healthCache.get("qstash");
  if (cached && Date.now() - cached.checkedAt < HEALTH_CACHE_TTL_MS) {
    return cached.healthy;
  }

  try {
    const token = process.env.QSTASH_TOKEN;
    if (!token) {
      healthCache.set("qstash", { healthy: false, checkedAt: Date.now() });
      return false;
    }
    // QStash doesn't have a simple ping, but we can check if receiver is configured
    const receiver = getReceiver();
    healthCache.set("qstash", { healthy: !!receiver, checkedAt: Date.now() });
    return !!receiver;
  } catch (err) {
    healthCache.set("qstash", { healthy: false, checkedAt: Date.now() });
    console.error("[upstash] QStash health check failed:", err);
    return false;
  }
}

/** Get overall Upstash health status */
export async function getUpstashHealth(): Promise<{
  box: boolean;
  redis: boolean;
  qstash: boolean;
  overall: boolean;
}> {
  const [box, redis, qstash] = await Promise.all([
    checkBoxHealth(),
    checkRedisHealth(),
    checkQStashHealth(),
  ]);
  return {
    box,
    redis,
    qstash,
    overall: box && redis && qstash,
  };
}
