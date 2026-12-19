// Metricool REST client for the admin social tracking page (server only).
//
// Auth, per Metricool's API docs (app.metricool.com/api/swagger.json): the
// user token in the X-Mc-Auth header, userId and blogId (the brand) as query
// parameters on every call. API access needs a Metricool plan that includes
// it (Advanced or above). Configuration:
//   METRICOOL_USER_TOKEN  Metricool > Account settings > API
//   METRICOOL_USER_ID     the userId shown next to it (or in the app URL)
//
// Endpoints used (all GET):
//   /admin/simpleProfiles             brands, with their instagram / tiktok handles
//   /v2/analytics/timelines           follower count per day
//   /v2/analytics/posts/instagram     feed posts with stats
//   /v2/analytics/reels/instagram     reels with stats
//   /v2/analytics/posts/tiktok        TikTok videos with stats
//
// The mappers are exported and pure so the response shapes are tested; every
// field is read defensively (a missing number is null, never 0).

import type { SocialPlatform, SocialPostFormat } from "@/db/schema/social";
import { SOCIAL_TIMEZONE, isDayKey } from "./metrics";

export const METRICOOL_BASE_URL = "https://app.metricool.com/api";
const TIMEOUT_MS = 20_000;

export interface MetricoolConfig {
  token: string;
  userId: string;
}

/** Null when the env does not hold both values (the page then says what to set). */
export function metricoolConfig(
  env: Record<string, string | undefined> = process.env
): MetricoolConfig | null {
  const token = env.METRICOOL_USER_TOKEN?.trim();
  const userId = env.METRICOOL_USER_ID?.trim();
  if (!token || !userId || !/^\d+$/.test(userId)) return null;
  return { token, userId };
}

export class MetricoolError extends Error {
  constructor(
    message: string,
    readonly status: number | null
  ) {
    super(message);
    this.name = "MetricoolError";
  }
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface MetricoolClientOptions {
  fetch?: FetchLike;
  baseUrl?: string;
}

/** "2026-12-19T00:00:00": the local date-time format the API takes, with `timezone`. */
export function metricoolDateTime(day: string, endOfDay = false): string {
  return `${day}T${endOfDay ? "23:59:59" : "00:00:00"}`;
}

export class MetricoolClient {
  private readonly fetchImpl: FetchLike;
  private readonly baseUrl: string;

  constructor(
    private readonly cfg: MetricoolConfig,
    opts: MetricoolClientOptions = {}
  ) {
    this.fetchImpl = opts.fetch ?? ((input, init) => fetch(input, init));
    this.baseUrl = opts.baseUrl ?? METRICOOL_BASE_URL;
  }

  async get(
    path: string,
    params: Record<string, string | number | undefined>,
    blogId?: number
  ): Promise<unknown> {
    const url = new URL(this.baseUrl + path);
    url.searchParams.set("userId", this.cfg.userId);
    if (blogId !== undefined) url.searchParams.set("blogId", String(blogId));
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) url.searchParams.set(k, String(v));
    }
    let res: Response;
    try {
      res = await this.fetchImpl(url.toString(), {
        method: "GET",
        headers: { "X-Mc-Auth": this.cfg.token, Accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
      });
    } catch (err) {
      const reason = err instanceof Error && err.name === "TimeoutError" ? "timed out" : "failed";
      throw new MetricoolError(`Metricool ${path} ${reason}`, null);
    }
    if (!res.ok) {
      // Status only: a body may echo request details.
      const hint =
        res.status === 401 || res.status === 403
          ? " (check METRICOOL_USER_TOKEN, METRICOOL_USER_ID and the plan's API access)"
          : "";
      throw new MetricoolError(`Metricool ${path} answered ${res.status}${hint}`, res.status);
    }
    try {
      return await res.json();
    } catch {
      throw new MetricoolError(`Metricool ${path} sent a body that is not JSON`, res.status);
    }
  }

  async listBrands(): Promise<MetricoolBrand[]> {
    return unwrapList(await this.get("/admin/simpleProfiles", {}))
      .map(mapBrand)
      .filter((b): b is MetricoolBrand => b !== null);
  }

  /** Follower count per day in [fromDay, toDay], oldest first. */
  async followers(
    blogId: number,
    platform: SocialPlatform,
    fromDay: string,
    toDay: string
  ): Promise<{ day: string; value: number }[]> {
    // TikTok lists "followers_count" as its account metric; Instagram's
    // account level is "followers" in Metricool's own reports. Each is tried
    // first, the other one as a fallback, until a series comes back.
    const candidates =
      platform === "tiktok" ? ["followers_count", "followers"] : ["followers", "followers_count"];
    let lastError: unknown = null;
    for (const metric of candidates) {
      try {
        const body = await this.get(
          "/v2/analytics/timelines",
          {
            network: platform,
            metric,
            subject: platform === "instagram" ? "account" : undefined,
            from: metricoolDateTime(fromDay),
            to: metricoolDateTime(toDay, true),
            timezone: SOCIAL_TIMEZONE,
          },
          blogId
        );
        const points = mapTimeline(body);
        if (points.length) return points;
      } catch (err) {
        lastError = err;
      }
    }
    if (lastError) throw lastError;
    return [];
  }

  /**
   * Posts, reels or videos published in [fromDay, toDay], with their current
   * stats. On Instagram a failed half (feed posts or reels) is a warning, not
   * a failure: the other half is still returned.
   */
  async posts(
    blogId: number,
    platform: SocialPlatform,
    fromDay: string,
    toDay: string,
    brandTimezone = SOCIAL_TIMEZONE
  ): Promise<{ posts: MetricoolPost[]; warnings: string[] }> {
    const range = {
      from: metricoolDateTime(fromDay),
      to: metricoolDateTime(toDay, true),
      timezone: SOCIAL_TIMEZONE,
    };
    if (platform === "tiktok") {
      const body = await this.get("/v2/analytics/posts/tiktok", range, blogId);
      return {
        posts: compact(unwrapList(body).map((v) => mapTikTokVideo(v, brandTimezone))),
        warnings: [],
      };
    }
    const [feed, reels] = await Promise.allSettled([
      this.get("/v2/analytics/posts/instagram", range, blogId),
      this.get("/v2/analytics/reels/instagram", range, blogId),
    ]);
    if (feed.status === "rejected" && reels.status === "rejected") throw feed.reason;
    const warnings: string[] = [];
    const posts: MetricoolPost[] = [];
    if (feed.status === "fulfilled") {
      posts.push(...compact(unwrapList(feed.value).map((p) => mapInstagramPost(p, brandTimezone))));
    } else warnings.push(errorMessage(feed.reason));
    if (reels.status === "fulfilled") {
      posts.push(
        ...compact(unwrapList(reels.value).map((r) => mapInstagramReel(r, brandTimezone)))
      );
    } else warnings.push(errorMessage(reels.reason));
    return { posts, warnings };
  }
}

/** A short message for the page and the log (never a token: the client never puts one in). */
export function errorMessage(err: unknown): string {
  if (err instanceof MetricoolError) return err.message;
  return err instanceof Error ? err.message.slice(0, 300) : "Unknown error";
}

// ─── Response mapping (pure) ────────────────────────────────────────────────

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const compact = <T>(xs: (T | null)[]): T[] => xs.filter((x): x is T => x !== null);

/** v2 lists come as {metadata, page, data: [...]}; older endpoints as a bare array. */
export function unwrapList(body: unknown): unknown[] {
  if (Array.isArray(body)) return body;
  if (isObj(body) && Array.isArray(body.data)) return body.data;
  return [];
}

function num(v: unknown): number | null {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

function text(v: unknown, max = 2000): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function httpUrl(v: unknown): string | null {
  if (typeof v !== "string") return null;
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** First non-null number among `keys` of `o`. */
function firstNum(o: Obj, ...keys: string[]): number | null {
  for (const k of keys) {
    const n = num(o[k]);
    if (n !== null) return n;
  }
  return null;
}

/** UTC offset of `tz` at `instant`, in ms (positive east of Greenwich). */
function tzOffsetMs(tz: string, instant: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second")
  );
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** A wall-clock "YYYY-MM-DDTHH:mm:ss" in `tz` → the instant. Unknown tz: read as UTC. */
export function zonedToUtc(local: string, tz: string): Date | null {
  const guess = Date.parse(`${local.replace(" ", "T")}Z`);
  if (!Number.isFinite(guess)) return null;
  try {
    const first = guess - tzOffsetMs(tz, new Date(guess));
    // Second pass settles the hours next to a DST change.
    return new Date(guess - tzOffsetMs(tz, new Date(first)));
  } catch {
    return new Date(guess);
  }
}

const HAS_ZONE = /(?:Z|[+-]\d{2}:?\d{2})$/i;

/**
 * Metricool dates: a DateTimeInfo {dateTime, timezone}, an ISO string with or
 * without offset (read in `fallbackTz` when without), or epoch seconds / ms.
 */
export function parseMetricoolDate(v: unknown, fallbackTz = SOCIAL_TIMEZONE): Date | null {
  if (isObj(v)) {
    const tz = typeof v.timezone === "string" && v.timezone ? v.timezone : fallbackTz;
    return parseMetricoolDate(v.dateTime, tz);
  }
  if (typeof v === "number" || (typeof v === "string" && /^\d{9,13}$/.test(v.trim()))) {
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) return null;
    return new Date(n < 1e12 ? n * 1000 : n);
  }
  if (typeof v !== "string" || !v.trim()) return null;
  const s = v.trim();
  if (HAS_ZONE.test(s)) {
    const t = Date.parse(s);
    return Number.isFinite(t) ? new Date(t) : null;
  }
  return zonedToUtc(s, fallbackTz);
}

export interface MetricoolBrand {
  blogId: number;
  label: string;
  instagram: string | null;
  tiktok: string | null;
  timezone: string | null;
}

export function mapBrand(v: unknown): MetricoolBrand | null {
  if (!isObj(v)) return null;
  const blogId = num(v.id);
  if (blogId === null) return null;
  const handle = (x: unknown) => {
    const s = text(x, 100).replace(/^@+/, "").toLowerCase();
    return s || null;
  };
  return {
    blogId,
    label: text(v.label, 200) || text(v.title, 200) || `Brand ${blogId}`,
    instagram: handle(v.instagram),
    tiktok: handle(v.tiktok),
    timezone: text(v.timezone, 64) || null,
  };
}

/** TimelineSeries list → one point per day (the last value of a day wins). */
export function mapTimeline(body: unknown): { day: string; value: number }[] {
  const byDay = new Map<string, number>();
  for (const series of unwrapList(body)) {
    if (!isObj(series) || !Array.isArray(series.values)) continue;
    for (const point of series.values) {
      if (!isObj(point)) continue;
      const value = num(point.value);
      const raw = typeof point.dateTime === "string" ? point.dateTime.slice(0, 10) : "";
      if (value === null || !isDayKey(raw)) continue;
      byDay.set(raw, value);
    }
    if (byDay.size) break; // the first series that has points
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([day, value]) => ({ day, value }));
}

export interface MetricoolPost {
  externalId: string;
  url: string | null;
  caption: string;
  format: SocialPostFormat;
  publishedAt: Date;
  views: number | null;
  reach: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
}

function instagramFormat(type: unknown): SocialPostFormat {
  const t = typeof type === "string" ? type.toUpperCase() : "";
  if (t.includes("CAROUSEL")) return "carousel";
  if (t.includes("REEL") || t.includes("VIDEO")) return "reel";
  if (t.includes("STORY")) return "story";
  return "post";
}

export function mapInstagramPost(v: unknown, tz = SOCIAL_TIMEZONE): MetricoolPost | null {
  if (!isObj(v)) return null;
  const id = text(v.postId, 200) || text(v.contentId, 200);
  const publishedAt = parseMetricoolDate(v.publishedAt, tz);
  if (!id || !publishedAt) return null;
  return {
    externalId: `ig:${id}`,
    url: httpUrl(v.url),
    caption: text(v.content),
    format: instagramFormat(v.type),
    publishedAt,
    views: firstNum(v, "views", "impressions", "impressionsTotal"),
    reach: firstNum(v, "reach"),
    likes: firstNum(v, "likes"),
    comments: firstNum(v, "comments"),
    shares: firstNum(v, "shares"),
    saves: firstNum(v, "saved", "saves"),
  };
}

export function mapInstagramReel(v: unknown, tz = SOCIAL_TIMEZONE): MetricoolPost | null {
  if (!isObj(v)) return null;
  const id = text(v.reelId, 200) || text(v.contentId, 200);
  const publishedAt = parseMetricoolDate(v.publishedAt, tz);
  if (!id || !publishedAt) return null;
  return {
    externalId: `ig:${id}`,
    url: httpUrl(v.url),
    caption: text(v.content),
    format: "reel",
    publishedAt,
    views: firstNum(v, "views", "videoViews", "videoViewsTotal", "impressions"),
    reach: firstNum(v, "reach"),
    likes: firstNum(v, "likes"),
    comments: firstNum(v, "comments"),
    shares: firstNum(v, "shares"),
    saves: firstNum(v, "saved", "saves"),
  };
}

export function mapTikTokVideo(v: unknown, tz = SOCIAL_TIMEZONE): MetricoolPost | null {
  if (!isObj(v)) return null;
  const id = text(v.videoId, 200);
  const publishedAt = parseMetricoolDate(v.createTime, tz);
  if (!id || !publishedAt) return null;
  return {
    externalId: `tt:${id}`,
    url: httpUrl(v.shareUrl) ?? httpUrl(v.embedLink),
    caption: text(v.videoDescription) || text(v.title),
    format: "video",
    publishedAt,
    views: firstNum(v, "viewCount", "views"),
    reach: firstNum(v, "reach"),
    likes: firstNum(v, "likeCount", "likes"),
    comments: firstNum(v, "commentCount", "comments"),
    shares: firstNum(v, "shareCount", "shares"),
    saves: firstNum(v, "saves"),
  };
}
