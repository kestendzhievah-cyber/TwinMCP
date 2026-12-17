/**
 * Authentication Library for TwinMCP Backend
 * Handles API key validation, JWT tokens, and permissions
 */

import { createHash, timingSafeEqual } from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "../db";
import { env, authConfig, rateLimitConfig } from "../../config/env";
import { cacheGet, cacheSet, rateLimitCheck } from "../cache/redis";
import type { AuthContext, UserTier, RateLimitInfo } from "@twinmcp/core";
import { ErrorCodes, TwinMCPError, AuthenticationError, AuthorizationError, RateLimitError } from "@twinmcp/core/errors";
import { getPermissionsForTier, hashApiKey, extractApiKeyFromHeaders } from "@twinmcp/core/auth";

// ============================================================================
// API Key Management
// ============================================================================

export interface ApiKeyRecord {
  id: string;
  prefix: string;
  keyHash: string;
  name: string;
  userId: string;
  tier: UserTier;
  rateLimit: number;
  status: "ACTIVE" | "REVOKED" | "EXPIRED";
  lastUsedAt: Date | null;
  expiresAt: Date | null;
  revokedAt: Date | null;
}

export async function validateApiKey(apiKey: string): Promise<AuthContext | null> {
  if (!apiKey || !apiKey.startsWith(`${authConfig.apiKeyPrefix}_`)) {
    return null;
  }

  const keyHash = hashApiKey(apiKey);

  // Check cache first
  const cacheKey = `apikey:${keyHash}`;
  const cached = await cacheGet<AuthContext>(cacheKey);
  if (cached) {
    // Update last used timestamp asynchronously
    updateApiKeyLastUsed(cached.apiKeyId).catch(console.error);
    return cached;
  }

  // Query database
  const apiKeyRecord = await prisma.apiKey.findUnique({
    where: { keyHash },
    include: { user: true },
  });

  if (!apiKeyRecord) {
    return null;
  }

  // Check status
  if (apiKeyRecord.status !== "ACTIVE") {
    return null;
  }

  // Check expiration
  if (apiKeyRecord.expiresAt && apiKeyRecord.expiresAt < new Date()) {
    await prisma.apiKey.update({
      where: { id: apiKeyRecord.id },
      data: { status: "EXPIRED" },
    });
    return null;
  }

  // Check user status
  if (!apiKeyRecord.user) {
    return null;
  }

  // Get rate limit usage for current window
  const windowStart = Date.now() - rateLimitConfig.windowMs;
  const usage = await getApiKeyUsage(apiKeyRecord.id, windowStart);

  // Create auth context
  const authContext = createAuthContextFromRecord(apiKeyRecord, apiKeyRecord.user, usage);

  // Cache for 5 minutes
  await cacheSet(cacheKey, authContext, 300);

  // Update last used timestamp asynchronously
  updateApiKeyLastUsed(apiKeyRecord.id).catch(console.error);

  return authContext;
}

function createAuthContextFromRecord(
  apiKeyRecord: ApiKeyRecord,
  user: { id: string; email: string; tier: UserTier },
  usage: number
): AuthContext {
  const rateLimit = calculateRateLimitInfo(apiKeyRecord.tier, usage);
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

async function getApiKeyUsage(apiKeyId: string, windowStart: number): Promise<number> {
  const usage = await prisma.usageLog.count({
    where: {
      apiKeyId,
      createdAt: { gte: new Date(windowStart) },
    },
  });
  return usage;
}

async function updateApiKeyLastUsed(apiKeyId: string): Promise<void> {
  await prisma.apiKey.update({
    where: { id: apiKeyId },
    data: { lastUsedAt: new Date() },
  });
}

export async function createApiKey(
  userId: string,
  name: string,
  tier: UserTier = "FREE",
  expiresInDays?: number
): Promise<{ apiKey: string; keyId: string; prefix: string }> {
  const { apiKey, prefix, keyHash } = generateApiKey();
  const expiresAt = expiresInDays ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000) : null;
  const rateLimit = rateLimitConfig.tierLimits[tier] ?? rateLimitConfig.defaultLimit;

  const apiKeyRecord = await prisma.apiKey.create({
    data: {
      prefix,
      keyHash,
      name,
      userId,
      tier,
      rateLimit,
      expiresAt,
    },
  });

  return { apiKey, keyId: apiKeyRecord.id, prefix };
}

export async function revokeApiKey(keyId: string, userId: string): Promise<boolean> {
  const result = await prisma.apiKey.updateMany({
    where: { id: keyId, userId },
    data: { status: "REVOKED", revokedAt: new Date() },
  });

  if (result.count > 0) {
    // Invalidate cache
    await invalidateApiKeyCache(keyId);
  }

  return result.count > 0;
}

export async function listApiKeys(userId: string): Promise<ApiKeyRecord[]> {
  return prisma.apiKey.findMany({
    where: { userId, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
  });
}

function generateApiKey(): { apiKey: string; prefix: string; keyHash: string } {
  const prefix = authConfig.apiKeyPrefix;
  const randomPart = generateRandomString(32);
  const apiKey = `${prefix}_${randomPart}`;
  const keyHash = hashApiKey(apiKey);
  return { apiKey, prefix, keyHash };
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

async function invalidateApiKeyCache(keyId: string): Promise<void> {
  // We can't easily invalidate by keyId since cache is keyed by hash
  // For now, we'll let the 5-minute TTL handle it
  // In production, you might want to use a different caching strategy
}

// ============================================================================
// JWT Token Management (for future OAuth/session support)
// ============================================================================

const jwtSecret = new TextEncoder().encode(authConfig.jwtSecret);

export interface TokenPayload {
  sub: string; // userId
  tier: UserTier;
  permissions: string[];
  iat: number;
  exp: number;
  jti: string;
}

export async function createAccessToken(userId: string, tier: UserTier, expiresIn: string = authConfig.jwtExpiresIn): Promise<string> {
  const payload: Omit<TokenPayload, "iat" | "exp"> = {
    sub: userId,
    tier,
    permissions: getPermissionsForTier(tier),
    jti: generateRandomString(16),
  };

  const token = await new SignJWT(payload as any)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(jwtSecret);

  return token;
}

export async function verifyAccessToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, jwtSecret);
    return payload as unknown as TokenPayload;
  } catch {
    return null;
  }
}

// ============================================================================
// Rate Limiting
// ============================================================================

export async function checkRateLimit(context: AuthContext): Promise<RateLimitInfo> {
  const key = `user:${context.userId}`;
  const limit = context.rateLimit.limit;

  const result = await rateLimitCheck(key, limit, rateLimitConfig.windowMs);

  if (!result.allowed) {
    throw new RateLimitError(
      `Rate limit exceeded. Limit: ${limit} requests per hour.`,
      {
        limit: result.limit,
        remaining: result.remaining,
        reset: result.reset,
        tier: context.tier,
      }
    );
  }

  return {
    limit: result.limit,
    remaining: result.remaining,
    reset: result.reset,
    tier: context.tier,
  };
}

function calculateRateLimitInfo(tier: UserTier, used: number): RateLimitInfo {
  const limit = rateLimitConfig.tierLimits[tier] ?? rateLimitConfig.defaultLimit;
  const remaining = Math.max(0, limit - used);
  const reset = Math.ceil((Date.now() + rateLimitConfig.windowMs) / 1000);
  return { limit, remaining, reset, tier };
}

// ============================================================================
// Permission Checking
// ============================================================================

export function requirePermission(context: AuthContext, permission: string): void {
  if (!context.permissions.includes(permission)) {
    throw new AuthorizationError(
      `Required permission: ${permission}`,
      context.userId
    );
  }
}

export function hasPermission(context: AuthContext, permission: string): boolean {
  return context.permissions.includes(permission);
}

// ============================================================================
// Extract API Key from Request
// ============================================================================

export function extractApiKeyFromRequest(request: Request): string | undefined {
  const headers: Record<string, string> = {};
  for (const [key, value] of request.headers.entries()) {
    headers[key.toLowerCase()] = value;
  }
  return extractApiKeyFromHeaders(headers);
}