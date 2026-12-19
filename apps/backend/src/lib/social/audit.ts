import { randomUUID } from "node:crypto";
import { getDb } from "@/db";
import { auditLogs } from "@/db/schema";
import { trustedClientIp } from "@/lib/net/client-ip";

export type SocialAuditAction =
  | "admin.social.account_create"
  | "admin.social.account_delete"
  | "admin.social.sync";

/**
 * One audit_logs row under the acting admin (same table as lib/audit, whose
 * action union has no admin actions, like the admin credit route). Best
 * effort: never throws, never blocks the response.
 */
export function auditSocial(
  req: Request,
  adminUserId: string,
  action: SocialAuditAction,
  targetId: string | null,
  metadata: Record<string, unknown> = {}
): void {
  void getDb()
    .insert(auditLogs)
    .values({
      id: randomUUID(),
      userId: adminUserId,
      action,
      targetType: "social_account",
      targetId,
      ip: trustedClientIp(req),
      metadata,
    })
    .catch((err: unknown) => console.error("[admin/social] audit failed", err));
}
