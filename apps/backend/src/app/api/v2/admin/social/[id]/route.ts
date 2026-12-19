import { type NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { socialAccounts } from "@/db/schema";
import { badRequest, notFound, serverError } from "@/lib/errors";
import { requireAdmin } from "@/lib/admin/prospects-lib";
import { parseAccountPatch } from "@/lib/social/input";
import { loadAccountDetail } from "@/lib/social/store";
import { auditSocial } from "@/lib/social/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  try {
    const detail = await loadAccountDetail(id, new Date());
    return detail ? NextResponse.json(detail) : notFound("Account not found");
  } catch (err) {
    console.error("[admin/social] detail failed", err);
    return serverError("Could not load the account.");
  }
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;

  const parsed = parseAccountPatch(await req.json().catch(() => ({})));
  if (!parsed.ok) return badRequest(parsed.error);

  const [row] = await getDb()
    .update(socialAccounts)
    .set({ ...parsed.value, updatedAt: new Date() })
    .where(eq(socialAccounts.id, id))
    .returning();
  return row ? NextResponse.json(row) : notFound("Account not found");
}

// Deletes the account with its snapshots and posts (cascade).
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;

  const [row] = await getDb().delete(socialAccounts).where(eq(socialAccounts.id, id)).returning({
    id: socialAccounts.id,
    platform: socialAccounts.platform,
    handle: socialAccounts.handle,
  });
  if (!row) return notFound("Account not found");
  auditSocial(req, admin.userId, "admin.social.account_delete", row.id, {
    platform: row.platform,
    handle: row.handle,
  });
  return NextResponse.json({ ok: true });
}
