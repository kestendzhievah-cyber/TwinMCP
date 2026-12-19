// Metricool → database sync for the admin social page (server only).
//
// Each run backfills the follower curve from the day after the last synced
// day (3 days of overlap, Metricool settles late) or 90 days on the first
// run, and re-reads the posts of the last 35 days (90 on the first run),
// whose stats keep growing. Upserts only: a run never deletes anything, so
// running it twice, or after a gap, is safe. Called daily by the in-process
// scheduler (job "social-sync") and by the page's "Sync now".

import { randomUUID } from "node:crypto";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { socialAccounts, socialPosts, socialSnapshots, type SocialAccount } from "@/db/schema";
import { MetricoolClient, errorMessage, metricoolConfig, type MetricoolPost } from "./metricool";
import { addDays, dayKey } from "./metrics";
import type { SyncResult } from "./types";

export const SYNC_BACKFILL_DAYS = 90;
export const SYNC_POSTS_REFRESH_DAYS = 35;
const CHUNK = 200;

/** The day ranges one run asks Metricool for. */
export function syncWindow(
  lastSyncedAt: Date | null,
  lastFollowerDay: string | null,
  now: Date
): { today: string; followersFrom: string; postsFrom: string } {
  const today = dayKey(now);
  const floor = addDays(today, -SYNC_BACKFILL_DAYS);
  const resume = lastFollowerDay ? addDays(lastFollowerDay, -3) : floor;
  return {
    today,
    followersFrom: resume > floor ? resume : floor,
    postsFrom: lastSyncedAt ? addDays(today, -SYNC_POSTS_REFRESH_DAYS) : floor,
  };
}

function chunks<T>(xs: T[], n = CHUNK): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n));
  return out;
}

export async function upsertFollowerDays(
  accountId: string,
  points: { day: string; value: number }[],
  now: Date
): Promise<number> {
  const db = getDb();
  for (const part of chunks(points)) {
    await db
      .insert(socialSnapshots)
      .values(
        part.map((p) => ({
          id: randomUUID(),
          accountId,
          day: p.day,
          followers: p.value,
          source: "metricool" as const,
          updatedAt: now,
        }))
      )
      .onConflictDoUpdate({
        target: [socialSnapshots.accountId, socialSnapshots.day],
        set: {
          followers: sql`excluded.followers`,
          source: sql`excluded.source`,
          updatedAt: sql`excluded.updated_at`,
        },
      });
  }
  return points.length;
}

export async function upsertPosts(
  accountId: string,
  posts: (MetricoolPost & { source: "metricool" | "manual" })[],
  now: Date
): Promise<number> {
  const db = getDb();
  for (const part of chunks(posts)) {
    await db
      .insert(socialPosts)
      .values(part.map((p) => ({ id: randomUUID(), accountId, ...p, updatedAt: now })))
      .onConflictDoUpdate({
        target: [socialPosts.accountId, socialPosts.externalId],
        set: {
          url: sql`excluded.url`,
          caption: sql`excluded.caption`,
          format: sql`excluded.format`,
          publishedAt: sql`excluded.published_at`,
          views: sql`excluded.views`,
          reach: sql`excluded.reach`,
          likes: sql`excluded.likes`,
          comments: sql`excluded.comments`,
          shares: sql`excluded.shares`,
          saves: sql`excluded.saves`,
          source: sql`excluded.source`,
          updatedAt: sql`excluded.updated_at`,
        },
      });
  }
  return posts.length;
}

export async function syncAccount(
  account: SocialAccount,
  client: MetricoolClient,
  now: Date
): Promise<{ snapshots: number; posts: number; error: string | null }> {
  const db = getDb();
  if (account.source !== "metricool" || account.metricoolBlogId === null) {
    return { snapshots: 0, posts: 0, error: "Not linked to a Metricool brand" };
  }
  const blogId = account.metricoolBlogId;
  const [{ lastDay } = { lastDay: null }] = await db
    .select({ lastDay: sql<string | null>`max(${socialSnapshots.day})::text` })
    .from(socialSnapshots)
    .where(and(eq(socialSnapshots.accountId, account.id), eq(socialSnapshots.source, "metricool")));
  const w = syncWindow(account.lastSyncedAt, lastDay, now);

  const errors: string[] = [];
  let snapshots = 0;
  let posts = 0;
  try {
    const points = await client.followers(blogId, account.platform, w.followersFrom, w.today);
    snapshots = await upsertFollowerDays(account.id, points, now);
  } catch (err) {
    errors.push(`followers: ${errorMessage(err)}`);
  }
  try {
    const got = await client.posts(blogId, account.platform, w.postsFrom, w.today);
    posts = await upsertPosts(
      account.id,
      got.posts.map((p) => ({ ...p, source: "metricool" as const })),
      now
    );
    errors.push(...got.warnings.map((m) => `posts: ${m}`));
  } catch (err) {
    errors.push(`posts: ${errorMessage(err)}`);
  }

  const error = errors.length ? errors.join("; ").slice(0, 500) : null;
  await db
    .update(socialAccounts)
    .set({
      // A run that got nothing at all does not count as synced: the next one
      // keeps the first-run window.
      ...(snapshots > 0 || posts > 0 || !error ? { lastSyncedAt: now } : {}),
      lastSyncError: error,
      updatedAt: now,
    })
    .where(eq(socialAccounts.id, account.id));
  return { snapshots, posts, error };
}

/** Syncs every Metricool-linked account (or just `accountId`), one after the other. */
export async function syncMetricoolAccounts(
  now: Date,
  opts: { accountId?: string; client?: MetricoolClient } = {}
): Promise<SyncResult> {
  const result: SyncResult = {
    configured: false,
    accounts: 0,
    synced: 0,
    failed: 0,
    snapshots: 0,
    posts: 0,
    errors: [],
  };
  const cfg = metricoolConfig();
  const client = opts.client ?? (cfg ? new MetricoolClient(cfg) : null);
  if (!client) return result;
  result.configured = true;

  const where = and(
    eq(socialAccounts.source, "metricool"),
    isNotNull(socialAccounts.metricoolBlogId),
    opts.accountId ? eq(socialAccounts.id, opts.accountId) : undefined
  );
  const accounts = await getDb().select().from(socialAccounts).where(where);
  result.accounts = accounts.length;
  for (const account of accounts) {
    const r = await syncAccount(account, client, now);
    result.snapshots += r.snapshots;
    result.posts += r.posts;
    if (r.error) {
      result.failed += 1;
      result.errors.push({ accountId: account.id, handle: account.handle, error: r.error });
    } else {
      result.synced += 1;
    }
  }
  return result;
}
