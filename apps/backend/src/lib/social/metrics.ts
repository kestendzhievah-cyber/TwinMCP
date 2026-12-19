// Pure maths for the admin social tracking page (no I/O, no clock reads:
// every function takes `now` or a day key). Days are Europe/Paris calendar
// days as "YYYY-MM-DD" strings; weeks start on Monday.
//
// Definitions, shown as such on the page:
// - followers: a level (the count that day); a delta is the difference
//   between the latest snapshot and the one on or before N days earlier.
// - content numbers (views, interactions) are those of the posts PUBLISHED in
//   the period, read at their latest sync, as Metricool counts them.
// - engagement rate = interactions / views, interactions being likes +
//   comments + shares + saves; reach stands in when a post has no views.

import type { SocialPlatform, SocialPostFormat } from "@/db/schema/social";

export const SOCIAL_TIMEZONE = "Europe/Paris";
const DAY_MS = 86_400_000;

// ─── Handles ────────────────────────────────────────────────────────────────

const HANDLE_RE = /^[a-z0-9._]{1,30}$/;

/**
 * "@TwinMCP", "twinmcp", "https://www.instagram.com/twinmcp/",
 * "tiktok.com/@twinmcp?lang=fr" → "twinmcp". Null when what is left is not a
 * valid Instagram / TikTok username (letters, digits, "." and "_", 30 max).
 */
export function normalizeHandle(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let s = raw.trim().toLowerCase();
  const m = /^(?:https?:\/\/)?(?:www\.|m\.)?(?:instagram\.com|tiktok\.com)\/@?([^/?#\s]+)/.exec(s);
  if (m) s = m[1];
  s = s.replace(/^@+/, "").replace(/\/+$/, "");
  return HANDLE_RE.test(s) ? s : null;
}

export function profileUrl(platform: SocialPlatform, handle: string): string {
  return platform === "instagram"
    ? `https://www.instagram.com/${handle}/`
    : `https://www.tiktok.com/@${handle}`;
}

// ─── Link in bio + attribution ──────────────────────────────────────────────

/** The link to put in an account's bio, so its sign-ups are counted (utm_content = handle). */
export function bioLink(
  platform: SocialPlatform,
  handle: string,
  base = "https://twinmcp.fr/"
): string {
  const url = new URL(base);
  url.searchParams.set("utm_source", platform);
  url.searchParams.set("utm_medium", "social");
  url.searchParams.set("utm_campaign", "bio");
  url.searchParams.set("utm_content", handle);
  return url.toString();
}

const SOURCE_ALIASES: Record<SocialPlatform, readonly string[]> = {
  instagram: ["instagram", "ig", "insta", "instagram.com", "l.instagram.com"],
  tiktok: ["tiktok", "tt", "tiktok.com", "vm.tiktok.com"],
};

/** Every lowercase utm_source value counted as a platform (used in SQL too). */
export const SOCIAL_SOURCE_VALUES: readonly string[] = [
  ...SOURCE_ALIASES.instagram,
  ...SOURCE_ALIASES.tiktok,
];

export interface SignupAttribution {
  utm_source?: unknown;
  utm_content?: unknown;
  referrer_host?: unknown;
}

/**
 * Which platform a sign-up's first-touch attribution points to: the
 * utm_source first, then the referrer host (recorded only on visits that
 * carried utm keys). Null for anything else.
 */
export function platformOfAttribution(
  a: SignupAttribution | null | undefined
): SocialPlatform | null {
  if (!a) return null;
  const src = typeof a.utm_source === "string" ? a.utm_source.trim().toLowerCase() : "";
  for (const p of ["instagram", "tiktok"] as const) {
    if (src && SOURCE_ALIASES[p].includes(src)) return p;
  }
  const host = typeof a.referrer_host === "string" ? a.referrer_host.toLowerCase() : "";
  if (/(^|\.)instagram\.com$/.test(host)) return "instagram";
  if (/(^|\.)tiktok\.com$/.test(host)) return "tiktok";
  return null;
}

export interface SignupRow {
  createdAt: Date;
  /** users.plan: "free" = free credit only; anything else has topped up. */
  plan: string;
  attribution: SignupAttribution | null;
}

export interface SignupCounts {
  total: number;
  last7: number;
  prev7: number;
  last30: number;
  /** Of those, accounts that have made a paid top-up. */
  funded: number;
}

export interface SignupSummary {
  byPlatform: Record<SocialPlatform, SignupCounts>;
  /** "<platform>:<handle>" (from utm_content) → counts. */
  byAccount: Record<string, SignupCounts>;
  /** Last `weeks` weeks, oldest first. */
  weekly: { week: string; instagram: number; tiktok: number }[];
}

const emptyCounts = (): SignupCounts => ({ total: 0, last7: 0, prev7: 0, last30: 0, funded: 0 });

export function accountKey(platform: SocialPlatform, handle: string): string {
  return `${platform}:${handle}`;
}

export function summarizeSignups(rows: SignupRow[], now: Date, weeks = 12): SignupSummary {
  const byPlatform: Record<SocialPlatform, SignupCounts> = {
    instagram: emptyCounts(),
    tiktok: emptyCounts(),
  };
  const byAccount: Record<string, SignupCounts> = {};
  const weekKeys = lastWeeks(dayKey(now), weeks);
  const weekly = weekKeys.map((week) => ({ week, instagram: 0, tiktok: 0 }));
  const weekIndex = new Map(weekKeys.map((w, i) => [w, i]));

  for (const row of rows) {
    const platform = platformOfAttribution(row.attribution);
    if (!platform) continue;
    const age = now.getTime() - row.createdAt.getTime();
    const bump = (c: SignupCounts) => {
      c.total += 1;
      if (age >= 0 && age < 7 * DAY_MS) c.last7 += 1;
      else if (age >= 7 * DAY_MS && age < 14 * DAY_MS) c.prev7 += 1;
      if (age >= 0 && age < 30 * DAY_MS) c.last30 += 1;
      if (row.plan !== "free") c.funded += 1;
    };
    bump(byPlatform[platform]);
    const handle = normalizeHandle(row.attribution?.utm_content);
    if (handle) bump((byAccount[accountKey(platform, handle)] ??= emptyCounts()));
    const w = weekIndex.get(weekStart(dayKey(row.createdAt)));
    if (w !== undefined) weekly[w][platform] += 1;
  }
  return { byPlatform, byAccount, weekly };
}

// ─── Days and weeks ─────────────────────────────────────────────────────────

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: SOCIAL_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The Europe/Paris calendar day of an instant, "YYYY-MM-DD". */
export function dayKey(d: Date): string {
  return dayFormatter.format(d);
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isDayKey(s: unknown): s is string {
  if (typeof s !== "string" || !DAY_RE.test(s)) return false;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s;
}

/** Calendar arithmetic on day keys (no time zone involved). */
export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** Monday of the week containing `day`. */
export function weekStart(day: string): string {
  const dow = new Date(`${day}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(day, -((dow + 6) % 7));
}

/** The Mondays of the last `n` weeks up to the week of `today`, oldest first. */
export function lastWeeks(today: string, n: number): string[] {
  const current = weekStart(today);
  return Array.from({ length: n }, (_, i) => addDays(current, -7 * (n - 1 - i)));
}

// ─── Followers ──────────────────────────────────────────────────────────────

export interface FollowerPoint {
  day: string;
  followers: number;
}

/** Snapshots with a follower count, sorted by day. */
export function followerSeries(
  snapshots: { day: string; followers: number | null }[]
): FollowerPoint[] {
  return snapshots
    .filter((s): s is FollowerPoint => typeof s.followers === "number")
    .map((s) => ({ day: s.day, followers: s.followers }))
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
}

/**
 * Latest follower count minus the count on or before `days` days earlier.
 * Null when the series does not reach back that far.
 */
export function followerDelta(series: FollowerPoint[], days: number): number | null {
  if (series.length < 2) return null;
  const last = series[series.length - 1];
  const cutoff = addDays(last.day, -days);
  for (let i = series.length - 2; i >= 0; i--) {
    if (series[i].day <= cutoff) return last.followers - series[i].followers;
  }
  return null;
}

// ─── Posts ──────────────────────────────────────────────────────────────────

export interface PostStats {
  publishedAt: Date;
  format: SocialPostFormat;
  views: number | null;
  reach: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
}

export function interactions(p: PostStats): number {
  return (p.likes ?? 0) + (p.comments ?? 0) + (p.shares ?? 0) + (p.saves ?? 0);
}

/** What the rate is measured against: views, or reach when a post has no views. */
export function audienceOf(p: PostStats): number {
  if (p.views && p.views > 0) return p.views;
  if (p.reach && p.reach > 0) return p.reach;
  return 0;
}

/** Interactions / views as a fraction (0.054 = 5.4 %); null without an audience. */
export function engagementRate(p: PostStats): number | null {
  const base = audienceOf(p);
  return base > 0 ? interactions(p) / base : null;
}

export interface ContentTotals {
  posts: number;
  views: number;
  interactions: number;
  /** Sum of interactions / sum of audiences; null when nothing was seen. */
  engagementRate: number | null;
}

export function contentTotals(posts: PostStats[]): ContentTotals {
  let views = 0;
  let inter = 0;
  // The rate only counts posts that have an audience to divide by.
  let audience = 0;
  let measuredInter = 0;
  for (const p of posts) {
    views += p.views ?? 0;
    inter += interactions(p);
    const base = audienceOf(p);
    if (base > 0) {
      audience += base;
      measuredInter += interactions(p);
    }
  }
  return {
    posts: posts.length,
    views,
    interactions: inter,
    engagementRate: audience > 0 ? measuredInter / audience : null,
  };
}

/** Posts published in [from, to) (instants). */
export function publishedBetween<T extends PostStats>(posts: T[], from: Date, to: Date): T[] {
  const a = from.getTime();
  const b = to.getTime();
  return posts.filter((p) => {
    const t = p.publishedAt.getTime();
    return t >= a && t < b;
  });
}

export interface WeekContent extends ContentTotals {
  week: string;
}

/** Content published per week for the last `weeks` weeks, oldest first. */
export function weeklyContent(posts: PostStats[], now: Date, weeks = 12): WeekContent[] {
  const keys = lastWeeks(dayKey(now), weeks);
  const buckets = new Map<string, PostStats[]>(keys.map((k) => [k, []]));
  for (const p of posts) buckets.get(weekStart(dayKey(p.publishedAt)))?.push(p);
  return keys.map((week) => ({ week, ...contentTotals(buckets.get(week) ?? []) }));
}

/**
 * Best posts of a window. "views" ranks by views (reach without views); "engagement"
 * ranks by rate, among posts seen by at least `minAudience` people, so one
 * view with one like does not top the list.
 */
export function topPosts<T extends PostStats>(
  posts: T[],
  by: "views" | "engagement",
  limit = 5,
  minAudience = 100
): T[] {
  if (by === "views") {
    return [...posts]
      .filter((p) => audienceOf(p) > 0)
      .sort((a, b) => audienceOf(b) - audienceOf(a))
      .slice(0, limit);
  }
  return posts
    .filter((p) => audienceOf(p) >= minAudience)
    .map((p) => ({ p, r: engagementRate(p) ?? 0 }))
    .sort((a, b) => b.r - a.r)
    .slice(0, limit)
    .map((x) => x.p);
}

export interface FormatRow extends ContentTotals {
  format: SocialPostFormat;
  /** Average views per post of that format. */
  avgViews: number;
}

/** Per format (reel, carousel, video…), sorted by average views, best first. */
export function formatBreakdown(posts: PostStats[]): FormatRow[] {
  const by = new Map<SocialPostFormat, PostStats[]>();
  for (const p of posts) {
    const list = by.get(p.format) ?? [];
    list.push(p);
    by.set(p.format, list);
  }
  return [...by.entries()]
    .map(([format, list]) => {
      const t = contentTotals(list);
      return { format, ...t, avgViews: t.posts ? Math.round(t.views / t.posts) : 0 };
    })
    .sort((a, b) => b.avgViews - a.avgViews);
}

/** Relative change, as a fraction; null when there is no base to compare with. */
export function relativeChange(current: number, previous: number): number | null {
  if (!previous) return null;
  return (current - previous) / previous;
}
