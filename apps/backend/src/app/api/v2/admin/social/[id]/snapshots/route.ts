import { type NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { socialAccounts, socialSnapshots } from "@/db/schema";
import { badRequest, notFound } from "@/lib/errors";
import { requireAdmin } from "@/lib/admin/prospects-lib";
import { parseSnapshotInput } from "@/lib/social/input";
import { dayKey, isDayKey } from "@/lib/social/metrics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function accountExists(id: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ id: socialAccounts.id })
    .from(socialAccounts)
    .where(eq(socialAccounts.id, id));
  return Boolean(row);
}

// Records the follower count of one day by hand (replaces that day's value).
export async function POST(req: NextRequest, { params }: Ctx) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  if (!(await accountExists(id))) return notFound("Account not found");

  const now = new Date();
  const parsed = parseSnapshotInput(await req.json().catch(() => ({})), dayKey(now));
  if (!parsed.ok) return badRequest(parsed.error);
  const { day, followers, postsTotal } = parsed.value;

  const [row] = await getDb()
    .insert(socialSnapshots)
    .values({ id: randomUUID(), accountId: id, day, followers, postsTotal, source: "manual" })
    .onConflictDoUpdate({
      target: [socialSnapshots.accountId, socialSnapshots.day],
      set: {
        followers: sql`excluded.followers`,
        postsTotal: sql`excluded.posts_total`,
        source: sql`excluded.source`,
        updatedAt: now,
      },
    })
    .returning();
  return NextResponse.json(row, { status: 201 });
}

// Removes one day's snapshot (?day=YYYY-MM-DD), to correct a typo.
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const day = req.nextUrl.searchParams.get("day");
  if (!isDayKey(day)) return badRequest("day must be a date (YYYY-MM-DD)");

  const rows = await getDb()
    .delete(socialSnapshots)
    .where(and(eq(socialSnapshots.accountId, id), eq(socialSnapshots.day, day)))
    .returning({ id: socialSnapshots.id });
  return rows.length ? NextResponse.json({ ok: true }) : notFound("No snapshot that day");
}
