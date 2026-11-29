import { expect, test, vi, beforeEach, afterEach } from "vitest";
import { getConfig, resetConfig } from "../index.js";

const VALID_ENV = {
  NODE_ENV: "test",
  DATABASE_URL: "postgresql://postgres:pass@localhost:5432/postgres",
  DATABASE_URL_UNPOOLED: "postgresql://postgres:pass@localhost:5433/postgres",
  NEXT_PUBLIC_SUPABASE_URL: "https://test.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  SUPABASE_SERVICE_ROLE_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test",
  UPSTASH_BOX_API_KEY: "box_test",
  CONFIG_ENCRYPTION_KEY: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  CLIENT_IP_ENCRYPTION_KEY: "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210",
  UPSTASH_REDIS_REST_URL: "https://test.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "redis_test",
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "pk_test_xxx",
  STRIPE_SECRET_KEY: "sk_test_xxx",
  STRIPE_WEBHOOK_SECRET: "whsec_test",
  STRIPE_PRO_MONTHLY_PRICE_ID: "price_pro_monthly",
  STRIPE_PRO_YEARLY_PRICE_ID: "price_pro_yearly",
};

beforeEach(() => {
  resetConfig();
  vi.stubEnv("NODE_ENV", "test");
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetConfig();
});

test("getConfig() returns validated config with all required fields", () => {
  // Set all required env vars
  for (const [key, value] of Object.entries(VALID_ENV)) {
    vi.stubEnv(key, value);
  }

  const cfg = getConfig();

  expect(cfg.nodeEnv).toBe("test");
  expect(cfg.isTest).toBe(true);
  expect(cfg.database.url).toBe(VALID_ENV.DATABASE_URL);
  expect(cfg.auth.supabaseUrl).toBe(VALID_ENV.NEXT_PUBLIC_SUPABASE_URL);
  expect(cfg.upstashBox.apiKey).toBe(VALID_ENV.UPSTASH_BOX_API_KEY);
  expect(cfg.encryption.configKey).toBe(VALID_ENV.CONFIG_ENCRYPTION_KEY);
  expect(cfg.redis.restUrl).toBe(VALID_ENV.UPSTASH_REDIS_REST_URL);
  expect(cfg.stripe.publishableKey).toBe(VALID_ENV.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
});

test("getConfig() throws on missing required DATABASE_URL", () => {
  vi.stubEnv("DATABASE_URL_UNPOOLED", VALID_ENV.DATABASE_URL_UNPOOLED);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", VALID_ENV.NEXT_PUBLIC_SUPABASE_URL);
  vi.stubEnv(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    VALID_ENV.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", VALID_ENV.SUPABASE_SERVICE_ROLE_KEY);
  vi.stubEnv("UPSTASH_BOX_API_KEY", VALID_ENV.UPSTASH_BOX_API_KEY);
  vi.stubEnv("CONFIG_ENCRYPTION_KEY", VALID_ENV.CONFIG_ENCRYPTION_KEY);
  vi.stubEnv("CLIENT_IP_ENCRYPTION_KEY", VALID_ENV.CLIENT_IP_ENCRYPTION_KEY);
  vi.stubEnv("UPSTASH_REDIS_REST_URL", VALID_ENV.UPSTASH_REDIS_REST_URL);
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", VALID_ENV.UPSTASH_REDIS_REST_TOKEN);
  vi.stubEnv("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", VALID_ENV.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
  vi.stubEnv("STRIPE_SECRET_KEY", VALID_ENV.STRIPE_SECRET_KEY);
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", VALID_ENV.STRIPE_WEBHOOK_SECRET);
  vi.stubEnv("STRIPE_PRO_MONTHLY_PRICE_ID", VALID_ENV.STRIPE_PRO_MONTHLY_PRICE_ID);
  vi.stubEnv("STRIPE_PRO_YEARLY_PRICE_ID", VALID_ENV.STRIPE_PRO_YEARLY_PRICE_ID);

  expect(() => getConfig()).toThrow(/DATABASE_URL/);
});

test("getConfig() throws on invalid CONFIG_ENCRYPTION_KEY length", () => {
  for (const [key, value] of Object.entries(VALID_ENV)) {
    vi.stubEnv(key, value);
  }
  vi.stubEnv("CONFIG_ENCRYPTION_KEY", "too-short");

  expect(() => getConfig()).toThrow(/CONFIG_ENCRYPTION_KEY/);
});

test("config proxy provides type-safe access", async () => {
  for (const [key, value] of Object.entries(VALID_ENV)) {
    vi.stubEnv(key, value);
  }

  // This uses the Proxy export
  const { config } = await import("../index.js");

  expect(config.nodeEnv).toBe("test");
  expect(config.database.url).toBe(VALID_ENV.DATABASE_URL);
  expect(config.stripe.prices.proMonthly).toBe(VALID_ENV.STRIPE_PRO_MONTHLY_PRICE_ID);
});

test("derived computed values work correctly", () => {
  for (const [key, value] of Object.entries(VALID_ENV)) {
    vi.stubEnv(key, value);
  }
  vi.stubEnv("WALLET_ENFORCE_ENABLED", "true");
  vi.stubEnv("OAUTH_DISABLED", "true");
  vi.stubEnv("ADMIN_EMAILS", "a@test.com,b@test.com");

  const cfg = getConfig();

  expect(cfg.wallet.enforceEnabled).toBe(true);
  expect(cfg.oauth.disabled).toBe(true);
  expect(cfg.admin.emails).toEqual(["a@test.com", "b@test.com"]);
  expect(cfg.qstash.isConfigured).toBe(false);
  expect(cfg.openai.isConfigured).toBe(false);
  expect(cfg.posthog.isConfigured).toBe(false);
  expect(cfg.sentry.isConfigured).toBe(false);
  expect(cfg.email.isConfigured).toBe(false);
  expect(cfg.whatsapp.isConfigured).toBe(false);
});

test("optional fields have sensible defaults", () => {
  for (const [key, value] of Object.entries(VALID_ENV)) {
    vi.stubEnv(key, value);
  }

  const cfg = getConfig();

  expect(cfg.site.corsOrigin).toBe("*");
  expect(cfg.site.cliPackage).toBe("@twinmcp/cli");
  expect(cfg.wallet.costMultiplier).toBe(10);
  expect(cfg.wallet.usdEurRate).toBe(0.92);
  expect(cfg.provisioning.concurrency).toBe(3);
  expect(cfg.rateLimit.perMinute).toBe(100);
  expect(cfg.authCache.ttlMs).toBe(60000);
  expect(cfg.dbPool.max).toBe(10);
  expect(cfg.scheduler.internalEnabled).toBe(false);
});

test("QStash isConfigured detects full setup", () => {
  for (const [key, value] of Object.entries(VALID_ENV)) {
    vi.stubEnv(key, value);
  }
  vi.stubEnv("QSTASH_TOKEN", "qstash_token");
  vi.stubEnv("QSTASH_CURRENT_SIGNING_KEY", "signing_key");

  const cfg = getConfig();
  expect(cfg.qstash.isConfigured).toBe(true);
});

test("email isConfigured detects RESEND_API_KEY", () => {
  for (const [key, value] of Object.entries(VALID_ENV)) {
    vi.stubEnv(key, value);
  }
  vi.stubEnv("RESEND_API_KEY", "re_test");

  const cfg = getConfig();
  expect(cfg.email.isConfigured).toBe(true);
});

test("whatsapp isConfigured detects both required fields", () => {
  for (const [key, value] of Object.entries(VALID_ENV)) {
    vi.stubEnv(key, value);
  }
  vi.stubEnv("WHATSAPP_PHONE_NUMBER_ID", "123456");
  vi.stubEnv("WHATSAPP_ACCESS_TOKEN", "token");

  const cfg = getConfig();
  expect(cfg.whatsapp.isConfigured).toBe(true);
});
