import type { Locale } from "@/lib/i18n/locales";
import { eurToMicros } from "@/lib/wallet/pricing";

// The affiliate programme's terms: the public pages, the dashboard and the
// money code all read them here. Pure and client-safe.
//
// Separate from the partner programme of the managed offer
// (lib/sales/managed-offer.ts): this one covers every self-serve payment, which
// is always a top-up (by hand or automatic); subscriptions are no longer sold.

export const AFFILIATE = {
  /** Share of every top-up of a referred account, excl. VAT. */
  commissionPct: 5,
  /** Days before a commission can be paid out: refunds and disputes. */
  holdDays: 30,
  /** Smallest payout, euros. */
  minPayoutEur: 10,
} as const;

/** The hold period in milliseconds. */
export const PAYMENT_WAIT_MS = AFFILIATE.holdDays * 24 * 60 * 60 * 1000;

export const AFFILIATE_PATHS = {
  en: "/affiliates",
  fr: "/fr/affiliation",
} as const satisfies Record<Locale, string>;

export const AFFILIATE_DASHBOARD = "/dashboard/affiliates";

/** Commission on an amount in micro-euros; negative on a refund. */
export function commissionMicros(baseMicros: number): number {
  return Math.round((baseMicros * AFFILIATE.commissionPct) / 100);
}

export interface CommissionEntry {
  amountMicros: number;
  earnedAt: Date;
}

export interface AffiliateBalance {
  /** Everything earned so far, net of refunds. */
  earnedMicros: number;
  /** Still inside the hold period. */
  pendingMicros: number;
  /** Can be paid out now, in whole cents. */
  availableMicros: number;
  /** Requested or already paid. */
  paidOutMicros: number;
}

/**
 * A commission becomes available after the hold; a refund's negative row counts
 * at once. The balance can go below zero when a refund follows a payout: the
 * next commissions make up for it, and nothing is available until then.
 */
export function affiliateBalance(
  commissions: readonly CommissionEntry[],
  paidOutMicros: number,
  now: Date
): AffiliateBalance {
  const cutoff = now.getTime() - PAYMENT_WAIT_MS;
  let earned = 0;
  let matured = 0;
  for (const c of commissions) {
    earned += c.amountMicros;
    if (c.amountMicros < 0 || c.earnedAt.getTime() <= cutoff) matured += c.amountMicros;
  }
  const cent = 10_000;
  return {
    earnedMicros: earned,
    pendingMicros: earned - matured,
    availableMicros: Math.max(0, Math.floor((matured - paidOutMicros) / cent) * cent),
    paidOutMicros,
  };
}

export function canRequestPayout(availableMicros: number): boolean {
  return availableMicros >= eurToMicros(AFFILIATE.minPayoutEur);
}

// ---- Codes and links ---------------------------------------------------------

/** Where a link is posted. A closed list, so links cannot create rows at will. */
export const PLATFORMS = [
  { id: "tiktok", label: "TikTok" },
  { id: "instagram", label: "Instagram" },
  { id: "youtube", label: "YouTube" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "x", label: "X" },
  { id: "facebook", label: "Facebook" },
  { id: "site", label: "Website" },
] as const;

export type Platform = (typeof PLATFORMS)[number]["id"];

export function platformLabel(id: string | null | undefined): string {
  return PLATFORMS.find((p) => p.id === id)?.label ?? "Not specified";
}

const CODE = /^[a-z0-9](?:[a-z0-9-]{1,18}[a-z0-9])$/;

export interface Ref {
  code: string;
  platform: Platform | null;
}

/** Reads "marie" or "marie.tiktok"; null when it cannot be an affiliate code. */
export function parseRef(raw: string | null | undefined): Ref | null {
  const [code, platform, ...rest] = (raw ?? "").trim().toLowerCase().split(".");
  if (rest.length > 0 || !CODE.test(code)) return null;
  return { code, platform: PLATFORMS.find((p) => p.id === platform)?.id ?? null };
}

/** The value of ?ref=: the code, and where the link was posted. */
export function refValue(code: string, platform?: Platform | null): string {
  return platform ? `${code}.${platform}` : code;
}

/** The short link for a bio: twinmcp.fr/r/marie/tiktok. */
export function bioLink(origin: string, code: string, platform?: Platform | null): string {
  return `${origin.replace(/\/$/, "")}/r/${code}${platform ? `/${platform}` : ""}`;
}

// Names that would pass for us or for an official offer.
const RESERVED =
  /twinmcp|tw1nmcp|admin|support|officiel|official|staff|equipe|team|security|securite|billing|stripe|claude|anthropic|openai|chatgpt/;

/** Why a chosen code is refused, or null when it is fine. */
export function customCodeError(code: string): string | null {
  if (!CODE.test(code) || code.includes("--")) {
    return "Use 3 to 20 letters, digits or hyphens, starting and ending with a letter or digit";
  }
  if (RESERVED.test(code.replaceAll("-", ""))) return "This code is reserved. Try another one";
  return null;
}
