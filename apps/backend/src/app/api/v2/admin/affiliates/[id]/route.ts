import { type NextRequest, NextResponse } from "next/server";
import { badRequest, notFound, serverError } from "@/lib/errors";
import { requireAdmin } from "@/lib/admin/prospects-lib";
import { setAffiliateStatus } from "@/lib/affiliates/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Block or unblock an affiliate's payouts: { "status": "active" | "blocked" }.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as { status?: unknown } | null;
  const status = body?.status;
  if (status !== "active" && status !== "blocked") return badRequest("Invalid status");
  try {
    if (!(await setAffiliateStatus(id, status))) return notFound("Affiliate not found");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/affiliates] status failed", err);
    return serverError();
  }
}
