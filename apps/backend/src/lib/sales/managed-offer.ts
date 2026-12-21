import type { Locale } from "@/lib/i18n/locales";

// TwinMCP Managed: a monthly service for companies. TwinMCP sets up and runs
// their connectors, on their own account, through the admin client console
// (app/dashboard/admin/clients: provision servers and MCPs for a client, grant
// the monthly usage credit, turn on auto-recharge).
//
// It is billed by Stripe Payment Links on the "TwinMCP Géré" product
// (prod_Vqw0XynTKoXInz; prices managed_monthly, managed_setup,
// managed_reseller_monthly; all excl. VAT, Stripe Tax on). The webhook ignores
// these sessions: they carry no userId metadata (walletSessionAction →
// "legacy" → handleLegacySubscriptionCheckout returns early), so a sale never
// touches a wallet. Onboarding is done by hand after the payment.
//
// The self-serve wallet (lib/wallet/pricing.ts) is unchanged and still has no
// subscription; this offer sits beside it.

export const MANAGED_OFFER = {
  /** Monthly price, euros excl. VAT. */
  monthlyEur: 149,
  /** One-off setup fee without commitment, euros excl. VAT. */
  setupEur: 290,
  /** Months of commitment that make the setup free. */
  commitmentMonths: 3,
  /** Usage credit granted each month (admin_grant, promo bucket), euros. */
  includedCreditEur: 30,
  /** Connectors installed and maintained for the client. */
  maxConnectors: 3,
  /** Partner programme: recurring commission on the monthly price, percent. */
  partnerCommissionPct: 30,
  /** Partner programme: reseller price, euros excl. VAT a month. */
  resellerMonthlyEur: 99,
  /** Support response time, business days. */
  supportBusinessDays: 1,
  /** Demo call length, minutes. */
  demoMinutes: 30,
} as const;

/** Stripe Payment Links (live). */
export const MANAGED_PAYMENT_LINKS = {
  /** €149/month, setup included, 3-month commitment. */
  committed: "https://buy.stripe.com/aFa5kwbekb3G99H04K8Ra00",
  /** €149/month + €290 one-off setup, no commitment. */
  noCommitment: "https://buy.stripe.com/8x2cMYgyE5Jmfy518O8Ra01",
} as const;

export const MANAGED_PATHS = {
  en: "/managed",
  fr: "/fr/offre-geree",
} as const satisfies Record<Locale, string>;

/** Catalogue MCPs the offer leads with (each must exist in lib/servers/catalog.ts). */
export const MANAGED_FEATURED_MCPS = [
  "odoo",
  "hubspot",
  "notion",
  "slack",
  "shopify",
  "airtable",
  "brevo",
  "stripe",
  "google-analytics",
] as const;

/** Monthly commission a partner earns on one client, euros (rounded down). */
export function partnerCommissionEur(): number {
  return Math.floor((MANAGED_OFFER.monthlyEur * MANAGED_OFFER.partnerCommissionPct) / 100);
}
