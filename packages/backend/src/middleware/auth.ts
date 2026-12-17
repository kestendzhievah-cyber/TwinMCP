/**
 * Authentication Middleware for Hono
 * Validates API keys and attaches auth context to request
 */

import { createMiddleware } from "hono/factory";
import { env, authConfig } from "../config/env";
import { validateApiKey, extractApiKeyFromRequest } from "../lib/auth";
import type { AuthContext } from "@twinmcp/core";
import { TwinMCPError, ErrorCodes, AuthenticationError } from "@twinmcp/core/errors";

// Extend Hono's context variable types
declare module "hono" {
  interface ContextVariableMap {
    auth: AuthContext;
    requestId: string;
  }
}

export const authMiddleware = createMiddleware(async (c, next) => {
  // Skip auth if disabled
  if (!authConfig.enabled) {
    // Create a dummy auth context for development
    const devAuth: AuthContext = {
      userId: "dev-user",
      email: "dev@local",
      tier: "ENTERPRISE",
      apiKeyId: "dev-key",
      apiKeyPrefix: "ctx7sk",
      rateLimit: {
        limit: 10000,
        remaining: 9999,
        reset: Math.ceil((Date.now() + 3600000) / 1000),
        tier: "ENTERPRISE",
      },
      permissions: [
        "libraries:read",
        "libraries:search",
        "context:read",
        "admin:users",
        "admin:analytics",
      ],
    };
    c.set("auth", devAuth);
    await next();
    return;
  }

  // Extract API key from request
  const apiKey = extractApiKeyFromRequest(c.req.raw);

  if (!apiKey) {
    throw new AuthenticationError("API key required. Provide via Authorization: Bearer <key> or X-API-Key header.");
  }

  // Validate API key
  const authContext = await validateApiKey(apiKey);

  if (!authContext) {
    throw new AuthenticationError("Invalid or revoked API key");
  }

  // Attach auth context to request
  c.set("auth", authContext);

  // Add rate limit headers to response
  c.res.headers.set("X-RateLimit-Limit", authContext.rateLimit.limit.toString());
  c.res.headers.set("X-RateLimit-Remaining", authContext.rateLimit.remaining.toString());
  c.res.headers.set("X-RateLimit-Reset", authContext.rateLimit.reset.toString());

  await next();
});

export const optionalAuthMiddleware = createMiddleware(async (c, next) => {
  // Optional auth - attaches auth context if valid key provided, otherwise continues
  if (!authConfig.enabled) {
    await next();
    return;
  }

  const apiKey = extractApiKeyFromRequest(c.req.raw);

  if (apiKey) {
    const authContext = await validateApiKey(apiKey);
    if (authContext) {
      c.set("auth", authContext);
      c.res.headers.set("X-RateLimit-Limit", authContext.rateLimit.limit.toString());
      c.res.headers.set("X-RateLimit-Remaining", authContext.rateLimit.remaining.toString());
      c.res.headers.set("X-RateLimit-Reset", authContext.rateLimit.reset.toString());
    }
  }

  await next();
});

// Helper to get auth context from request
export function getAuthContext(c: { get: (key: "auth") => AuthContext }): AuthContext {
  const auth = c.get("auth");
  if (!auth) {
    throw new TwinMCPError({
      code: ErrorCodes.UNAUTHORIZED,
      message: "Authentication required",
      statusCode: 401,
    });
  }
  return auth;
}

// Helper to check permissions
export function requirePermission(permission: string) {
  return createMiddleware(async (c, next) => {
    const auth = getAuthContext(c);
    if (!auth.permissions.includes(permission)) {
      throw new TwinMCPError({
        code: ErrorCodes.INSUFFICIENT_PERMISSIONS,
        message: `Required permission: ${permission}`,
        statusCode: 403,
      });
    }
    await next();
  });
}