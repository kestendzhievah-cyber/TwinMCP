import { type NextRequest, NextResponse } from "next/server";
import { jsonError, serverError } from "@/lib/errors";
import { requireManagementUser } from "@/lib/session";
import { adminEmails } from "@/lib/admin";
import { sendAdminDigest } from "@/lib/email";
import { AFFILIATE } from "@/lib/affiliates/program";
import { requestPayout } from "@/lib/affiliates/store";
import { formatEur, formatEurAmount } from "@/lib/wallet/pricing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REFUSALS = {
  not_affiliate: "Join the affiliate programme first",
  blocked: "Payouts are on hold for this account. Write to hello@twinmcp.fr",
  already_requested: "A payout is already being processed",
  below_minimum: `Payouts start at ${formatEurAmount(AFFILIATE.minPayoutEur)} of available commission`,
} as const;

// Ask for the available commission to be paid by bank transfer.
export async function POST(req: NextRequest) {
  const session = await requireManagementUser(req);
  if (session instanceof NextResponse) return session;
  try {
    const res = await requestPayout(session.userId);
    if (!res.ok) return jsonError(409, REFUSALS[res.reason], { code: res.reason });
    // Best effort: the request is also listed in /dashboard/admin/affiliates.
    const html = `<p>Demande de versement : ${formatEur(res.payout.amountMicros, "fr")}.</p><p><a href="https://twinmcp.fr/dashboard/admin/affiliates">Ouvrir les affiliés</a></p>`;
    for (const to of adminEmails()) {
      sendAdminDigest(to, "TwinMCP : versement affilié à traiter", html).catch((err) =>
        console.warn("[affiliates] payout notice failed", err)
      );
    }
    return NextResponse.json({ ok: true, amountMicros: res.payout.amountMicros }, { status: 201 });
  } catch (err) {
    console.error("[affiliates] payout request failed", err);
    return serverError();
  }
}
