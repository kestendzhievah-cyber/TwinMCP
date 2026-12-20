import { type NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { socialAccounts } from "@/db/schema";
import { badRequest, jsonError, serverError } from "@/lib/errors";
import { requireAdmin } from "@/lib/admin/prospects-lib";
import { parseAccountInput } from "@/lib/social/input";
import { loadOverview } from "@/lib/social/store";
import { auditSocial } from "@/lib/social/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Admin social tracking: the followed accounts with their summary, and the
// sign-ups that came from Instagram and TikTok.
export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  try {
    return NextResponse.json(await loadOverview(new Date()));
  } catch (err) {
    console.error("[admin/social] overview failed", err);
    return serverError("Could not load the social accounts.");
  }
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;

  const parsed = parseAccountInput(await req.json().catch(() => ({})));
  if (!parsed.ok) return badRequest(parsed.error);
  const input = parsed.value;

  const db = getDb();
  const [existing] = await db
    .select({ id: socialAccounts.id })
    .from(socialAccounts)
    .where(
      and(eq(socialAccounts.platform, input.platform), eq(socialAccounts.handle, input.handle))
    );
  if (existing) {
    return jsonError(409, `@${input.handle} is already followed on ${input.platform}`, {
      id: existing.id,
    });
  }

  const [row] = await db
    .insert(socialAccounts)
    .values({ id: randomUUID(), ...input, createdBy: admin.userId })
    .onConflictDoNothing()
    .returning();
  if (!row) return jsonError(409, `@${input.handle} is already followed on ${input.platform}`);

  auditSocial(req, admin.userId, "admin.social.account_create", row.id, {
    platform: row.platform,
    handle: row.handle,
    source: row.source,
  });
  return NextResponse.json(row, { status: 201 });
}
