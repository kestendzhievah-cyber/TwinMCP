import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { constantTimeEqual, hasCronSecret } from "@/lib/auth/cron-secret";

// Timing attack on CRON_SECRET: six cron routes compared the Authorization
// header with `===`, which returns at the first differing character. They now
// all go through hasCronSecret (SHA-256 digests + timingSafeEqual).

const req = (authorization?: string) => ({
  headers: {
    get: (name: string) =>
      name.toLowerCase() === "authorization" ? (authorization ?? null) : null,
  },
});

describe("constantTimeEqual", () => {
  it("compares content, whatever the lengths", () => {
    expect(constantTimeEqual("Bearer abc", "Bearer abc")).toBe(true);
    expect(constantTimeEqual("Bearer abc", "Bearer abd")).toBe(false);
    expect(constantTimeEqual("Bearer abc", "Bearer abcd")).toBe(false);
    expect(constantTimeEqual("", "Bearer abc")).toBe(false);
  });
});

describe("hasCronSecret", () => {
  it("accepts exactly Bearer <secret>", () => {
    expect(hasCronSecret(req("Bearer s3cret"), "s3cret")).toBe(true);
    expect(hasCronSecret(req("Bearer s3creT"), "s3cret")).toBe(false);
    expect(hasCronSecret(req("s3cret"), "s3cret")).toBe(false);
    expect(hasCronSecret(req("Bearer s3cret "), "s3cret")).toBe(false);
    expect(hasCronSecret(req(), "s3cret")).toBe(false);
  });

  it("refuses everything while CRON_SECRET is unset or empty", () => {
    expect(hasCronSecret(req("Bearer "), "")).toBe(false);
    expect(hasCronSecret(req("Bearer undefined"), undefined)).toBe(false);
  });
});

describe("cron routes", () => {
  const cronDir = join(__dirname, "..", "app", "api", "cron");
  const routes = readdirSync(cronDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => ({ name: d.name, src: readFileSync(join(cronDir, d.name, "route.ts"), "utf8") }));

  it("finds the cron routes", () => {
    expect(routes.length).toBeGreaterThanOrEqual(10);
  });

  it.each(routes.map((r) => [r.name, r.src] as const))(
    "%s checks CRON_SECRET through the constant-time helper",
    (_name, src) => {
      expect(src).toContain('from "@/lib/auth/cron-secret"');
      expect(src).toMatch(/hasCronSecret\(req\)/);
      // No direct read of the secret, so no direct (short-circuiting) comparison.
      expect(src).not.toMatch(/process\.env\.CRON_SECRET/);
      expect(src).not.toMatch(/[!=]==\s*`Bearer/);
    }
  );
});
