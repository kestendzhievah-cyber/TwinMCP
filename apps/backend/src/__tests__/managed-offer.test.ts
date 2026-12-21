import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { localizedPath, hasFrenchVersion } from "@/lib/i18n/locales";
import {
  MANAGED_OFFER,
  MANAGED_PATHS,
  MANAGED_PAYMENT_LINKS,
  partnerCommissionEur,
} from "@/lib/sales/managed-offer";

// The managed offer page (components/marketing/managed-content.tsx) quotes
// numbers a client will pay: they must come from lib/sales/managed-offer.ts,
// never be typed into the copy, and the page must be reachable in both
// languages.
const SRC = join(__dirname, "..");
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://twinmcp.fr";

describe("managed offer", () => {
  it("links the English and French pages as translated twins", () => {
    expect(localizedPath(MANAGED_PATHS.en, "fr")).toBe(MANAGED_PATHS.fr);
    expect(localizedPath(MANAGED_PATHS.fr, "en")).toBe(MANAGED_PATHS.en);
    // A translated slug: the prefix-flipping switcher must hide itself.
    expect(hasFrenchVersion(MANAGED_PATHS.en)).toBe(false);
  });

  it("lists both pages in the sitemap", () => {
    const urls = new Set(sitemap().map((e) => e.url));
    expect(urls.has(`${SITE}${MANAGED_PATHS.en}`)).toBe(true);
    expect(urls.has(`${SITE}${MANAGED_PATHS.fr}`)).toBe(true);
  });

  it("sends buyers to Stripe Payment Links only", () => {
    for (const url of Object.values(MANAGED_PAYMENT_LINKS)) {
      expect(url).toMatch(/^https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+$/);
    }
    expect(MANAGED_PAYMENT_LINKS.committed).not.toBe(MANAGED_PAYMENT_LINKS.noCommitment);
  });

  it("derives the partner commission from the offer", () => {
    expect(partnerCommissionEur()).toBe(
      Math.floor((MANAGED_OFFER.monthlyEur * MANAGED_OFFER.partnerCommissionPct) / 100)
    );
    expect(partnerCommissionEur()).toBeLessThan(MANAGED_OFFER.monthlyEur);
    expect(MANAGED_OFFER.resellerMonthlyEur).toBeLessThan(MANAGED_OFFER.monthlyEur);
  });

  it("never types an offer amount into the page copy", () => {
    const files = [
      "components/marketing/managed-content.tsx",
      "app/(marketing)/managed/page.tsx",
      "app/fr/offre-geree/page.tsx",
    ];
    const amounts = [
      MANAGED_OFFER.monthlyEur,
      MANAGED_OFFER.setupEur,
      MANAGED_OFFER.includedCreditEur,
      MANAGED_OFFER.resellerMonthlyEur,
      partnerCommissionEur(),
    ];
    for (const file of files) {
      const src = readFileSync(join(SRC, file), "utf8");
      for (const n of amounts) {
        // An amount next to a euro sign, in either order.
        expect(src, `${file} ${n}`).not.toMatch(new RegExp(`(€\\s?${n}\\b|\\b${n}\\s?€)`));
      }
    }
  });
});
