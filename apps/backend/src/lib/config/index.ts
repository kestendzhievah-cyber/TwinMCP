/**
 * Centralized configuration — single source of truth for all environment variables.
 * Validated at boot time with Zod. Import `config` anywhere instead of `process.env`.
 */
import { z } from "zod";

/** Internal: helper to parse comma-separated strings to string arrays */
const csv = (val: string | undefined): string[] =>
  val
    ? val
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

/** Internal: helper to parse positive integer with default */
const positiveInt = (def: number) => z.coerce.number().int().positive().default(def);

/** Internal: helper to parse non-negative integer with default */
const nonNegativeInt = (def: number) => z.coerce.number().int().nonnegative().default(def);

/** Internal: helper to parse positive float with default */
const positiveFloat = (def: number) => z.coerce.number().positive().default(def);

/**
 * Raw environment schema — maps 1:1 with .env.example.
 * All values are strings (from process.env); coercion happens in derived schemas.
 */
const RawEnvSchema = z.object({
  // Runtime
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),

  // Database (Supabase Postgres) — REQUIRED at boot
  DATABASE_URL: z.string().url(),
  DATABASE_URL_UNPOOLED: z.string().url(),

  // Auth (Supabase) — REQUIRED at boot
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),

  // MCP Runtime (Upstash Box) — REQUIRED for core feature
  UPSTASH_BOX_API_KEY: z.string().min(1),

  // Config + IP encryption — REQUIRED
  CONFIG_ENCRYPTION_KEY: z.string().length(64), // 32-byte hex
  CLIENT_IP_ENCRYPTION_KEY: z.string().length(64),

  // Rate limiting (Upstash Redis REST) — REQUIRED
  UPSTASH_REDIS_REST_URL: z.string().url(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1),

  // Billing (Stripe) — REQUIRED for checkout/webhooks
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().min(1),
  STRIPE_SECRET_KEY: z.string().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().min(1),
  STRIPE_PRO_MONTHLY_PRICE_ID: z.string().min(1),
  STRIPE_PRO_YEARLY_PRICE_ID: z.string().min(1),
  STRIPE_TEAM_MONTHLY_PRICE_ID: z.string().min(1).optional(),
  STRIPE_TEAM_YEARLY_PRICE_ID: z.string().min(1).optional(),
  STRIPE_TAX_ENABLED: z.enum(["true", "false"]).default("false"),
  STRIPE_PROMO_YOUTUBER_ID: z.string().optional(),
  WALLET_TOPUP_TAX_BEHAVIOR: z.enum(["exclusive", "inclusive"]).default("exclusive"),
  STRIPE_TOPUP_TAX_CODE: z.string().optional(),

  // Prepaid wallet — recommended
  SIGNUP_HASH_PEPPER: z.string().length(64).optional(),
  WALLET_ENFORCE_ENABLED: z.enum(["true", "false"]).default("false"),
  WALLET_PROMO_DAILY_COST_CAP_EUR: positiveFloat(0.2),
  WALLET_PROMO_TOTAL_COST_CAP_EUR: positiveFloat(0.9),
  WALLET_COST_MULTIPLIER: positiveInt(10),
  WALLET_USD_EUR: positiveFloat(0.92),
  WALLET_CALL_COST_EUR_PER_1000: positiveFloat(0.01),
  SIGNUP_CREDIT_MAX_PER_IP_DAY: positiveInt(3),
  SIGNUP_CREDIT_MAX_PER_SUBNET_DAY: positiveInt(10),
  SIGNUP_CREDIT_MAX_PER_DAY: positiveInt(200),
  MCP_CALLS_PER_MINUTE: positiveInt(600),

  // Admin analytics — recommended
  ADMIN_EMAILS: z.string().default(""),

  // Public URLs / CORS — recommended
  NEXT_PUBLIC_SITE_URL: z.string().url().default("https://twinmcp.fr"),
  CORS_ORIGIN: z.string().default("*"),
  INTERNAL_BASE_URL: z.string().url().optional(),

  // Job queue (Upstash QStash) — OPTIONAL
  QSTASH_TOKEN: z.string().optional(),
  QSTASH_CURRENT_SIGNING_KEY: z.string().optional(),
  QSTASH_NEXT_SIGNING_KEY: z.string().optional(),
  APP_URL: z.string().url().optional(),

  // Context / library search (OpenAI) — OPTIONAL
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_EMBEDDING_MODEL: z.string().default("text-embedding-3-small"),

  // Analytics (PostHog EU) — OPTIONAL
  NEXT_PUBLIC_POSTHOG_KEY: z.string().optional(),
  NEXT_PUBLIC_POSTHOG_HOST: z.string().url().optional(),

  // Observability (Sentry) — OPTIONAL
  SENTRY_DSN: z.string().url().optional(),
  NEXT_PUBLIC_SENTRY_DSN: z.string().url().optional(),

  // Transactional email (Resend) — OPTIONAL
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("TwinMCP <hello@twinmcp.fr>"),

  // OAuth 2.1 for remote MCP connectors — OPTIONAL
  OAUTH_DISABLED: z.enum(["true", "false"]).default("false"),
  OAUTH_ISSUER: z.string().url().optional(),

  // Scheduled jobs — OPTIONAL
  INTERNAL_SCHEDULER: z.enum(["0", "1"]).default("0"),
  INTERNAL_SCHEDULER_SKIP: z.string().default(""),
  CRON_SECRET: z.string().optional(),

  // Tool-call activity log — OPTIONAL
  ACTIVITY_LOG_DISABLED: z.enum(["true", "false"]).default("false"),
  ACTIVITY_FLUSH_MS: nonNegativeInt(1000),
  ACTIVITY_FLUSH_BATCH: positiveInt(50),

  // Outbound webhooks — OPTIONAL
  WEBHOOKS_ALLOW_PRIVATE: z.enum(["true", "false"]).default("false"),
  WEBHOOKS_DENY_CIDRS: z.string().optional(),
  WEBHOOKS_DENY_SELF: z.enum(["true", "false"]).default("true"),

  // Google Ads conversions — OPTIONAL, BUILD-TIME
  NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_SEND_TO: z.string().optional(),
  NEXT_PUBLIC_GOOGLE_ADS_DEMO_SEND_TO: z.string().optional(),
  NEXT_PUBLIC_GOOGLE_ADS_TOPUP_SEND_TO: z.string().optional(),

  // SEO verification — OPTIONAL
  NEXT_PUBLIC_GSC_VERIFICATION: z.string().optional(),
  NEXT_PUBLIC_BING_VERIFICATION: z.string().optional(),
  INDEXNOW_KEY: z.string().optional(),

  // Public links & CLI package — OPTIONAL
  NEXT_PUBLIC_STATUS_URL: z.string().url().optional(),
  NEXT_PUBLIC_TWITTER_URL: z.string().url().optional(),
  NEXT_PUBLIC_GITHUB_URL: z.string().url().optional(),
  NEXT_PUBLIC_LINKEDIN_URL: z.string().url().optional(),
  NEXT_PUBLIC_TWINMCP_CLI_PACKAGE: z.string().default("@twinmcp/cli"),

  // Provisioning tuning — OPTIONAL
  PROVISION_CONCURRENCY: positiveInt(3),
  STUCK_PROVISIONING_MS: positiveInt(300000), // 5 min
  RECONCILE_HEALTH_INTERVAL_MS: positiveInt(3600000), // 1 hour
  USAGE_FLUSH_INTERVAL_MS: positiveInt(60000), // 1 min

  // Rate limiting — OPTIONAL
  RATE_LIMIT_PER_MINUTE: positiveInt(100),

  // Auth cache — OPTIONAL
  AUTH_CACHE_TTL_MS: positiveInt(60000), // 1 min

  // DB pool — OPTIONAL
  DB_POOL_MAX: positiveInt(10),

  // WhatsApp — OPTIONAL
  WHATSAPP_API_VERSION: z.string().default("v20.0"),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
  WHATSAPP_ACCESS_TOKEN: z.string().optional(),
  WHATSAPP_TEMPLATE_NAME: z.string().optional(),
  WHATSAPP_TEMPLATE_LANG: z.string().optional(),

  // Misc — OPTIONAL
  PORT: positiveInt(3000),
  DIGEST_EMAIL: z.string().email().optional(),
  AXIOM_TOKEN: z.string().optional(),
  AXIOM_DATASET: z.string().optional(),
});

/**
 * Derived config schema — adds computed/coerced values.
 * This is the shape exported as `config`.
 */
const ConfigSchema = RawEnvSchema.transform((raw) => ({
  // Runtime
  nodeEnv: raw.NODE_ENV,
  isProduction: raw.NODE_ENV === "production",
  isDevelopment: raw.NODE_ENV === "development",
  isTest: raw.NODE_ENV === "test",

  // Database
  database: {
    url: raw.DATABASE_URL,
    urlUnpooled: raw.DATABASE_URL_UNPOOLED,
  },

  // Auth (Supabase)
  auth: {
    supabaseUrl: raw.NEXT_PUBLIC_SUPABASE_URL,
    supabasePublishableKey: raw.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    serviceRoleKey: raw.SUPABASE_SERVICE_ROLE_KEY,
  },

  // MCP Runtime (Upstash Box)
  upstashBox: {
    apiKey: raw.UPSTASH_BOX_API_KEY,
  },

  // Config encryption
  encryption: {
    configKey: raw.CONFIG_ENCRYPTION_KEY,
    clientIpKey: raw.CLIENT_IP_ENCRYPTION_KEY,
    signupHashPepper: raw.SIGNUP_HASH_PEPPER ?? raw.CONFIG_ENCRYPTION_KEY,
  },

  // Rate limiting (Upstash Redis)
  redis: {
    restUrl: raw.UPSTASH_REDIS_REST_URL,
    restToken: raw.UPSTASH_REDIS_REST_TOKEN,
  },

  // Billing (Stripe)
  stripe: {
    publishableKey: raw.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    secretKey: raw.STRIPE_SECRET_KEY,
    webhookSecret: raw.STRIPE_WEBHOOK_SECRET,
    prices: {
      proMonthly: raw.STRIPE_PRO_MONTHLY_PRICE_ID,
      proYearly: raw.STRIPE_PRO_YEARLY_PRICE_ID,
      teamMonthly: raw.STRIPE_TEAM_MONTHLY_PRICE_ID,
      teamYearly: raw.STRIPE_TEAM_YEARLY_PRICE_ID,
    },
    taxEnabled: raw.STRIPE_TAX_ENABLED === "true",
    promoYouTuberId: raw.STRIPE_PROMO_YOUTUBER_ID,
    walletTopupTaxBehavior: raw.WALLET_TOPUP_TAX_BEHAVIOR as "exclusive" | "inclusive",
    topupTaxCode: raw.STRIPE_TOPUP_TAX_CODE,
  },

  // Prepaid wallet
  wallet: {
    enforceEnabled: raw.WALLET_ENFORCE_ENABLED === "true",
    promoDailyCostCapEur: raw.WALLET_PROMO_DAILY_COST_CAP_EUR,
    promoTotalCostCapEur: raw.WALLET_PROMO_TOTAL_COST_CAP_EUR,
    costMultiplier: raw.WALLET_COST_MULTIPLIER,
    usdEurRate: raw.WALLET_USD_EUR,
    callCostEurPer1000: raw.WALLET_CALL_COST_EUR_PER_1000,
    signupCreditMaxPerIpDay: raw.SIGNUP_CREDIT_MAX_PER_IP_DAY,
    signupCreditMaxPerSubnetDay: raw.SIGNUP_CREDIT_MAX_PER_SUBNET_DAY,
    signupCreditMaxPerDay: raw.SIGNUP_CREDIT_MAX_PER_DAY,
    mcpCallsPerMinute: raw.MCP_CALLS_PER_MINUTE,
  },

  // Admin
  admin: {
    emails: csv(raw.ADMIN_EMAILS),
  },

  // Public URLs
  site: {
    url: raw.NEXT_PUBLIC_SITE_URL,
    corsOrigin: raw.CORS_ORIGIN,
    internalBaseUrl: raw.INTERNAL_BASE_URL,
    statusUrl: raw.NEXT_PUBLIC_STATUS_URL,
    twitterUrl: raw.NEXT_PUBLIC_TWITTER_URL,
    githubUrl: raw.NEXT_PUBLIC_GITHUB_URL,
    linkedinUrl: raw.NEXT_PUBLIC_LINKEDIN_URL,
    cliPackage: raw.NEXT_PUBLIC_TWINMCP_CLI_PACKAGE,
  },

  // Job queue (QStash)
  qstash: {
    token: raw.QSTASH_TOKEN,
    currentSigningKey: raw.QSTASH_CURRENT_SIGNING_KEY,
    nextSigningKey: raw.QSTASH_NEXT_SIGNING_KEY,
    appUrl: raw.APP_URL,
    isConfigured: Boolean(raw.QSTASH_TOKEN && raw.QSTASH_CURRENT_SIGNING_KEY),
  },

  // OpenAI
  openai: {
    apiKey: raw.OPENAI_API_KEY,
    embeddingModel: raw.OPENAI_EMBEDDING_MODEL,
    isConfigured: Boolean(raw.OPENAI_API_KEY),
  },

  // PostHog
  posthog: {
    key: raw.NEXT_PUBLIC_POSTHOG_KEY,
    host: raw.NEXT_PUBLIC_POSTHOG_HOST,
    isConfigured: Boolean(raw.NEXT_PUBLIC_POSTHOG_KEY && raw.NEXT_PUBLIC_POSTHOG_HOST),
  },

  // Sentry
  sentry: {
    dsn: raw.SENTRY_DSN,
    publicDsn: raw.NEXT_PUBLIC_SENTRY_DSN,
    isConfigured: Boolean(raw.SENTRY_DSN),
  },

  // Resend (email)
  email: {
    apiKey: raw.RESEND_API_KEY,
    from: raw.EMAIL_FROM,
    isConfigured: Boolean(raw.RESEND_API_KEY),
  },

  // OAuth 2.1
  oauth: {
    disabled: raw.OAUTH_DISABLED === "true",
    issuer: raw.OAUTH_ISSUER ?? raw.NEXT_PUBLIC_SITE_URL,
  },

  // Scheduler
  scheduler: {
    internalEnabled: raw.INTERNAL_SCHEDULER === "1",
    skipJobs: csv(raw.INTERNAL_SCHEDULER_SKIP),
    cronSecret: raw.CRON_SECRET,
  },

  // Activity log
  activity: {
    disabled: raw.ACTIVITY_LOG_DISABLED === "true",
    flushMs: raw.ACTIVITY_FLUSH_MS,
    flushBatch: raw.ACTIVITY_FLUSH_BATCH,
  },

  // Webhooks
  webhooks: {
    allowPrivate: raw.WEBHOOKS_ALLOW_PRIVATE === "true",
    denyCidrs: csv(raw.WEBHOOKS_DENY_CIDRS),
    denySelf: raw.WEBHOOKS_DENY_SELF === "true",
  },

  // Google Ads (build-time)
  googleAds: {
    signupSendTo: raw.NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_SEND_TO,
    demoSendTo: raw.NEXT_PUBLIC_GOOGLE_ADS_DEMO_SEND_TO,
    topupSendTo: raw.NEXT_PUBLIC_GOOGLE_ADS_TOPUP_SEND_TO,
  },

  // SEO
  seo: {
    gscVerification: raw.NEXT_PUBLIC_GSC_VERIFICATION,
    bingVerification: raw.NEXT_PUBLIC_BING_VERIFICATION,
    indexNowKey: raw.INDEXNOW_KEY,
  },

  // Provisioning
  provisioning: {
    concurrency: raw.PROVISION_CONCURRENCY,
    stuckMs: raw.STUCK_PROVISIONING_MS,
    reconcileHealthIntervalMs: raw.RECONCILE_HEALTH_INTERVAL_MS,
  },

  // Rate limiting
  rateLimit: {
    perMinute: raw.RATE_LIMIT_PER_MINUTE,
  },

  // Auth cache
  authCache: {
    ttlMs: raw.AUTH_CACHE_TTL_MS,
  },

  // DB pool
  dbPool: {
    max: raw.DB_POOL_MAX,
  },

  // WhatsApp
  whatsapp: {
    apiVersion: raw.WHATSAPP_API_VERSION,
    phoneNumberId: raw.WHATSAPP_PHONE_NUMBER_ID,
    accessToken: raw.WHATSAPP_ACCESS_TOKEN,
    templateName: raw.WHATSAPP_TEMPLATE_NAME,
    templateLang: raw.WHATSAPP_TEMPLATE_LANG,
    isConfigured: Boolean(raw.WHATSAPP_PHONE_NUMBER_ID && raw.WHATSAPP_ACCESS_TOKEN),
  },

  // Misc
  port: raw.PORT,
  digestEmail: raw.DIGEST_EMAIL,
  axiom: {
    token: raw.AXIOM_TOKEN,
    dataset: raw.AXIOM_DATASET,
    isConfigured: Boolean(raw.AXIOM_TOKEN && raw.AXIOM_DATASET),
  },
}));

/** Parsed and validated config — throws on invalid env */
let _config: z.infer<typeof ConfigSchema> | null = null;

/**
 * Get the validated config singleton.
 * Validates on first call (boot), caches result.
 * Throws if validation fails — fail fast at startup.
 */
export function getConfig(): z.infer<typeof ConfigSchema> {
  if (!_config) {
    const parsed = ConfigSchema.safeParse(process.env);
    if (!parsed.success) {
      const issues = parsed.error.issues
        .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
        .join("\n");
      throw new Error(
        `[Config] Invalid environment variables:\n${issues}\n` +
          `Check .env.example for required variables.`
      );
    }
    _config = parsed.data;
  }
  return _config;
}

/** Reset config cache — only for tests */
export function resetConfig(): void {
  _config = null;
}

/** Type-safe config export — use `import { config } from "@/lib/config"` */
export const config = new Proxy({} as z.infer<typeof ConfigSchema>, {
  get(_target, prop) {
    return getConfig()[prop as keyof z.infer<typeof ConfigSchema>];
  },
});

/** Export schema for testing/documentation */
export { ConfigSchema, RawEnvSchema };
