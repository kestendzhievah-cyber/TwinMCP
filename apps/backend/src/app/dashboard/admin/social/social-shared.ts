// Client-side helpers of the admin social pages: labels, formats, colours.

import type { SocialAccountKind, SocialPlatform, SocialPostFormat } from "@/lib/social/types";

export const PLATFORM_LABEL: Record<SocialPlatform, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
};

export const KIND_LABEL: Record<SocialAccountKind, string> = {
  own: "Ours",
  competitor: "Competitor",
  inspiration: "Inspiration",
};

export const FORMAT_LABEL: Record<SocialPostFormat, string> = {
  post: "Photo",
  carousel: "Carousel",
  reel: "Reel",
  video: "Video",
  story: "Story",
  other: "Other",
};

/**
 * Series colours, one per platform wherever it appears (dataviz default
 * slots 1 and 2, validated light on #FFFFFF and dark on the dark card). The
 * classes set --series on the element; marks use stroke/fill var(--series).
 * Orange is under 3:1 on white: every chart that uses it carries end labels
 * and a table view.
 */
export const PLATFORM_SERIES: Record<SocialPlatform, string> = {
  instagram: "[--series:#257de0] dark:[--series:#338ced]",
  tiktok: "[--series:#f47230] dark:[--series:#e76624]",
};

const full = new Intl.NumberFormat("en-GB");
const compact = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });
const pct = new Intl.NumberFormat("en-GB", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const signedPct = new Intl.NumberFormat("en-GB", {
  style: "percent",
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
});
const signed = new Intl.NumberFormat("en-GB", { signDisplay: "exceptZero" });

/** In full under 10,000, compact above (12.9K). Null reads "none". */
export function fmtCount(n: number | null | undefined): string {
  if (n === null || n === undefined) return "none";
  return Math.abs(n) < 10_000 ? full.format(n) : compact.format(n);
}

export function fmtFull(n: number | null | undefined): string {
  return n === null || n === undefined ? "none" : full.format(n);
}

export function fmtRate(r: number | null | undefined): string {
  return r === null || r === undefined ? "none" : pct.format(r);
}

export function fmtDelta(n: number | null | undefined): string {
  if (n === null || n === undefined) return "none";
  return Math.abs(n) < 10_000 ? signed.format(n) : (n > 0 ? "+" : "") + compact.format(n);
}

export function fmtChange(r: number | null): string {
  return r === null ? "new" : signedPct.format(r);
}

const dayFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const dayYearFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});

/** "2026-12-19" → "19 Dec". */
export function fmtDay(day: string, withYear = false): string {
  const d = new Date(`${day}T00:00:00Z`);
  return (withYear ? dayYearFmt : dayFmt).format(d);
}

/** An ISO instant → its Paris day, "19 Dec". */
export function fmtPublished(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "Europe/Paris",
  }).format(new Date(iso));
}

export function fmtSynced(iso: string | null): string {
  return iso ? dateTimeFmt.format(new Date(iso)) : "never";
}

/** Today in Paris, "YYYY-MM-DD" (the default of the date fields). */
export function parisToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** fetch + JSON with the API's { message } as the error text. */
export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    cache: "no-store",
    ...init,
    headers: init?.body ? { "content-type": "application/json", ...init.headers } : init?.headers,
  });
  const body = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) throw new Error(body.message || `Request failed (${res.status})`);
  return body as T;
}
