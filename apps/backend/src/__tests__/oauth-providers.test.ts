import { describe, expect, it } from "vitest";
import { parseProviderSettings } from "@/lib/auth/oauth-providers";

describe("parseProviderSettings", () => {
  it("reports each provider GoTrue lists as enabled", () => {
    expect(parseProviderSettings({ external: { google: true, github: false } })).toEqual({
      google: true,
      github: false,
    });
    expect(parseProviderSettings({ external: { google: false, github: true } })).toEqual({
      google: false,
      github: true,
    });
  });

  it("is off when a provider is disabled, missing or not a boolean true", () => {
    expect(parseProviderSettings({ external: { google: false } }).google).toBe(false);
    expect(parseProviderSettings({ external: {} }).github).toBe(false);
    expect(parseProviderSettings({ external: { google: "true", github: 1 } })).toEqual({
      google: false,
      github: false,
    });
  });

  it("is off for an unexpected payload", () => {
    for (const p of [null, undefined, "x", 42, {}, { external: null }]) {
      expect(parseProviderSettings(p)).toEqual({ google: false, github: false });
    }
  });
});
