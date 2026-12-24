import { afterEach, describe, expect, it, vi } from "vitest";
import { attributedHref } from "@/components/analytics/attribution-links";
import { readAttribution } from "@/lib/analytics/attribution";
import {
  AFFILIATE,
  affiliateBalance,
  affiliateLink,
  canRequestPayout,
  commissionMicros,
} from "@/lib/affiliates/program";
import { newAffiliateCode } from "@/lib/affiliates/store";
import { eurToMicros } from "@/lib/wallet/pricing";

const NOW = new Date("2027-03-01T12:00:00Z");
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000);
const c = (eur: number, days: number) => ({
  amountMicros: eurToMicros(eur),
  earnedAt: daysAgo(days),
});

describe("affiliate commission", () => {
  it("is 5% of the top-up, and symmetric on a refund", () => {
    expect(AFFILIATE.commissionPct).toBe(5);
    expect(commissionMicros(eurToMicros(100))).toBe(eurToMicros(5));
    expect(commissionMicros(-eurToMicros(100))).toBe(-eurToMicros(5));
  });
});

describe("affiliate balance", () => {
  it("holds a commission for 30 days", () => {
    const b = affiliateBalance([c(12, 31), c(5, 29)], 0, NOW);
    expect(b.availableMicros).toBe(eurToMicros(12));
    expect(b.pendingMicros).toBe(eurToMicros(5));
    expect(b.earnedMicros).toBe(eurToMicros(17));
  });

  it("applies a refund at once and never goes below zero", () => {
    expect(affiliateBalance([c(12, 40), c(-12, 0)], 0, NOW).availableMicros).toBe(0);
    // Refunded after it was paid out: owed back from the next commissions.
    expect(affiliateBalance([c(12, 60), c(-12, 1)], eurToMicros(12), NOW).availableMicros).toBe(0);
    expect(
      affiliateBalance([c(12, 60), c(-12, 1), c(20, 31)], eurToMicros(12), NOW).availableMicros
    ).toBe(eurToMicros(8));
  });

  it("pays whole cents, from the minimum", () => {
    const b = affiliateBalance([{ amountMicros: 10_004_999, earnedAt: daysAgo(31) }], 0, NOW);
    expect(b.availableMicros).toBe(10_000_000);
    expect(canRequestPayout(b.availableMicros)).toBe(true);
    expect(canRequestPayout(b.availableMicros - 10_000)).toBe(false);
  });
});

describe("affiliate link", () => {
  it("carries a code the sign-up attribution reads back", () => {
    const code = newAffiliateCode();
    expect(code).toMatch(/^[a-z2-9]{8}$/);
    expect(affiliateLink("https://twinmcp.fr/", code)).toBe(`https://twinmcp.fr/?ref=${code}`);
    expect(affiliateLink("https://twinmcp.fr", code, "fr")).toBe(
      `https://twinmcp.fr/fr?ref=${code}`
    );
    expect(readAttribution(affiliateLink("https://twinmcp.fr", code))?.ref).toBe(code);
  });
});

describe("affiliate code across pages", () => {
  afterEach(() => vi.unstubAllGlobals());
  const href = (to: string, search: string) => {
    vi.stubGlobal("window", {
      location: { href: "https://twinmcp.fr/", origin: "https://twinmcp.fr", search },
    });
    return attributedHref({ getAttribute: () => to } as unknown as HTMLAnchorElement);
  };

  it("follows the visitor to other public pages, without the campaign keys", () => {
    expect(href("/servers", "?ref=abc&utm_source=x")).toBe("/servers?ref=abc");
    // Already rewritten in the DOM: the click must still be re-routed.
    expect(href("/servers?ref=abc", "?ref=abc")).toBe("/servers?ref=abc");
    expect(href("/sign-up", "?ref=abc&utm_source=x")).toBe("/sign-up?utm_source=x&ref=abc");
  });

  it("leaves other links and other visits alone", () => {
    expect(href("/dashboard", "?ref=abc")).toBeNull();
    expect(href("https://example.com/", "?ref=abc")).toBeNull();
    expect(href("/servers", "?utm_source=x")).toBeNull();
    expect(href("/servers", "")).toBeNull();
  });
});
