import { NextResponse } from "next/server";
import { computeAttention } from "@/lib/admin/attention";
import { buildDigestEmail } from "@/lib/admin/digest-email";
import { sendAdminDigest } from "@/lib/email";
import { adminEmails } from "@/lib/admin";
import { cronRoute } from "@/lib/cron-route";
import { serverError } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function run() {
  const to = process.env.DIGEST_EMAIL ?? adminEmails()[0];
  if (!to) return serverError("Aucun destinataire (DIGEST_EMAIL ou ADMIN_EMAILS).");

  try {
    const data = await computeAttention();
    const { subject, html } = buildDigestEmail(data);
    await sendAdminDigest(to, subject, html);
    return NextResponse.json({ ok: true, sentTo: to, total: data.counts.total });
  } catch (err) {
    console.error("[digest]", err);
    return serverError("Échec de l'envoi (RESEND_API_KEY configuré ?).");
  }
}

export const { GET, POST } = cronRoute(run);
