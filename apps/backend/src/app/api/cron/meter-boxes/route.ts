import { NextResponse } from "next/server";
import { cronRoute } from "@/lib/cron-route";
import { runMeterBoxes } from "@/lib/wallet/compute-meter";
import { serverError } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Compute metering: diff each box's Upstash usage counters against its last
// snapshot and debit the owner's wallet (kind usage_compute). Schedule it
// every 5 minutes (Bearer CRON_SECRET), or trigger the "meter-boxes" QStash
// job. /api/health reports a blocker when it has not run for 15 minutes.
// Safe to re-run: each box's sample is claimed with a compare-and-swap, so
// overlapping runs never bill the same interval twice.

async function run() {
  try {
    const result = await runMeterBoxes();
    return NextResponse.json(result);
  } catch (err) {
    console.error("[cron/meter-boxes]", err);
    return serverError("Compute metering failed.");
  }
}

export const { GET, POST } = cronRoute(run);
