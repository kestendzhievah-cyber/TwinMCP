import type { Locale } from "@/lib/i18n/locales";
import { eurToMicros } from "@/lib/wallet/pricing";

// The affiliate programme's terms: the public pages, the dashboard and the
// money code all read them here. Pure and client-safe.
//
// Separate from the partner programme of the managed offer
// (lib/sales/managed-offer.ts): this one covers self-serve top-ups only.

export const AFFILIATE = {
  /** Share of every top-up of a referred account, excl. VAT. */
  commissionPct: 5,
  /** Days before a commission can be paid out: refunds and disputes. */
  holdDays: 30,
  /** Smallest payout, euros. */
  minPayoutEur: 10,
} as const;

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
  const cutoff = now.getTime() - AFFILIATE.holdDays * 24 * 60 * 60 * 1000;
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

/** The link an affiliate shares. The home page keeps ?ref= up to the sign-up. */
export function affiliateLink(origin: string, code: string, locale: Locale = "en"): string {
  return `${origin.replace(/\/$/, "")}${locale === "fr" ? "/fr" : "/"}?ref=${encodeURIComponent(code)}`;
}
