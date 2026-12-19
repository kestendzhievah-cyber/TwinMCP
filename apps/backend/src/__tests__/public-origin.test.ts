import { afterEach, describe, expect, it, vi } from "vitest";
import { publicOrigin } from "@/lib/site-url";

// Regression: after Google sign-in the auth callback redirected to
// https://0.0.0.0:3000/onboarding, because in the container req.url carries
// the bind address (HOSTNAME=0.0.0.0) and the redirect used its origin.
const req = (headers: Record<string, string>) =>
  new Request("http://0.0.0.0:3000/auth/callback?code=x", { headers });

describe("publicOrigin", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("in production, uses the proxy host when it is the site or its www twin", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://twinmcp.fr");
    expect(publicOrigin(req({ host: "twinmcp.fr" }))).toBe("https://twinmcp.fr");
    expect(publicOrigin(req({ host: "www.twinmcp.fr" }))).toBe("https://www.twinmcp.fr");
    expect(publicOrigin(req({ "x-forwarded-host": "WWW.twinmcp.fr, proxy" }))).toBe(
      "https://www.twinmcp.fr"
    );
  });

  it("never returns the bind address or a spoofed host", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://twinmcp.fr");
    expect(publicOrigin(req({ host: "0.0.0.0:3000" }))).toBe("https://twinmcp.fr");
    expect(publicOrigin(req({ host: "evil.example" }))).toBe("https://twinmcp.fr");
    expect(publicOrigin(req({ host: "twinmcp.fr.evil.example" }))).toBe("https://twinmcp.fr");
    expect(publicOrigin(req({}))).toBe("https://twinmcp.fr");
  });

  it("outside production, keeps the request origin (localhost dev)", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(
      publicOrigin(new Request("http://localhost:3000/auth/callback", { headers: { host: "x" } }))
    ).toBe("http://localhost:3000");
  });
});
