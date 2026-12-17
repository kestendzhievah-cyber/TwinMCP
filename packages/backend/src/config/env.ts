/**
 * Environment configuration for TwinMCP Backend
 * Validated with Zod
 */

import { z } from "zod";

const envSchema = z.object({
  // Server
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(3000),
  HOST: z.string().default("0.0.0.0"),
  API_VERSION: z.string().default("0.1.0"),

  // Database
  DATABASE_URL: z.string().url(),

  // Redis (for caching, rate limiting, bullmq)
  REDIS_URL: z.string().url().default("redis://localhost:6379"),

  // Authentication
  AUTH_ENABLED: z.coerce.boolean().default(true),
  JWT_SECRET: z.string().min(32).default("dev-secret-change-in-production-at-least-32-chars"),
  JWT_EXPIRES_IN: z.string().default("1h"),
  API_KEY_PREFIX: z.string().default("ctx7sk"),

  // Rate Limiting
  RATE_LIMIT_ENABLED: z.coerce.boolean().default(true),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60 * 60 * 1000), // 1 hour
  RATE_LIMIT_DEFAULT: z.coerce.number().default(100),

  // Tier Rate Limits (requests per hour)
  RATE_LIMIT_FREE: z.coerce.number().default(100),
  RATE_LIMIT_PRO: z.coerce.number().default(1000),
  RATE_LIMIT_ENTERPRISE: z.coerce.number().default(10000),

  // CORS
  CORS_ORIGINS: z.string().default("http://localhost:3000,http://localhost:3001,https://twinmcp.fr"),

  // External APIs
  OPENAI_API_KEY: z.string().optional(),
  EMBEDDING_MODEL: z.string().default("text-embedding-3-small"),
  EMBEDDING_DIMENSIONS: z.coerce.number().default(1536),

  // Search
  SEARCH_ENABLED: z.coerce.boolean().default(true),
  SEARCH_MAX_RESULTS: z.coerce.number().default(100),

  // Logging
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  LOG_PRETTY: z.coerce.boolean().default(true),
});

// Parse and validate environment
const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment configuration:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

// Derived configs
export const rateLimitConfig = {
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  defaultLimit: env.RATE_LIMIT_DEFAULT,
  tierLimits: {
    FREE: env.RATE_LIMIT_FREE,
    PRO: env.RATE_LIMIT_PRO,
    ENTERPRISE: env.RATE_LIMIT_ENTERPRISE,
  },
};

export const corsConfig = {
  origins: env.CORS_ORIGINS.split(",").map((o) => o.trim()),
};

export const authConfig = {
  enabled: env.AUTH_ENABLED,
  jwtSecret: env.JWT_SECRET,
  jwtExpiresIn: env.JWT_EXPIRES_IN,
  apiKeyPrefix: env.API_KEY_PREFIX,
};