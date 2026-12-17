/**
 * Test setup for backend
 */

import { beforeAll, afterAll, vi } from "vitest";

// Mock environment variables for testing
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/twinmcp_test";
process.env.REDIS_URL = "redis://localhost:6379";
process.env.AUTH_ENABLED = "true";
process.env.RATE_LIMIT_ENABLED = "false"; // Disable rate limiting in tests
process.env.JWT_SECRET = "test-secret-key-for-testing-purposes-only-32chars";
process.env.API_KEY_PREFIX = "ctx7sk";

// Mock Redis
vi.mock("../lib/cache/redis", () => ({
  redis: {
    get: vi.fn(),
    setex: vi.fn(),
    del: vi.fn(),
    eval: vi.fn(),
    quit: vi.fn(),
    on: vi.fn(),
  },
  redisSubscriber: {
    quit: vi.fn(),
  },
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  cacheDelete: vi.fn(),
  cacheDeletePattern: vi.fn(),
  cacheExists: vi.fn(),
  rateLimitCheck: vi.fn().mockResolvedValue({
    allowed: true,
    limit: 100,
    remaining: 99,
    reset: Math.ceil((Date.now() + 3600000) / 1000),
  }),
  rateLimitReset: vi.fn(),
}));

// Mock Prisma
vi.mock("../lib/db", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
    },
    apiKey: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      groupBy: vi.fn(),
    },
    library: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
    codeSnippet: {
      count: vi.fn(),
    },
    infoSnippet: {
      count: vi.fn(),
    },
    usageLog: {
      count: vi.fn(),
      findMany: vi.fn(),
      groupBy: vi.fn(),
    },
    $disconnect: vi.fn(),
  },
}));

// Global test timeout
vi.setConfig({ testTimeout: 10000 });