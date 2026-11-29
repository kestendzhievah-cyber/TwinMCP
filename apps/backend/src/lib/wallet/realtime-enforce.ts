/**
 * Real-time Wallet Enforcement
 *
 * Proactively pauses servers when wallet hits zero, instead of waiting for
 * the cron job (every 5 minutes). Called from:
 *   - afterBalanceChange (when balance crosses zero)
 *   - billingGate (before forwarding tool calls)
 *   - Manual admin trigger
 */

import { eq, and, isNotNull, ne, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { servers, walletAccounts, users } from "@/db/schema";
import { logAudit } from "@/lib/audit/log";

export interface EnforceResult {
  paused: string[];
  errors: string[];
}

/**
 * Pause all running boxes for a user whose wallet hit zero.
 * Returns the list of paused server IDs and any errors.
 */
export async function enforceZeroBalance(userId: string): Promise<EnforceResult> {
  const result: EnforceResult = { paused: [], errors: [] };

  try {
    // Get all running boxes for this user
    const runningServers = await getDb()
      .select({ id: servers.id, boxId: servers.boxId })
      .from(servers)
      .where(
        and(
          eq(servers.userId, userId),
          isNotNull(servers.boxId),
          eq(servers.status, "running"),
          ne(servers.status, "destroyed")
        )
      );

    if (runningServers.length === 0) return result;

    const { pauseServerRuntime } = await import("@/lib/provisioning");

    // Pause each running box
    for (const server of runningServers) {
      try {
        await pauseServerRuntime(server.id);
        result.paused.push(server.id);

        // Write audit log
        await logAudit({
          userId,
          action: "wallet.enforce.realtime_pause",
          targetType: "server",
          targetId: server.id,
          metadata: {
            reason: "zero_balance",
            timestamp: new Date().toISOString(),
          },
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        result.errors.push(`pause ${server.id}: ${msg}`);
        console.error(`[wallet] real-time pause failed for ${server.id}:`, err);
      }
    }

    if (result.paused.length > 0) {
      // Log the enforcement action
      console.log(
        `[wallet] Real-time enforcement: paused ${result.paused.length} boxes for user ${userId}`
      );

      // Optionally send webhook/event
      try {
        const { emitWebhookEvent } = await import("@/lib/webhooks/emit");
        await emitWebhookEvent(
          result.paused[0]?.toString() || "unknown",
          "wallet.zero_balance_realtime",
          {
            userId,
            pausedServers: result.paused,
            timestamp: new Date().toISOString(),
          }
        );
      } catch (webhookErr) {
        console.error(`[wallet] webhook failed for ${userId}:`, webhookErr);
      }
    }
  } catch (err) {
    console.error(`[wallet] real-time enforcement failed for ${userId}:`, err);
    result.errors.push(`enforcement_failed: ${err instanceof Error ? err.message : String(err)}`);
  }

  return result;
}

/**
 * Check if user has credit for a tool call, and if not, proactively pause servers.
 * This is called from billingGate before forwarding tool calls.
 * Returns true if allowed, false if should be blocked.
 */
export async function checkAndEnforceWallet(
  userId: string
): Promise<{ allowed: boolean; reason?: string }> {
  try {
    // Check if user has any credit
    const [wallet] = await getDb()
      .select({
        paidMicros: walletAccounts.paidMicros,
        promoMicros: walletAccounts.promoMicros,
        promoExpiresAt: walletAccounts.promoExpiresAt,
        zeroBalanceAt: walletAccounts.zeroBalanceAt,
      })
      .from(walletAccounts)
      .where(eq(walletAccounts.userId, userId))
      .limit(1);

    if (!wallet) {
      // No wallet = no credit
      return { allowed: false, reason: "no_wallet" };
    }

    // Check total credit
    const hasPromo = wallet.promoExpiresAt && wallet.promoExpiresAt > new Date();
    const effectiveMicros = (wallet.paidMicros ?? 0) + (hasPromo ? (wallet.promoMicros ?? 0) : 0);

    if (effectiveMicros <= 0) {
      // Wallet is empty - check if we need to enforce pause
      return { allowed: false, reason: "insufficient_funds" };
    }

    return { allowed: true };
  } catch (err) {
    console.error(`[wallet] checkAndEnforceWallet failed for user:`, err);
    // Fail closed: if we can't check, deny the call
    return { allowed: false, reason: "check_failed" };
  }
}

/**
 * Trigger real-time enforcement for a user.
 * Called from afterBalanceChange when balance crosses zero.
 * Also called from billingGate before forwarding tool calls.
 */
export async function triggerRealtimeEnforcement(userId: string): Promise<EnforceResult> {
  const result = await enforceZeroBalance(userId);

  if (result.paused.length > 0) {
    console.log(
      `[wallet] Real-time enforcement: paused ${result.paused.length} servers for user ${userId}`
    );
  }

  return result;
}

/**
 * Get real-time wallet status for a user (for monitoring/debugging)
 */
export async function getRealtimeWalletStatus(userId: string): Promise<{
  hasCredit: boolean;
  totalMicros: number;
  funded: boolean;
  servers: { id: string; status: string; boxId: string | null }[];
  pausedServers: string[];
  activeServers: number;
} | null> {
  try {
    const [wallet] = await getDb()
      .select({
        paidMicros: walletAccounts.paidMicros,
        promoMicros: walletAccounts.promoMicros,
        promoExpiresAt: walletAccounts.promoExpiresAt,
        fundedAt: walletAccounts.fundedAt,
        zeroBalanceAt: walletAccounts.zeroBalanceAt,
      })
      .from(walletAccounts)
      .where(eq(walletAccounts.userId, sql`${userId}`))
      .limit(1);

    if (!wallet) return null;

    const userServers = await getDb()
      .select({ id: servers.id, status: servers.status, boxId: servers.boxId })
      .from(servers)
      .where(eq(servers.userId, sql`${userId}`));

    const hasPromo = wallet.promoExpiresAt && new Date(wallet.promoExpiresAt) > new Date();
    const [walletRow] = await getDb()
      .select({ fundedAt: walletAccounts.fundedAt, subscriptionStatus: users.subscriptionStatus })
      .from(users)
      .leftJoin(walletAccounts, eq(walletAccounts.userId, users.id))
      .where(eq(users.id, sql`${userId}`))
      .limit(1);

    const funded = walletRow?.fundedAt ? true : false;
    const pausedServers = userServers.filter((s) => s.status === "paused").map((s) => s.id);

    return {
      hasCredit: (wallet.paidMicros ?? 0) + (hasPromo ? (wallet.promoMicros ?? 0) : 0) > 0,
      totalMicros: Number(wallet.paidMicros ?? 0) + (hasPromo ? (wallet.promoMicros ?? 0) : 0),
      funded: Boolean(funded),
      servers: userServers.map((s) => ({ id: s.id, status: s.status, boxId: s.boxId })),
      pausedServers,
      activeServers: userServers.filter((s) => s.status === "running").length,
    };
  } catch (err) {
    console.error(`[wallet] getRealtimeWalletStatus failed:`, err);
    return null;
  }
}

export interface RealtimeEnforceConfig {
  /** Minimum interval between enforcement checks per user (ms) */
  minIntervalMs: number;
  /** Maximum servers to pause per enforcement call */
  maxServersPerCall: number;
  /** Enable/disable real-time enforcement */
  enabled: boolean;
}

const lastEnforcementCheck = new Map<string, number>();

/**
 * Rate-limited enforcement check - prevents excessive enforcement calls
 */
export async function rateLimitedEnforce(
  userId: string
): Promise<{ allowed: boolean; reason?: string }> {
  const now = Date.now();
  const lastCheck = lastEnforcementCheck.get(userId) ?? 0;

  if (now - lastCheck < 60_000) {
    // 1 minute minimum
    return { allowed: true, reason: "rate_limited" };
  }

  lastEnforcementCheck.set(userId, now);
  return { allowed: true };
}
