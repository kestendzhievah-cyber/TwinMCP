/**
 * TwinMCP Backend API Entry Point
 * Hono-based REST API server
 */

import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { prettyJSON } from "hono/pretty-json";
import { secureHeaders } from "hono/secure-headers";
import { requestId } from "hono/request-id";

// Import routes
import { librariesRouter } from "./app/api/v2/libs";
import { contextRouter } from "./app/api/v2/context";
import { authRouter } from "./app/api/v2/auth";
import { adminRouter } from "./app/api/v2/admin";

// Import middleware
import { authMiddleware } from "./middleware/auth";
import { rateLimitMiddleware } from "./middleware/rate-limit";
import { errorHandler } from "./middleware/error-handler";
import { requestLogger } from "./middleware/request-logger";

// Import config
import { env } from "./config/env";

// Create Hono app
const app = new Hono();

// Global middleware
app.use("*", requestId());
app.use("*", logger());
app.use("*", prettyJSON());
app.use("*", secureHeaders());
app.use("*", cors({
  origin: env.CORS_ORIGINS.split(","),
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization", "X-API-Key", "X-Request-Id"],
  exposeHeaders: ["X-Request-Id", "X-RateLimit-Limit", "X-RateLimit-Remaining", "X-RateLimit-Reset"],
  maxAge: 86400,
  credentials: true,
}));

// Request logging
app.use("*", requestLogger);

// Health check (no auth, no rate limit)
app.get("/health", (c) => c.json({ status: "ok", timestamp: new Date().toISOString() }));
app.get("/ping", (c) => c.json({ status: "ok", message: "pong" }));

// API v2 routes with authentication and rate limiting
const apiV2 = new Hono()
  .use("*", authMiddleware)
  .use("*", rateLimitMiddleware)
  .route("/libs", librariesRouter)
  .route("/context", contextRouter)
  .route("/auth", authRouter)
  .route("/admin", adminRouter);

app.route("/api/v2", apiV2);

// 404 handler
app.notFound((c) => {
  return c.json(
    {
      error: "not_found",
      message: `Route ${c.req.method} ${c.req.path} not found`,
      code: "NOT_FOUND",
    },
    404
  );
});

// Error handler (must be last)
app.onError(errorHandler);

// Start server
const port = env.PORT;
const host = env.HOST;

console.log(`🚀 TwinMCP Backend API v${env.API_VERSION} starting on http://${host}:${port}`);
console.log(`📚 API Documentation: http://${host}:${port}/api/v2`);
console.log(`🔑 Auth: ${env.AUTH_ENABLED ? "enabled" : "disabled"}`);
console.log(`⚡ Rate limiting: ${env.RATE_LIMIT_ENABLED ? "enabled" : "disabled"}`);

export default {
  fetch: app.fetch,
  port,
  hostname: host,
};