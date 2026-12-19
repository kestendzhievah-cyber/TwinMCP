import { createHash, timingSafeEqual } from "crypto";
import { type NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/prospects-lib";
import { syncMetricoolAccounts } from "@/lib/social/sync";
import { serverError } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Daily Metricool sync of the admin social tracking page. The in-process
// scheduler runs the same function (job "social-sync"); this route is the
// manual / external trigger.
//
// Auth: Bearer CRON_SECRET (constant-time compare) on POST or GET; an admin
// session on POST only (a state-changing GET with cookie auth could be
// triggered by any link).

function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

function hasCronSecret(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`);
}

async function run() {
  try {
    const r = await syncMetricoolAccounts(new Date());
    // Counts only: the per-account errors stay on the accounts (admin page).
    return NextResponse.json({
      ok: r.failed === 0,
      configured: r.configured,
      accounts: r.accounts,
      synced: r.synced,
      failed: r.failed,
      snapshots: r.snapshots,
      posts: r.posts,
    });
  } catch (err) {
    console.error("[cron/social-sync]", err);
    return serverError("Social sync failed.");
  }
}

export async function POST(req: NextRequest) {
  if (!hasCronSecret(req)) {
    const admin = await requireAdmin(req);
    if (admin instanceof NextResponse) return admin;
  }
  return run();
}

export async function GET(req: NextRequest) {
  if (!hasCronSecret(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  return run();
}
