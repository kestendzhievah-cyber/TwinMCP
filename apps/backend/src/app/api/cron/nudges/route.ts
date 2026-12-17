import { type NextRequest, NextResponse } from "next/server";
import { cronRoute } from "@/lib/cron-route";
import { runUpgradeNudges } from "@/lib/billing/nudge-job";
import { serverError } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Daily Free → Pro nudge emails (offer + quota limit). Schedule it once a day
// (see TODO.md) or trigger the "upgrade-nudges" QStash job. `?dryRun=1` returns
// the decisions without sending anything (admins: POST it while signed in).

function wantsDryRun(req: NextRequest): boolean {
  const v = req.nextUrl.searchParams.get("dryRun");
  return v === "1" || v === "true";
}

async function run(req: NextRequest) {
  const dryRun = wantsDryRun(req);
  try {
    const result = await runUpgradeNudges({ dryRun });
    if (dryRun) {
      return NextResponse.json({
        ok: true,
        dryRun: true,
        scanned: result.scanned,
        wouldSend: result.decisions.length,
        decisions: result.decisions,
      });
    }
    return NextResponse.json({
      ok: true,
      scanned: result.scanned,
      sent: result.sent,
      errors: result.errors,
      ...(result.skipped ? { skipped: result.skipped } : {}),
      decisions: result.decisions.map((d) => ({ userId: d.userId, kind: d.kind })),
    });
  } catch (err) {
    console.error("[cron/nudges]", err);
    return serverError("Upgrade nudge job failed.");
  }
}

export const { GET, POST } = cronRoute(run);
