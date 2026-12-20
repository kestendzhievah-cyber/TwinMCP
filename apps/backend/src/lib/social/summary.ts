// Builds the API payload pieces from rows (pure: rows and `now` in, JSON out).

import type { SocialAccount, SocialPost, SocialSnapshot } from "@/db/schema/social";
import {
  accountKey,
  addDays,
  bioLink,
  contentTotals,
  dayKey,
  engagementRate,
  followerDelta,
  followerSeries,
  interactions,
  profileUrl,
  publishedBetween,
  type SignupCounts,
  type SignupSummary,
} from "./metrics";
import type { AccountSummary, PostRow, SnapshotRow } from "./types";

const DAY_MS = 86_400_000;

const noSignups = (): SignupCounts => ({ total: 0, last7: 0, prev7: 0, last30: 0, funded: 0 });

export function postRow(p: SocialPost): PostRow {
  return {
    id: p.id,
    url: p.url,
    caption: p.caption.slice(0, 280),
    format: p.format,
    publishedAt: p.publishedAt.toISOString(),
    views: p.views,
    reach: p.reach,
    likes: p.likes,
    comments: p.comments,
    shares: p.shares,
    saves: p.saves,
    interactions: interactions(p),
    engagementRate: engagementRate(p),
    source: p.source,
  };
}

export function snapshotRow(s: SocialSnapshot): SnapshotRow {
  return { day: s.day, followers: s.followers, postsTotal: s.postsTotal, source: s.source };
}

export function summarizeAccount(
  account: SocialAccount,
  snapshots: Pick<SocialSnapshot, "day" | "followers">[],
  posts: SocialPost[],
  signups: SignupSummary,
  now: Date
): AccountSummary {
  const series = followerSeries(snapshots);
  const latest = series.length ? series[series.length - 1] : null;
  const sparkFrom = addDays(dayKey(now), -90);
  const t = now.getTime();
  const ago = (days: number) => new Date(t - days * DAY_MS);
  return {
    id: account.id,
    platform: account.platform,
    handle: account.handle,
    label: account.label,
    kind: account.kind,
    source: account.source,
    metricoolBlogId: account.metricoolBlogId,
    notes: account.notes,
    lastSyncedAt: account.lastSyncedAt?.toISOString() ?? null,
    lastSyncError: account.lastSyncError,
    profileUrl: profileUrl(account.platform, account.handle),
    bioLink: bioLink(account.platform, account.handle),
    followers: latest?.followers ?? null,
    followersDay: latest?.day ?? null,
    followersDelta7: followerDelta(series, 7),
    followersDelta30: followerDelta(series, 30),
    last7: contentTotals(publishedBetween(posts, ago(7), now)),
    prev7: contentTotals(publishedBetween(posts, ago(14), ago(7))),
    last30: contentTotals(publishedBetween(posts, ago(30), now)),
    signups: signups.byAccount[accountKey(account.platform, account.handle)] ?? noSignups(),
    spark: series.filter((p) => p.day >= sparkFrom),
  };
}
