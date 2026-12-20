// Request body validation for the admin social API (pure).

import {
  socialAccountKinds,
  socialPlatforms,
  socialPostFormats,
  socialSources,
  type SocialAccountKind,
  type SocialPlatform,
  type SocialPostFormat,
  type SocialSource,
} from "@/db/schema/social";
import { isDayKey, normalizeHandle } from "./metrics";

type Ok<T> = { ok: true; value: T };
type Err = { ok: false; error: string };
export type Parsed<T> = Ok<T> | Err;

const ok = <T>(value: T): Ok<T> => ({ ok: true, value });
const err = (error: string): Err => ({ ok: false, error });

type Body = Record<string, unknown>;

const oneOf = <T extends string>(list: readonly T[], v: unknown): T | null =>
  typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : null;

function shortText(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** A count field: absent or blank → null; otherwise a whole number ≥ 0. */
function count(v: unknown): number | null | undefined {
  if (v === undefined || v === null || v === "") return null;
  const n = typeof v === "string" ? Number(v.replace(/[\s,]/g, "")) : v;
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > 2_000_000_000) return undefined;
  return Math.round(n);
}

function blogId(v: unknown): number | null | undefined {
  if (v === undefined || v === null || v === "") return null;
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isInteger(n) && n > 0 ? n : undefined;
}

export interface AccountInput {
  platform: SocialPlatform;
  handle: string;
  label: string;
  kind: SocialAccountKind;
  source: SocialSource;
  metricoolBlogId: number | null;
  notes: string;
}

export function parseAccountInput(body: Body): Parsed<AccountInput> {
  const platform = oneOf(socialPlatforms, body.platform);
  if (!platform) return err("platform must be instagram or tiktok");
  const handle = normalizeHandle(body.handle);
  if (!handle) return err("handle must be a username (letters, digits, . and _)");
  const kind = body.kind === undefined ? "own" : oneOf(socialAccountKinds, body.kind);
  if (!kind) return err("kind must be own, competitor or inspiration");
  const source = body.source === undefined ? "manual" : oneOf(socialSources, body.source);
  if (!source) return err("source must be metricool or manual");
  const brand = blogId(body.metricoolBlogId);
  if (brand === undefined) return err("metricoolBlogId must be a positive whole number");
  if (source === "metricool" && brand === null) {
    return err("a Metricool account needs its brand (metricoolBlogId)");
  }
  return ok({
    platform,
    handle,
    label: shortText(body.label, 80),
    kind,
    source,
    metricoolBlogId: source === "metricool" ? brand : null,
    notes: shortText(body.notes, 2000),
  });
}

export type AccountPatch = Partial<Pick<AccountInput, "label" | "kind" | "notes">>;

export function parseAccountPatch(body: Body): Parsed<AccountPatch> {
  const patch: AccountPatch = {};
  if ("label" in body) patch.label = shortText(body.label, 80);
  if ("notes" in body) patch.notes = shortText(body.notes, 2000);
  if ("kind" in body) {
    const kind = oneOf(socialAccountKinds, body.kind);
    if (!kind) return err("kind must be own, competitor or inspiration");
    patch.kind = kind;
  }
  return ok(patch);
}

export interface SnapshotInput {
  day: string;
  followers: number;
  postsTotal: number | null;
}

export function parseSnapshotInput(body: Body, today: string): Parsed<SnapshotInput> {
  const day = body.day === undefined || body.day === "" ? today : body.day;
  if (!isDayKey(day)) return err("day must be a date (YYYY-MM-DD)");
  if (day > today) return err("day cannot be in the future");
  const followers = count(body.followers);
  if (followers === undefined || followers === null) return err("followers must be a number");
  const postsTotal = count(body.postsTotal);
  if (postsTotal === undefined) return err("postsTotal must be a number");
  return ok({ day, followers, postsTotal });
}

export interface PostInput {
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

function postUrl(v: unknown): string | null | undefined {
  if (v === undefined || v === null || v === "") return null;
  if (typeof v !== "string") return undefined;
  try {
    const u = new URL(v.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return undefined;
    u.hash = "";
    u.search = "";
    return u.toString();
  } catch {
    return undefined;
  }
}

/**
 * A post entered by hand. With a URL, its id is derived from it, so entering
 * the same post again updates its stats instead of adding a second row.
 */
export function parsePostInput(body: Body, today: string, newId: () => string): Parsed<PostInput> {
  const url = postUrl(body.url);
  if (url === undefined) return err("url must be an http(s) link");
  const day = body.publishedOn === undefined || body.publishedOn === "" ? today : body.publishedOn;
  if (!isDayKey(day)) return err("publishedOn must be a date (YYYY-MM-DD)");
  if (day > today) return err("publishedOn cannot be in the future");
  const format = body.format === undefined ? "other" : oneOf(socialPostFormats, body.format);
  if (!format) return err("format is not one of the known formats");
  const stats = {
    views: count(body.views),
    reach: count(body.reach),
    likes: count(body.likes),
    comments: count(body.comments),
    shares: count(body.shares),
    saves: count(body.saves),
  };
  for (const [k, v] of Object.entries(stats)) {
    if (v === undefined) return err(`${k} must be a number`);
  }
  return ok({
    externalId: url ? `manual:${url}` : `manual:${newId()}`,
    url,
    caption: shortText(body.caption, 2000),
    format,
    // Noon UTC: the same calendar day in Paris whatever the season.
    publishedAt: new Date(`${day}T12:00:00Z`),
    views: stats.views ?? null,
    reach: stats.reach ?? null,
    likes: stats.likes ?? null,
    comments: stats.comments ?? null,
    shares: stats.shares ?? null,
    saves: stats.saves ?? null,
  });
}
