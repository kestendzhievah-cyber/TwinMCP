import { NextResponse } from "next/server";
import { adminEmails } from "@/lib/admin";
import { cronRoute } from "@/lib/cron-route";
import { serverError } from "@/lib/errors";
import { runChurnAlerts } from "@/lib/scheduler/churn";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function run() {
  try {
    // One implementation for this route and the in-process scheduler
    // (lib/scheduler/churn.ts). Without a recipient nothing is sent and no
    // client is marked as alerted, so the next run with a recipient still
    // reports them.
    const to = process.env.DIGEST_EMAIL ?? adminEmails()[0];
    if (!to) return NextResponse.json({ alerted: 0, skipped: "no recipient", sentTo: null });
    const r = await runChurnAlerts(to);
    return NextResponse.json({ ...r, sentTo: to });
  } catch (err) {
    console.error("[churn]", err);
    return serverError("Échec de la détection churn.");
  }
}

export const { GET, POST } = cronRoute(run);
