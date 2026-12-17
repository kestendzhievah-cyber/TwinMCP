import { NextResponse } from "next/server";
import { cronRoute } from "@/lib/cron-route";
import { purgeExpiredRecords } from "@/lib/activity/purge";
import { serverError } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Daily retention purge: tool-call activity past the owner's plan retention
// (Free 7 days, Pro 90) and audit-log rows past the plan's audit retention
// (90 days). Schedule it once a day (POST with Authorization: Bearer
// <CRON_SECRET>), or the "purge-retention" QStash job. Batched and time-boxed:
// `truncated: true` means the next run continues.

async function purge() {
  try {
    const result = await purgeExpiredRecords();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[cron/purge]", err);
    return serverError("Retention purge failed.");
  }
}

export const { GET, POST } = cronRoute(purge);
