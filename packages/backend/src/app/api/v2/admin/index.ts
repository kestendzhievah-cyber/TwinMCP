/**
 * Admin API Routes
 * Requires admin:users or admin:analytics permissions
 * GET /api/v2/admin/users - List all users
 * GET /api/v2/admin/stats - Get system statistics
 * GET /api/v2/admin/usage - Get usage analytics
 */

import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { getAuthContext, requirePermission } from "../../../middleware/auth";
import { asyncHandler, ApiError } from "../../../middleware/error-handler";
import { prisma } from "../../../lib/db";

const adminRouter = new Hono();

// All admin routes require admin permissions
adminRouter.use("*", requirePermission("admin:users"));

const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

const userIdParam = z.object({
  id: z.string().cuid(),
});

/**
 * GET /api/v2/admin/users
 * List all users with pagination
 */
adminRouter.get(
  "/users",
  zValidator("query", paginationSchema),
  asyncHandler(async (c) => {
    const { limit, offset } = c.req.valid("query");

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        take: limit,
        skip: offset,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          name: true,
          tier: true,
          createdAt: true,
          updatedAt: true,
          _count: { select: { apiKeys: true } },
        },
      }),
      prisma.user.count(),
    ]);

    return c.json({
      data: {
        users,
        total,
        page: Math.floor(offset / limit) + 1,
        limit,
        hasMore: offset + limit < total,
      },
      meta: {
        requestId: c.get("requestId"),
      },
    });
  })
);

/**
 * GET /api/v2/admin/users/:id
 * Get user by ID with API keys
 */
adminRouter.get(
  "/users/:id",
  zValidator("param", userIdParam),
  asyncHandler(async (c) => {
    const { id } = c.req.valid("param");

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        tier: true,
        createdAt: true,
        updatedAt: true,
        apiKeys: {
          select: {
            id: true,
            prefix: true,
            name: true,
            tier: true,
            rateLimit: true,
            status: true,
            lastUsedAt: true,
            expiresAt: true,
            createdAt: true,
          },
        },
      },
    });

    if (!user) {
      throw ApiError.notFound("User", id);
    }

    return c.json({
      data: user,
      meta: {
        requestId: c.get("requestId"),
      },
    });
  })
);

/**
 * GET /api/v2/admin/stats
 * Get system statistics
 */
adminRouter.get(
  "/stats",
  asyncHandler(async (c) => {
    const [
      totalUsers,
      totalApiKeys,
      activeApiKeys,
      totalLibraries,
      totalCodeSnippets,
      totalInfoSnippets,
      usageLast24h,
      usageLast7d,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.apiKey.count(),
      prisma.apiKey.count({ where: { status: "ACTIVE" } }),
      prisma.library.count(),
      prisma.codeSnippet.count(),
      prisma.infoSnippet.count(),
      prisma.usageLog.count({
        where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
      }),
      prisma.usageLog.count({
        where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
      }),
    ]);

    // Users by tier
    const usersByTier = await prisma.user.groupBy({
      by: ["tier"],
      _count: true,
    });

    // API keys by tier
    const apiKeysByTier = await prisma.apiKey.groupBy({
      by: ["tier"],
      _count: true,
    });

    // Top endpoints
    const topEndpoints = await prisma.usageLog.groupBy({
      by: ["endpoint"],
      _count: true,
      orderBy: { _count: { endpoint: "desc" } },
      take: 10,
    });

    return c.json({
      data: {
        overview: {
          totalUsers,
          totalApiKeys,
          activeApiKeys,
          totalLibraries,
          totalCodeSnippets,
          totalInfoSnippets,
          usageLast24h,
          usageLast7d,
        },
        usersByTier: usersByTier.map((u) => ({ tier: u.tier, count: u._count })),
        apiKeysByTier: apiKeysByTier.map((k) => ({ tier: k.tier, count: k._count })),
        topEndpoints: topEndpoints.map((e) => ({ endpoint: e.endpoint, count: e._count })),
      },
      meta: {
        requestId: c.get("requestId"),
      },
    });
  })
);

/**
 * GET /api/v2/admin/usage
 * Get usage analytics with time range
 */
adminRouter.get(
  "/usage",
  zValidator("query", z.object({
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    endpoint: z.string().optional(),
    userId: z.string().cuid().optional(),
    limit: z.coerce.number().int().min(1).max(1000).default(100),
    offset: z.coerce.number().int().min(0).default(0),
  })),
  asyncHandler(async (c) => {
    const { startDate, endDate, endpoint, userId, limit, offset } = c.req.valid("query");

    const where: any = {};

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    if (endpoint) where.endpoint = endpoint;
    if (userId) where.userId = userId;

    const [logs, total] = await Promise.all([
      prisma.usageLog.findMany({
        where,
        take: limit,
        skip: offset,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          userId: true,
          endpoint: true,
          method: true,
          statusCode: true,
          latencyMs: true,
          ipAddress: true,
          createdAt: true,
        },
      }),
      prisma.usageLog.count({ where }),
    ]);

    return c.json({
      data: {
        logs,
        total,
        page: Math.floor(offset / limit) + 1,
        limit,
        hasMore: offset + limit < total,
      },
      meta: {
        requestId: c.get("requestId"),
      },
    });
  })
);

export { adminRouter };