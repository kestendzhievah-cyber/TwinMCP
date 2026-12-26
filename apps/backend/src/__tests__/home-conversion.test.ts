import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { hasBrandLogo } from "@/components/brand/brand-logo";
import { HERO_SCENES } from "@/components/marketing/hero-scene";
import { WALL } from "@/components/marketing/marketplace-preview";
import { getServerBySlug } from "@/lib/servers/catalog";

const SRC = join(__dirname, "..");
const MARKETING = join(SRC, "components/marketing");
const read = (file: string) => readFileSync(join(SRC, file), "utf8");

describe("home page", () => {
  it("only shows MCPs a visitor can open, each with its real logo", () => {
    for (const slug of [...HERO_SCENES.map((s) => s.slug), ...WALL]) {
      expect(getServerBySlug(slug), slug).toBeTruthy();
      expect(hasBrandLogo(slug), slug).toBe(true);
    }
    expect(new Set(WALL).size).toBe(WALL.length);
  });

  // The logo table holds every catalogue logo. Imported by one client component,
  // it was about half of the JavaScript the home page sent.
  it("never ships the logo table or the catalogue in a client component", () => {
    for (const file of readdirSync(MARKETING).filter((f) => f.endsWith(".tsx"))) {
      const src = readFileSync(join(MARKETING, file), "utf8");
      if (!/^["']use client["']/m.test(src)) continue;
      expect(src, file).not.toMatch(/import (?!type)[^;]*brand\/(?:brand-logo|logos\.generated)/);
      expect(src, file).not.toMatch(/import (?!type)[^;]*servers\/(?:catalog|seed-catalog)"/);
    }
  });

  it("keeps the same sections in the same order in both languages", () => {
    const order = (file: string) =>
      [...read(file).matchAll(/^\s*<([A-Z]\w+)(?: locale="fr")? \/>/gm)].map((m) => m[1]);
    const en = order("app/(marketing)/page.tsx");
    expect(en).toContain("SelfHostCompare");
    expect(en.indexOf("OfferBand")).toBe(en.indexOf("PricingTeaser") - 1);
    expect(order("app/fr/page.tsx")).toEqual(en);
  });
});
