import { type NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { socialAccounts, socialPosts } from "@/db/schema";
import { badRequest, notFound } from "@/lib/errors";
import { requireAdmin } from "@/lib/admin/prospects-lib";
import { parsePostInput } from "@/lib/social/input";
import { dayKey } from "@/lib/social/metrics";
import { upsertPosts } from "@/lib/social/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// Adds a post by hand, or updates its stats when its link was entered before.
export async function POST(req: NextRequest, { params }: Ctx) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;

  const db = getDb();
  const [account] = await db
    .select({ id: socialAccounts.id })
    .from(socialAccounts)
    .where(eq(socialAccounts.id, id));
  if (!account) return notFound("Account not found");

  const now = new Date();
  const parsed = parsePostInput(await req.json().catch(() => ({})), dayKey(now), randomUUID);
  if (!parsed.ok) return badRequest(parsed.error);

  await upsertPosts(id, [{ ...parsed.value, source: "manual" }], now);
  return NextResponse.json({ ok: true, externalId: parsed.value.externalId }, { status: 201 });
}

// Removes one post entered by hand (?postId=). Synced posts come back on the
// next sync, so only manual ones can be removed.
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const postId = req.nextUrl.searchParams.get("postId");
  if (!postId) return badRequest("postId is required");

  const rows = await getDb()
    .delete(socialPosts)
    .where(
      and(
        eq(socialPosts.accountId, id),
        eq(socialPosts.id, postId),
        eq(socialPosts.source, "manual")
      )
    )
    .returning({ id: socialPosts.id });
  return rows.length ? NextResponse.json({ ok: true }) : notFound("No manual post with that id");
}
