// Database reads for the admin social page (server only).

import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { socialAccounts, socialPosts, socialSnapshots, users } from "@/db/schema";
import { metricoolConfig } from "./metricool";
import {
  addDays,
  dayKey,
  formatBreakdown,
  SOCIAL_SOURCE_VALUES,
  summarizeSignups,
  topPosts,
  weeklyContent,
  type SignupAttribution,
  type SignupRow,
} from "./metrics";
import { postRow, snapshotRow, summarizeAccount } from "./summary";
import type { DetailPayload, OverviewPayload } from "./types";

const DAY_MS = 86_400_000;

/**
 * Sign-ups whose first-touch attribution names Instagram or TikTok, in its
 * utm_source or referrer host. The SQL filter is broad; platformOfAttribution
 * decides (same alias list).
 */
export async function loadSocialSignups(): Promise<SignupRow[]> {
  const src = sql`lower(${users.metadata} #>> '{attribution,utm_source}')`;
  const host = sql`lower(${users.metadata} #>> '{attribution,referrer_host}')`;
  const rows = await getDb()
    .select({
      createdAt: users.createdAt,
      plan: users.plan,
      attribution: sql<SignupAttribution | null>`${users.metadata} -> 'attribution'`,
    })
    .from(users)
    .where(
      sql`(${src} in (${sql.join(
        SOCIAL_SOURCE_VALUES.map((v) => sql`${v}`),
        sql`, `
      )}) or ${host} like '%instagram.com' or ${host} like '%tiktok.com')`
    );
  return rows;
}

export async function loadOverview(now: Date): Promise<OverviewPayload> {
  const db = getDb();
  const accounts = await db.select().from(socialAccounts).orderBy(asc(socialAccounts.createdAt));
  const ids = accounts.map((a) => a.id);
  const today = dayKey(now);

  const [snapshots, posts, signupRows] = await Promise.all([
    ids.length
      ? db
          .select({
            accountId: socialSnapshots.accountId,
            day: socialSnapshots.day,
            followers: socialSnapshots.followers,
          })
          .from(socialSnapshots)
          .where(
            and(
              inArray(socialSnapshots.accountId, ids),
              gte(socialSnapshots.day, addDays(today, -95))
            )
          )
      : Promise.resolve([]),
    ids.length
      ? db
          .select()
          .from(socialPosts)
          .where(
            and(
              inArray(socialPosts.accountId, ids),
              gte(socialPosts.publishedAt, new Date(now.getTime() - 31 * DAY_MS))
            )
          )
      : Promise.resolve([]),
    loadSocialSignups(),
  ]);

  const signups = summarizeSignups(signupRows, now);
  return {
    metricool: { configured: metricoolConfig() !== null },
    accounts: accounts.map((a) =>
      summarizeAccount(
        a,
        snapshots.filter((s) => s.accountId === a.id),
        posts.filter((p) => p.accountId === a.id),
        signups,
        now
      )
    ),
    signups: { byPlatform: signups.byPlatform, weekly: signups.weekly },
  };
}

/** Null when the account does not exist. */
export async function loadAccountDetail(id: string, now: Date): Promise<DetailPayload | null> {
  const db = getDb();
  const [account] = await db.select().from(socialAccounts).where(eq(socialAccounts.id, id));
  if (!account) return null;

  const [snapshots, posts, signupRows] = await Promise.all([
    db
      .select()
      .from(socialSnapshots)
      .where(eq(socialSnapshots.accountId, id))
      .orderBy(asc(socialSnapshots.day)),
    db
      .select()
      .from(socialPosts)
      .where(
        and(
          eq(socialPosts.accountId, id),
          gte(socialPosts.publishedAt, new Date(now.getTime() - 180 * DAY_MS))
        )
      )
      .orderBy(desc(socialPosts.publishedAt))
      .limit(500),
    loadSocialSignups(),
  ]);

  const signups = summarizeSignups(signupRows, now);
  const last90 = posts.filter((p) => p.publishedAt.getTime() >= now.getTime() - 90 * DAY_MS);
  const summary = summarizeAccount(account, snapshots, posts, signups, now);
  return {
    metricool: { configured: metricoolConfig() !== null },
    account: summary,
    followers: snapshots
      .filter((s) => typeof s.followers === "number")
      .map((s) => ({ day: s.day, followers: s.followers as number })),
    weekly: weeklyContent(posts, now, 12),
    topByViews: topPosts(last90, "views", 5).map(postRow),
    topByEngagement: topPosts(last90, "engagement", 5).map(postRow),
    formats: formatBreakdown(last90),
    posts: posts.slice(0, 200).map(postRow),
    snapshots: snapshots.slice(-30).reverse().map(snapshotRow),
  };
}
