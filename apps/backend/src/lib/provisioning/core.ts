/**
 * Provisioning Core — shared logic for server and MCP lifecycle.
 *
 * This module consolidates the provisioning primitives used by both:
 * - Self-serve user paths (dashboard → servers, mcps)
 * - Admin white-glove paths (admin/clients/[id]/servers, mcps)
 *
 * All functions are pure infrastructure — no HTTP concerns, no auth checks.
 * Callers (routes, jobs) handle auth, quotas, plan gates, and audit.
 */
import { eq, and, ne } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getDb } from "@/db";
import { servers, userServers, mcpServers } from "@/db/schema/platform";
import {
  assertComputeAllowed,
  isInsufficientCreditError,
  TWINMCP_DOCS_SLUG,
} from "@/lib/provisioning";
import { encryptConfig } from "@/lib/crypto/config-encryption";
import { trackServer } from "@/lib/analytics/server";
import { logAudit } from "@/lib/audit/log";
import { enqueue } from "@/lib/queue/qstash";

/**
 * Create a server record in the database.
 * Shared by self-serve and admin paths.
 */
export interface CreateServerOptions {
  userId: string;
  name: string;
  slug: string;
  hostType: "upstash_box" | "local_agent" | "external_url";
  boxSize?: "small" | "medium" | "large";
  region?: string | null;
  initialStatus: "provisioning" | "stopped" | "running";
  actorIp?: string;
  actorUserId?: string; // for audit (admin acting on behalf of user)
}

export async function createServerRecord(opts: CreateServerOptions): Promise<string> {
  const db = getDb();
  const id = randomUUID();

  await db.insert(servers).values({
    id,
    userId: opts.userId,
    name: opts.name,
    slug: opts.slug,
    hostType: opts.hostType,
    boxSize: opts.boxSize ?? "small",
    region: opts.region ?? null,
    status: opts.initialStatus,
  });

  // Auto-install twinmcp-docs (control-plane proxy) for box servers
  if (opts.hostType === "upstash_box") {
    const [docsMcp] = await db
      .select({ id: mcpServers.id })
      .from(mcpServers)
      .where(eq(mcpServers.slug, TWINMCP_DOCS_SLUG))
      .limit(1);
    if (docsMcp) {
      try {
        const empty = encryptConfig({});
        await db.insert(userServers).values({
          id: randomUUID(),
          userId: opts.userId,
          serverId: id,
          mcpServerId: docsMcp.id,
          configCiphertext: empty.ciphertext,
          configIv: empty.iv,
          configTag: empty.tag,
          enabled: true,
        });
      } catch (autoInstallErr) {
        console.warn(
          `[provisioning] auto-install of ${TWINMCP_DOCS_SLUG} skipped for server ${id}:`,
          autoInstallErr instanceof Error ? autoInstallErr.message : autoInstallErr
        );
      }
    } else {
      console.warn(`[provisioning] ${TWINMCP_DOCS_SLUG} not in catalog — run pnpm seed:mcps`);
    }
  }

  // Audit log (actor = admin if provided, else the user)
  logAudit({
    userId: opts.userId,
    action: opts.actorUserId ? "admin.server.create" : "server.create",
    targetType: "server",
    targetId: id,
    metadata: {
      slug: opts.slug,
      hostType: opts.hostType,
      ...(opts.hostType === "upstash_box" && { boxSize: opts.boxSize }),
      ...(opts.actorUserId && { actorAdminId: opts.actorUserId }),
    },
    ip: opts.actorIp,
  });

  return id;
}

/**
 * Enqueue provisioning job for a box server.
 * Returns the job mode for the response.
 */
export async function enqueueProvisioning(serverId: string): Promise<{ mode: string }> {
  const result = await enqueue({ type: "provision-server", serverId });
  return { mode: result.mode };
}

/**
 * Track server creation analytics.
 */
export async function trackServerCreation(opts: {
  userId: string;
  serverId: string;
  hostType: string;
  boxSize?: string | null;
  plan: string;
  funded: boolean;
  source: "dashboard" | "onboarding";
}): Promise<void> {
  trackServer({
    event: "server_created",
    distinctId: opts.userId,
    properties: {
      serverId: opts.serverId,
      hostType: opts.hostType,
      boxSize: opts.hostType === "upstash_box" ? opts.boxSize : null,
      plan: opts.plan,
      funded: opts.funded,
      source: opts.source,
    },
  });
}

/**
 * Check if user can create a server (credit check).
 * Throws InsufficientCreditError if not allowed.
 */
export async function checkServerComputeAllowed(userId: string): Promise<void> {
  try {
    await assertComputeAllowed(userId);
  } catch (err) {
    if (isInsufficientCreditError(err)) throw err;
    console.error("[provisioning] credit check failed:", err);
    throw err;
  }
}

/**
 * Get user entitlements for plan/quota checks.
 */
export async function getUserEntitlements(userId: string) {
  const { getEntitlements } = await import("@/lib/wallet/entitlements");
  return getEntitlements(userId);
}

/**
 * MCP Install Options — shared between self-serve and admin.
 */
export interface InstallMcpOptions {
  userId: string;
  serverId: string;
  mcpServerId: string;
  config: Record<string, unknown>;
  actorUserId?: string; // admin acting on behalf
  actorIp?: string;
  isLocal?: boolean; // derived from server.hostType
}

/**
 * Install an MCP on a server (DB record + enqueue job).
 * Shared by self-serve and admin paths.
 */
export async function installMcpRecord(opts: InstallMcpOptions): Promise<string> {
  const db = getDb();
  const { userId, serverId, mcpServerId, config, actorUserId, actorIp, isLocal = false } = opts;

  // Encrypt config
  const encrypted = encryptConfig(config);
  const id = randomUUID();

  await db.insert(userServers).values({
    id,
    userId,
    serverId,
    mcpServerId,
    configCiphertext: encrypted.ciphertext,
    configIv: encrypted.iv,
    configTag: encrypted.tag,
    enabled: true,
  });

  // Audit log
  logAudit({
    userId,
    action: actorUserId ? "admin.mcp.install" : "mcp.install",
    targetType: "user_server",
    targetId: id,
    metadata: {
      serverId,
      mcpServerId,
      ...(actorUserId && { actorAdminId: actorUserId }),
    },
    ip: actorIp,
  });

  // Emit webhook and track analytics (self-serve only)
  if (!actorUserId) {
    const { emitWebhookEvent } = await import("@/lib/webhooks/emit");
    const [server, mcp] = await Promise.all([
      db.select().from(servers).where(eq(servers.id, serverId)).limit(1),
      db.select().from(mcpServers).where(eq(mcpServers.id, mcpServerId)).limit(1),
    ]);
    if (server[0] && mcp[0]) {
      emitWebhookEvent(userId, "mcp.installed", {
        serverId,
        serverSlug: server[0].slug,
        userServerId: id,
        mcpServerId: mcp[0].id,
        mcpSlug: mcp[0].slug,
        mcpName: mcp[0].name,
      });

      trackServer({
        event: "mcp_installed",
        distinctId: userId,
        properties: {
          mcpSlug: mcp[0].slug,
          serverId,
          hostMode: mcp[0].hostMode,
          isOfficial: mcp[0].isOfficial,
          configKeys: Object.keys(config).length,
        },
      });
    }
  }

  // Enqueue box job (if not local)
  if (!isLocal) {
    await enqueue({ type: "install-mcp", userServerId: id }).catch((err) =>
      console.error(`[provisioning] enqueue install-mcp ${id} failed:`, err)
    );
  }

  return id;
}

/**
 * Validate MCP install request (config, capacity, host-mode match).
 * Shared validation logic for both paths.
 */
export interface ValidateMcpInstallOptions {
  server: { id: string; hostType: string; boxSize: string; userId: string };
  mcp: {
    id: string;
    slug: string;
    hostMode: "box" | "local";
    configSchema: any;
    isOfficial: boolean;
    isPublic: boolean;
    startCmd: string;
  };
  config: Record<string, unknown>;
  userId: string;
  isAdmin: boolean;
}

export type ValidateMcpInstallResult =
  | { ok: true }
  | {
      ok: false;
      error:
        | "host_mode_mismatch"
        | "capacity_exceeded"
        | "config_invalid"
        | "vault_refs_not_allowed"
        | "promo_restricted";
      message: string;
      cap?: number;
    };

export async function validateMcpInstall(
  opts: ValidateMcpInstallOptions
): Promise<ValidateMcpInstallResult> {
  const { server, mcp, config, userId, isAdmin } = opts;

  // Host mode must match
  const isLocal = server.hostType === "local_agent";
  if (isLocal !== (mcp.hostMode === "local")) {
    return {
      ok: false,
      error: "host_mode_mismatch",
      message: isLocal
        ? "This tool runs in a cloud box — install it on a standard server, not a local-agent one."
        : "This tool runs locally via the agent — install it on a local-agent server.",
    };
  }

  // Capacity check for box servers
  if (!isLocal && mcp.slug !== TWINMCP_DOCS_SLUG) {
    const { maxMcpsForBoxSize } = await import("@/lib/plan-features");
    const cap = maxMcpsForBoxSize(server.boxSize as "small" | "medium" | "large");
    const db = getDb();
    const { count } = await import("drizzle-orm");
    const [tally] = await db
      .select({ n: count() })
      .from(userServers)
      .innerJoin(mcpServers, eq(mcpServers.id, userServers.mcpServerId))
      .where(
        and(
          eq(userServers.serverId, server.id),
          eq(userServers.enabled, true),
          ne(mcpServers.slug, TWINMCP_DOCS_SLUG)
        )
      );
    if ((tally?.n ?? 0) >= cap) {
      return {
        ok: false,
        error: "capacity_exceeded",
        message: `A ${server.boxSize} box can run up to ${cap} MCPs at once. Remove one, or create a server with a larger box.`,
        cap,
      };
    }
  }

  // Config schema validation
  const { configSchemaShape, validateConfigAgainstSchema } = await import(
    "@/lib/validation/platform"
  );
  const schemaParse = configSchemaShape.safeParse(mcp.configSchema);
  if (!schemaParse.success) {
    console.error("[provisioning] catalog entry has invalid configSchema", mcp.id);
    return { ok: false, error: "config_invalid", message: "Catalog entry is malformed" };
  }
  const validation = validateConfigAgainstSchema(config, schemaParse.data);
  if (!validation.ok) {
    return { ok: false, error: "config_invalid", message: validation.error };
  }

  // Vault references: only owner may set them (not admin)
  if (!isAdmin) {
    const { collectSecretRefs } = await import("@/lib/vault/refs");
    if (collectSecretRefs(config).length > 0) {
      return {
        ok: false,
        error: "vault_refs_not_allowed",
        message: "Secret references ({{secret:NAME}}) can only be set by the account owner.",
      };
    }
  }

  // Promo-only restrictions (self-serve only)
  if (!isAdmin) {
    const { canUseMcpOnPromo, PROMO_LOCKED_MCP_MESSAGE } = await import("@/lib/wallet/eligibility");
    if (!canUseMcpOnPromo(mcp.slug, { startCmd: mcp.startCmd, isOfficial: mcp.isOfficial })) {
      const { getEntitlements } = await import("@/lib/wallet/entitlements");
      const me = await getEntitlements(userId);
      if (!me || me.promoOnly) {
        return { ok: false, error: "promo_restricted", message: PROMO_LOCKED_MCP_MESSAGE };
      }
    }
  }

  return { ok: true };
}
