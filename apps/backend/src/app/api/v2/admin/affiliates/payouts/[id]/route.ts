import { type NextRequest, NextResponse } from "next/server";
import { badRequest, jsonError, serverError } from "@/lib/errors";
import { requireAdmin, str } from "@/lib/admin/prospects-lib";
import { settlePayout } from "@/lib/affiliates/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Record a payout as paid (once the transfer is made) or rejected.
// Body: { "status": "paid" | "rejected", "reference": "…" }. Moves no money.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const status = body?.status;
  if (status !== "paid" && status !== "rejected") return badRequest("Invalid status");
  const reference = str(body?.reference)?.slice(0, 200) ?? null;
  if (!reference) return badRequest("Reference required");
  try {
    const done = await settlePayout({ id, status, reference, adminId: admin.userId });
    if (!done) return jsonError(409, "This payout is already settled");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/affiliates] settle failed", err);
    return serverError();
  }
}
