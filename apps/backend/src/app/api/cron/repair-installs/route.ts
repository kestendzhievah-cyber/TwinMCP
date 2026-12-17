import { NextResponse } from "next/server";
import { cronRoute } from "@/lib/cron-route";
import { serverError } from "@/lib/errors";
import { runRepairInstalls } from "@/lib/mcp/repair-installs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Re-enqueues MCP installs that never completed (enabled, no bridge
// endpoint, on a running box server, older than 15 minutes), with a small
// per-row attempt budget (lib/mcp/repair-installs.ts). The in-app scheduler
// runs it every 10 minutes; this route is the manual trigger.

async function run() {
  try {
    return NextResponse.json({ ok: true, ...(await runRepairInstalls()) });
  } catch (err) {
    console.error("[cron/repair-installs]", err);
    return serverError("Install repair run failed.");
  }
}

export const { GET, POST } = cronRoute(run);
