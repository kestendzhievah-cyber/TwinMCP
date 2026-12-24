import { describe, expect, it } from "vitest";
import { CATALOGUE_COUNT } from "@/lib/compare/data";
import { CATALOG_ROUNDED, MARKETPLACE_ROW_CAP } from "@/lib/servers/catalog-size";

describe("catalogue size shown in the app", () => {
  it("the rounded count in the copy follows the catalogue", () => {
    expect(CATALOG_ROUNDED).toBe(Math.floor(CATALOGUE_COUNT / 10) * 10);
  });

  // 2026-12-24: a cap of 200 hid 183 MCPs, the oldest and best known first.
  it("the marketplace cap leaves room for the whole catalogue", () => {
    expect(MARKETPLACE_ROW_CAP).toBeGreaterThan(CATALOGUE_COUNT * 2);
  });
});
