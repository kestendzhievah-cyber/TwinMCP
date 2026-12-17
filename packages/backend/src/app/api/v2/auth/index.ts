/**
 * Authentication API Routes
 * POST /api/v2/auth/api-keys - Create new API key
 * GET /api/v2/auth/api-keys - List user's API keys
 * DELETE /api/v2/auth/api-keys/:id - Revoke API key
 * GET /api/v2/auth/me - Get current user info
 */

import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { getAuthContext, requirePermission } from "../../../middleware/auth";
import { asyncHandler, ApiError } from "../../../middleware/error-handler";
import { createApiKey, revokeApiKey, listApiKeys } from "../../../lib/auth";
import type { UserTier } from "@twinmcp/core/types";

const authRouter = new Hono();

// Validation schemas
const createApiKeySchema = z.object({
  name: z.string().min(1).max(100),
  tier: z.enum(["FREE", "PRO", "ENTERPRISE"]).default("FREE"),
  expiresInDays: z.coerce.number().int().min(1).max(365).optional(),
});

const apiKeyIdParam = z.object({
  id: z.string().cuid(),
});

/**
 * GET /api/v2/auth/me
 * Get current authenticated user info
 */
authRouter.get(
  "/me",
  asyncHandler(async (c) => {
    const auth = getAuthContext(c);

    return c.json({
      data: {
        userId: auth.userId,
        email: auth.email,
        tier: auth.tier,
        apiKeyPrefix: auth.apiKeyPrefix,
        rateLimit: auth.rateLimit,
        permissions: auth.permissions,
      },
      meta: {
        requestId: c.get("requestId"),
      },
    });
  })
);

/**
 * POST /api/v2/auth/api-keys
 * Create a new API key
 */
authRouter.post(
  "/api-keys",
  zValidator("json", createApiKeySchema),
  asyncHandler(async (c) => {
    const auth = getAuthContext(c);
    const { name, tier, expiresInDays } = c.req.valid("json");

    // Users can only create keys for their own tier or lower
    const tierHierarchy = { FREE: 0, PRO: 1, ENTERPRISE: 2 };
    if (tierHierarchy[tier] > tierHierarchy[auth.tier]) {
      throw ApiError.forbidden("Cannot create API key for higher tier than your own");
    }

    const result = await createApiKey(auth.userId, name, tier as UserTier, expiresInDays);

    return c.json(
      {
        data: {
          apiKey: result.apiKey,
          keyId: result.keyId,
          prefix: result.prefix,
          name,
          tier,
          expiresInDays,
          createdAt: new Date().toISOString(),
        },
        meta: {
          requestId: c.get("requestId"),
        },
      },
      201
    );
  })
);

/**
 * GET /api/v2/auth/api-keys
 * List all API keys for the current user
 */
authRouter.get(
  "/api-keys",
  asyncHandler(async (c) => {
    const auth = getAuthContext(c);
    const apiKeys = await listApiKeys(auth.userId);

    return c.json({
      data: apiKeys.map((key) => ({
        id: key.id,
        prefix: key.prefix,
        name: key.name,
        tier: key.tier,
        rateLimit: key.rateLimit,
        status: key.status,
        lastUsedAt: key.lastUsedAt,
        expiresAt: key.expiresAt,
        createdAt: key.createdAt,
      })),
      meta: {
        requestId: c.get("requestId"),
      },
    });
  })
);

/**
 * DELETE /api/v2/auth/api-keys/:id
 * Revoke an API key
 */
authRouter.delete(
  "/api-keys/:id",
  zValidator("param", apiKeyIdParam),
  asyncHandler(async (c) => {
    const auth = getAuthContext(c);
    const { id } = c.req.valid("param");

    const success = await revokeApiKey(id, auth.userId);

    if (!success) {
      throw ApiError.notFound("API Key", id);
    }

    return c.json({
      data: { success: true, message: "API key revoked successfully" },
      meta: {
        requestId: c.get("requestId"),
      },
    });
  })
);

export { authRouter };