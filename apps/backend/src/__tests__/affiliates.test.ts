import { afterEach, describe, expect, it, vi } from "vitest";
import { attributedHref, referencedPaymentHref } from "@/components/analytics/attribution-links";
import { readAttribution } from "@/lib/analytics/attribution";
import {
  AFFILIATE,
  affiliateBalance,
  bioLink,
  canRequestPayout,
  commissionMicros,
  customCodeError,
  parseRef,
  refValue,
} from "@/lib/affiliates/program";
import { newAffiliateCode } from "@/lib/affiliates/store";
import { countsAsVisit, withinLimit } from "@/lib/affiliates/visits";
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
  it("is short, and the sign-up attribution reads its code and platform back", () => {
    const code = newAffiliateCode();
    expect(code).toMatch(/^[a-z2-9]{8}$/);
    expect(bioLink("https://twinmcp.fr/", "marie")).toBe("https://twinmcp.fr/r/marie");
    expect(bioLink("https://twinmcp.fr", "marie", "tiktok")).toBe(
      "https://twinmcp.fr/r/marie/tiktok"
    );
    const ref = readAttribution(`?ref=${refValue(code, "tiktok")}`)?.ref;
    expect(parseRef(ref)).toEqual({ code, platform: "tiktok" });
  });

  it("reads only well-formed codes, and platforms from the list", () => {
    expect(parseRef(" MARIE ")).toEqual({ code: "marie", platform: null });
    expect(parseRef("marie.unknown")).toEqual({ code: "marie", platform: null });
    for (const bad of [
      null,
      "",
      "ab",
      "a.b.c",
      "-marie",
      "ma rie",
      "//evil.com",
      "a'--",
      "x".repeat(21),
    ]) {
      expect(parseRef(bad)).toBeNull();
    }
  });

  it("refuses codes that pass for us", () => {
    expect(customCodeError("marie-dev")).toBeNull();
    for (const bad of ["ab", "marie_dev", "ma--rie", "twin-mcp-fr", "support", "claude-pro"]) {
      expect(customCodeError(bad)).not.toBeNull();
    }
  });

  it("puts the code on the managed offer's payment", () => {
    const a = (h: string) => ({ getAttribute: () => h }) as unknown as HTMLAnchorElement;
    expect(referencedPaymentHref(a("https://buy.stripe.com/abc"), "?ref=marie.tiktok")).toBe(
      "https://buy.stripe.com/abc?client_reference_id=aff_marie_tiktok"
    );
    expect(referencedPaymentHref(a("https://buy.stripe.com/abc"), "")).toBeNull();
    expect(referencedPaymentHref(a("https://buy.stripe.com.evil.com/"), "?ref=marie")).toBeNull();
  });
});

describe("affiliate visits", () => {
  const visit = (ip: string, headers: Record<string, string> = {}) =>
    new Request("https://twinmcp.fr/r/marie", {
      headers: { "x-real-ip": ip, "user-agent": "Mozilla/5.0 (iPhone)", ...headers },
    });

  it("counts a person once per half hour, and neither bots nor previews", () => {
    expect(countsAsVisit(visit("1.1.1.1"), "marie", 0)).toBe(true);
    expect(countsAsVisit(visit("1.1.1.1"), "marie", 60_000)).toBe(false);
    expect(countsAsVisit(visit("1.1.1.1"), "marie", 31 * 60_000)).toBe(true);
    expect(countsAsVisit(visit("2.2.2.2"), "marie", 0)).toBe(true);
    expect(countsAsVisit(visit("3.3.3.3", { "user-agent": "WhatsApp/2.23" }), "marie")).toBe(false);
    expect(countsAsVisit(visit("3.3.3.3", { "sec-purpose": "prefetch" }), "marie")).toBe(false);
  });

  it("limits the requests of one address", () => {
    const hits = [1, 2, 3].map(() => withinLimit(visit("4.4.4.4"), "test", 2, 0));
    expect(hits).toEqual([true, true, false]);
    expect(withinLimit(visit("5.5.5.5"), "test", 2, 0)).toBe(true);
    expect(withinLimit(visit("4.4.4.4"), "test", 2, 60_000)).toBe(true);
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
