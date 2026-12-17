/**
 * Authentication utilities shared across all TwinMCP packages
 */

import { createHash, timingSafeEqual } from "crypto";
import type { AuthContext, ApiKey, UserTier, RateLimitInfo } from "../types";
import { ErrorCodes, TwinMCPError, AuthenticationError, RateLimitError } from "../errors";

// ============================================================================
// API Key Utilities
// ============================================================================

export const API_KEY_PREFIX = "ctx7sk";

export function generateApiKey(): { apiKey: string; prefix: string; keyHash: string } {
  const prefix = API_KEY_PREFIX;
  const randomPart = generateRandomString(32);
  const apiKey = `${prefix}_${randomPart}`;
  const keyHash = hashApiKey(apiKey);
  return { apiKey, prefix, keyHash };
}

export function hashApiKey(apiKey: string): string {
  return createHash("sha256").update(apiKey).digest("hex");
}

export function verifyApiKey(apiKey: string, keyHash: string): boolean {
  const computedHash = hashApiKey(apiKey);
  return timingSafeEqual(Buffer.from(computedHash), Buffer.from(keyHash));
}

export function extractApiKeyPrefix(apiKey: string): string | null {
  if (!apiKey.startsWith(`${API_KEY_PREFIX}_`)) {
    return null;
  }
  return API_KEY_PREFIX;
}

function generateRandomString(length: number): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-";
  let result = "";
  const randomBytes = new Uint8Array(length);
  crypto.getRandomValues(randomBytes);
  for (let i = 0; i < length; i++) {
    result += chars[randomBytes[i] % chars.length];
  }
  return result;
}

// ============================================================================
// Rate Limiting
// ============================================================================

export const TIER_RATE_LIMITS: Record<UserTier, number> = {
  free: 100,
  pro: 1000,
  enterprise: 10000,
};

export const TIER_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

export function getRateLimitForTier(tier: UserTier): number {
  return TIER_RATE_LIMITS[tier] ?? TIER_RATE_LIMITS.free;
}

export function calculateRateLimitInfo(
  tier: UserTier,
  used: number,
  windowStart: number
): RateLimitInfo {
  const limit = getRateLimitForTier(tier);
  const remaining = Math.max(0, limit - used);
  const reset = Math.ceil((windowStart + TIER_RATE_LIMIT_WINDOW_MS) / 1000);
  return { limit, remaining, reset, tier };
}

// ============================================================================
// Auth Header Extraction
// ============================================================================

export interface AuthHeaders {
  authorization?: string;
  "x-api-key"?: string;
  "twinmcp-api-key"?: string;
  "x-twinmcp-api-key"?: string;
}

export function extractApiKeyFromHeaders(headers: AuthHeaders): string | undefined {
  // Priority: Authorization Bearer > X-API-Key > TwinMCP-API-Key > X-TwinMCP-API-Key
  const authHeader = headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }

  return (
    headers["x-api-key"] ||
    headers["twinmcp-api-key"] ||
    headers["x-twinmcp-api-key"]
  );
}

export function extractApiKeyFromRequest(request: Request): string | undefined {
  const headers: AuthHeaders = {};
  for (const [key, value] of request.headers.entries()) {
    headers[key.toLowerCase() as keyof AuthHeaders] = value;
  }
  return extractApiKeyFromHeaders(headers);
}

// ============================================================================
// Auth Context Creation
// ============================================================================

export function createAuthContext(
  apiKeyRecord: ApiKey,
  user: { id: string; email: string; tier: UserTier },
  rateLimitUsed: number,
  windowStart: number
): AuthContext {
  const rateLimit = calculateRateLimitInfo(user.tier, rateLimitUsed, windowStart);
  return {
    userId: user.id,
    email: user.email,
    tier: user.tier,
    apiKeyId: apiKeyRecord.id,
    apiKeyPrefix: apiKeyRecord.prefix,
    rateLimit,
    permissions: getPermissionsForTier(user.tier),
  };
}

export function getPermissionsForTier(tier: UserTier): string[] {
  const basePermissions = [
    "libraries:read",
    "libraries:search",
    "context:read",
  ];

  switch (tier) {
    case "enterprise":
      return [...basePermissions, "admin:users", "admin:analytics"];
    case "pro":
      return basePermissions;
    case "free":
    default:
      return basePermissions;
  }
}

export function hasPermission(context: AuthContext, permission: string): boolean {
  return context.permissions.includes(permission);
}

export function requirePermission(context: AuthContext, permission: string): void {
  if (!hasPermission(context, permission)) {
    throw new TwinMCPError({
      code: ErrorCodes.INSUFFICIENT_PERMISSIONS,
      message: `Required permission: ${permission}`,
      statusCode: 403,
      details: { requiredPermission: permission, userPermissions: context.permissions },
    });
  }
}

// ============================================================================
// Rate Limit Checking (to be implemented with actual storage)
// ============================================================================

export interface RateLimitStore {
  increment(key: string, windowMs: number): Promise<{ count: number; resetTime: number }>;
  get(key: string): Promise<{ count: number; resetTime: number } | null>;
  reset(key: string): Promise<void>;
}

export class InMemoryRateLimitStore implements RateLimitStore {
  private store = new Map<string, { count: number; resetTime: number }>();
  private cleanupInterval: ReturnType<typeof setInterval>;

  constructor() {
    // Cleanup expired entries every 5 minutes
    this.cleanupInterval = setInterval(() => this.cleanup(), 5 * 60 * 1000);
  }

  async increment(key: string, windowMs: number): Promise<{ count: number; resetTime: number }> {
    const now = Date.now();
    const existing = this.store.get(key);

    if (existing && existing.resetTime > now) {
      existing.count++;
      return { count: existing.count, resetTime: existing.resetTime };
    }

    const resetTime = now + windowMs;
    this.store.set(key, { count: 1, resetTime });
    return { count: 1, resetTime };
  }

  async get(key: string): Promise<{ count: number; resetTime: number } | null> {
    const now = Date.now();
    const existing = this.store.get(key);
    if (existing && existing.resetTime > now) {
      return existing;
    }
    return null;
  }

  async reset(key: string): Promise<void> {
    this.store.delete(key);
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, value] of this.store.entries()) {
      if (value.resetTime <= now) {
        this.store.delete(key);
      }
    }
  }

  destroy(): void {
    clearInterval(this.cleanupInterval);
    this.store.clear();
  }
}

export async function checkRateLimit(
  store: RateLimitStore,
  context: AuthContext,
  keyPrefix: string = "ratelimit"
): Promise<RateLimitInfo> {
  const key = `${keyPrefix}:${context.userId}`;
  const { count, resetTime } = await store.increment(key, TIER_RATE_LIMIT_WINDOW_MS);
  const rateLimit = calculateRateLimitInfo(context.tier, count, resetTime - TIER_RATE_LIMIT_WINDOW_MS);

  if (count > rateLimit.limit) {
    throw new RateLimitError(
      `Rate limit exceeded. Limit: ${rateLimit.limit} requests per hour.`,
      rateLimit
    );
  }

  return rateLimit;
}

// ============================================================================
// Token Utilities (for future OAuth/JWT support)
// ============================================================================

export interface TokenPayload {
  sub: string; // userId
  tier: UserTier;
  permissions: string[];
  iat: number;
  exp: number;
  jti: string; // token ID
}

export function createTokenPayload(
  userId: string,
  tier: UserTier,
  expiresInSeconds: number = 3600
): TokenPayload {
  const now = Math.floor(Date.now() / 1000);
  return {
    sub: userId,
    tier,
    permissions: getPermissionsForTier(tier),
    iat: now,
    exp: now + expiresInSeconds,
    jti: generateRandomString(16),
  };
}

export function isTokenExpired(payload: TokenPayload): boolean {
  return Math.floor(Date.now() / 1000) >= payload.exp;
}