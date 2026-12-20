import { type NextRequest, NextResponse } from "next/server";
import { jsonError, serverError } from "@/lib/errors";
import { requireAdmin } from "@/lib/admin/prospects-lib";
import { syncMetricoolAccounts } from "@/lib/social/sync";
import { auditSocial } from "@/lib/social/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// "Sync now": pulls Metricool for every linked account, or { accountId } only.
export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;

  const body = (await req.json().catch(() => ({}))) as { accountId?: unknown };
  const accountId = typeof body.accountId === "string" ? body.accountId : undefined;
  try {
    const result = await syncMetricoolAccounts(new Date(), { accountId });
    if (!result.configured) {
      return jsonError(
        503,
        "Metricool is not configured: set METRICOOL_USER_TOKEN and METRICOOL_USER_ID.",
        result
      );
    }
    auditSocial(req, admin.userId, "admin.social.sync", accountId ?? null, {
      accounts: result.accounts,
      failed: result.failed,
    });
    return NextResponse.json(result);
  } catch (err) {
    console.error("[admin/social] sync failed", err);
    return serverError("The sync failed.");
  }
}
