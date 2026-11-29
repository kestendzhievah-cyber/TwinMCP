/**
 * Centralized Validation Schemas — single source of truth for all Zod schemas.
 *
 * Replaces inline schemas scattered across 47+ route files.
 * Import from "@/lib/validation/schemas" instead of defining inline.
 *
 * Organized by domain:
 * - server: server creation/update
 * - mcp: MCP catalogue, install, config
 * - auth: API keys, keys management
 * - team: teamspaces, members
 * - billing: wallet, topup, auto-recharge
 * - admin: clients, credit, servers, mcps
 * - policies: tool policies
 * - onboarding: user onboarding
 * - preferences: user preferences
 * - webhook: webhook delivery
 * - jobs: queue jobs
 * - common: reusable primitives (uuid, email, url, slug, etc.)
 */
import { z } from "zod";

// ============================================================================
// Common Primitives
// ============================================================================

/** UUID v4 string */
export const uuidSchema = z.string().uuid();

/** Email address */
export const emailSchema = z.string().email();

/** URL with https/http */
export const urlSchema = z.string().url();

/** Slug: lowercase, hyphens only, 2-64 chars */
export const slugSchema = z
  .string()
  .min(2)
  .max(64)
  .regex(/^[a-z0-9][a-z0-9-]*[a-z0-9]$/, "slug must be lowercase, hyphens only");

/** Non-empty string with max length */
export const nonEmptyString = (max: number) => z.string().min(1).max(max);

/** Optional string with max length */
export const optionalString = (max: number) => z.string().max(max).optional();

/** Trimmed string with min/max */
export const trimmedString = (min: number, max: number) => z.string().trim().min(min).max(max);

/** Positive integer */
export const positiveInt = z.number().int().positive();

/** Non-negative integer */
export const nonNegativeInt = z.number().int().nonnegative();

/** Integer in range */
export const intRange = (min: number, max: number) => z.number().int().min(min).max(max);

/** Positive number */
export const positiveNum = z.number().positive();

/** Boolean */
export const boolSchema = z.boolean();

/** Optional boolean with default */
export const optionalBool = (def: boolean) => z.boolean().optional().default(def);

/** ISO datetime string */
export const isoDateTimeSchema = z.string().datetime();

/** JSON-serializable object */
export const jsonObjectSchema = z.record(z.unknown());

// ============================================================================
// Server Schemas
// ============================================================================

export const createServerSchema = z.object({
  name: nonEmptyString(80),
  slug: slugSchema.optional(),
  boxSize: z.enum(["small", "medium", "large"]).optional(),
  region: optionalString(40),
  hostType: z.enum(["upstash_box", "local_agent"]).optional(),
});

export const updateServerSchema = z.object({
  name: optionalString(80),
  boxSize: z.enum(["small", "medium", "large"]).optional(),
});

// ============================================================================
// MCP Schemas
// ============================================================================

/** Config schema shape for MCP configuration */
export const configSchemaShape = z.object({
  properties: z
    .record(
      z.object({
        type: z.enum(["string", "number", "boolean"]),
        required: z.boolean().optional().default(false),
        description: z.string().optional(),
        secret: z.boolean().optional().default(false),
      })
    )
    .default({}),
});

/** Inferred type for config schema shape */
export type ConfigSchemaShape = z.infer<typeof configSchemaShape>;

export const createMcpServerSchema = z.object({
  slug: slugSchema,
  name: nonEmptyString(120),
  description: optionalString(2000).default(""),
  repoUrl: urlSchema.optional(),
  runtime: z.enum([
    "node",
    "node-alpine",
    "python",
    "python-alpine",
    "go",
    "golang-alpine",
    "ruby",
    "rust",
  ]),
  installCmd: z
    .string()
    .min(1)
    .max(500)
    .refine((v) => !/[`;|&<>()\n\r\\]/.test(v), {
      message: "Command may not contain shell metacharacters ( ` ; | & < > ( ) \\ or newlines )",
    }),
  startCmd: z
    .string()
    .min(1)
    .max(500)
    .refine((v) => !/[`;|&<>()\n\r\\]/.test(v), {
      message: "Command may not contain shell metacharacters ( ` ; | & < > ( ) \\ or newlines )",
    }),
  version: z.string().min(1).max(40).default("latest"),
  configSchema: z
    .object({
      properties: z
        .record(
          z.object({
            type: z.enum(["string", "number", "boolean"]),
            required: z.boolean().optional().default(false),
            description: z.string().optional(),
            secret: z.boolean().optional().default(false),
          })
        )
        .default({}),
    })
    .optional(),
  isPublic: z.boolean().optional().default(false),
});

export const installMcpSchema = z.object({
  mcpServerId: z.string().min(1),
  config: z.record(z.union([z.string(), z.number(), z.boolean()])).default({}),
});

export const updateUserServerSchema = z
  .object({
    enabled: z.boolean().optional(),
    config: z.record(z.union([z.string(), z.number(), z.boolean()])).optional(),
  })
  .refine((v) => v.enabled !== undefined || v.config !== undefined, {
    message: "Provide either 'enabled' or 'config'",
  });

export function validateConfigAgainstSchema(
  config: Record<string, unknown>,
  schema: { properties?: Record<string, { type: string; required?: boolean }> }
): { ok: true } | { ok: false; error: string } {
  for (const [key, def] of Object.entries(schema.properties ?? {})) {
    const val = config[key];
    if (def.required && (val === undefined || val === null || val === "")) {
      return { ok: false, error: `Missing required config key: ${key}` };
    }
    if (val !== undefined && typeof val !== def.type) {
      return { ok: false, error: `Config key ${key} must be ${def.type}` };
    }
  }
  return { ok: true };
}

// ============================================================================
// Auth / API Key Schemas
// ============================================================================

export const createApiKeySchema = z.object({
  name: optionalString(80),
  serverId: optionalString(64),
  externalUserId: z.string().max(512).nullable().optional(),
  scope: z.enum(["full", "mcp_proxy"]).optional().default("full"),
  expiresInDays: z.number().int().positive().optional(),
});

export const rotateApiKeySchema = z.object({
  name: optionalString(80),
});

export const apiKeyIdParamSchema = z.object({
  id: uuidSchema,
});

// ============================================================================
// Team / Teamspace Schemas
// ============================================================================

export const createTeamspaceSchema = z.object({
  name: nonEmptyString(80),
});

export const inviteTeamMemberSchema = z.object({
  email: emailSchema,
  role: z.enum(["owner", "admin", "member"]).optional().default("member"),
});

export const updateTeamMemberSchema = z.object({
  role: z.enum(["owner", "admin", "member"]),
});

export const teamspaceIdParamSchema = z.object({
  id: uuidSchema,
});

export const teamMemberIdParamSchema = z.object({
  id: uuidSchema,
  userId: uuidSchema,
});

// ============================================================================
// Billing / Wallet Schemas
// ============================================================================

export const walletTopupSchema = z.object({
  amountEur: z.union([z.number(), z.string()]),
  saveCard: z.boolean().optional(),
});

export const autoRechargeSchema = z.object({
  enabled: z.boolean().optional(),
  thresholdEur: positiveNum.optional(),
  amountEur: positiveNum.optional(),
  monthlyCapEur: positiveNum.optional(),
  updateCard: z.boolean().optional(),
});

export const adminCreditSchema = z.object({
  reason: trimmedString(3, 200),
  requestId: uuidSchema,
  expiresInDays: intRange(1, 365).optional(),
});

export const checkoutStartSchema = z.object({
  priceId: z.string().min(1),
  mode: z.enum(["subscription", "payment"]).optional().default("subscription"),
  successUrl: urlSchema.optional(),
  cancelUrl: urlSchema.optional(),
  promoCode: z.string().optional(),
});

// ============================================================================
// Admin Schemas
// ============================================================================

export const adminClientCreditSchema = z.object({
  reason: trimmedString(3, 200),
  requestId: uuidSchema,
  expiresInDays: intRange(1, 365).optional(),
});

export const adminServerCreateSchema = z.object({
  name: nonEmptyString(80),
  slug: slugSchema.optional(),
  boxSize: z.enum(["small", "medium", "large"]).optional(),
  region: optionalString(40),
});

export const adminServerUpdateSchema = z.object({
  name: optionalString(80),
  boxSize: z.enum(["small", "medium", "large"]).optional(),
  region: optionalString(40),
});

export const adminMcpInstallSchema = z.object({
  mcpServerId: uuidSchema,
  config: z.record(z.union([z.string(), z.number(), z.boolean()])).default({}),
});

// ============================================================================
// Policies / Tool Policies
// ============================================================================

export const toolPolicySchema = z
  .object({
    mode: z.enum(["all", "read_only", "allow_list"]),
    allow: z.array(z.string()).optional(),
    deny: z.array(z.string()).optional(),
  })
  .refine(
    (v) => {
      if (v.mode === "allow_list" && (!v.allow || v.allow.length === 0)) {
        return false;
      }
      return true;
    },
    { message: "allow_list mode requires at least one tool in 'allow'" }
  );

export const MAX_POLICY_TOOLS = 500;

// ============================================================================
// Onboarding / Preferences
// ============================================================================

export const onboardingPatchSchema = z.object({
  markCompleted: z.boolean().optional().default(false),
});

export const preferencesSchema = z.object({
  emailNudges: z.boolean(),
});

// ============================================================================
// Webhook Schemas
// ============================================================================

export const webhookDeliverySchema = z.object({
  deliveryId: uuidSchema,
});

export const webhookEmitSchema = z.object({
  event: z.string().min(1),
  payload: jsonObjectSchema,
  userId: uuidSchema.optional(),
});

// ============================================================================
// Job Schemas
// ============================================================================

export const jobProvisionServerSchema = z.object({
  type: z.literal("provision-server"),
  serverId: uuidSchema,
});

export const jobDestroyServerSchema = z.object({
  type: z.literal("destroy-server"),
  serverId: uuidSchema,
});

export const jobInstallMcpSchema = z.object({
  type: z.literal("install-mcp"),
  userServerId: uuidSchema,
});

export const jobUninstallMcpSchema = z.object({
  type: z.literal("uninstall-mcp"),
  boxId: z.string().nullable(),
  serverId: uuidSchema,
  slug: z.string().min(1),
  port: z.number().nullable(),
});

export const jobDisableMcpSchema = z.object({
  type: z.literal("disable-mcp"),
  userServerId: uuidSchema,
});

export const jobReconfigureMcpSchema = z.object({
  type: z.literal("reconfigure-mcp"),
  userServerId: uuidSchema,
});

export const jobReconcileHealthSchema = z.object({
  type: z.literal("reconcile-health"),
});

export const jobUpgradeNudgesSchema = z.object({
  type: z.literal("upgrade-nudges"),
});

export const jobPurgeRetentionSchema = z.object({
  type: z.literal("purge-retention"),
});

export const jobWebhookDeliverSchema = z.object({
  type: z.literal("webhook-deliver"),
  deliveryId: uuidSchema,
});

export const jobMeterBoxesSchema = z.object({
  type: z.literal("meter-boxes"),
});

export const jobWalletEnforceSchema = z.object({
  type: z.literal("wallet-enforce"),
});

export const jobWalletExpirySchema = z.object({
  type: z.literal("wallet-expiry"),
});

export const jobSchema = z.discriminatedUnion("type", [
  jobProvisionServerSchema,
  jobDestroyServerSchema,
  jobInstallMcpSchema,
  jobUninstallMcpSchema,
  jobDisableMcpSchema,
  jobReconfigureMcpSchema,
  jobReconcileHealthSchema,
  jobUpgradeNudgesSchema,
  jobPurgeRetentionSchema,
  jobWebhookDeliverSchema,
  jobMeterBoxesSchema,
  jobWalletEnforceSchema,
  jobWalletExpirySchema,
]);

export type Job = z.infer<typeof jobSchema>;

// ============================================================================
// Helpers
// ============================================================================

/** Convert a name to a valid slug */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

/** Validate and parse request body with a schema */
export async function parseBody<T extends z.ZodTypeAny>(
  req: Request,
  schema: T
): Promise<{ ok: true; data: z.infer<T> } | { ok: false; error: string }> {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join(", "),
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return { ok: false, error: "Invalid JSON body" };
  }
}

/** Validate query parameters */
export function parseQuery<T extends z.ZodTypeAny>(
  searchParams: URLSearchParams,
  schema: T
): { ok: true; data: z.infer<T> } | { ok: false; error: string } {
  const obj: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    obj[key] = value;
  });
  const parsed = schema.safeParse(obj);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join(", "),
    };
  }
  return { ok: true, data: parsed.data };
}
