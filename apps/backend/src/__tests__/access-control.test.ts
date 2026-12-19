import { NextRequest, NextResponse } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const authenticateRequest = vi.fn();
vi.mock("@/lib/auth", () => ({ authenticateRequest }));
vi.mock("@/utils/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }),
}));
vi.mock("@/db", () => ({ getDb: () => ({}) }));

const { isAdmin } = await import("@/lib/admin");
const { requireHumanUser } = await import("@/lib/session");
const { cronRoute } = await import("@/lib/cron-route");

const fullKey = { id: "k1", scope: "full", serverId: null, expiresAt: null };

function req(method: string, headers: Record<string, string> = {}) {
  return new NextRequest("https://twinmcp.fr/api/cron/x", { method, headers });
}

beforeEach(() => {
  vi.stubEnv("ADMIN_EMAILS", "boss@example.com");
  vi.stubEnv("CRON_SECRET", "s3cret");
});
afterEach(() => {
  vi.unstubAllEnvs();
  authenticateRequest.mockReset();
});

describe("isAdmin", () => {
  it("needs an allowlisted email that is confirmed", () => {
    const confirmed = "2026-01-01T00:00:00Z";
    expect(isAdmin({ email: "Boss@Example.com", email_confirmed_at: confirmed })).toBe(true);
    expect(isAdmin({ email: "boss@example.com", email_confirmed_at: null })).toBe(false);
    expect(isAdmin({ email: "other@example.com", email_confirmed_at: confirmed })).toBe(false);
    expect(isAdmin(null)).toBe(false);
  });
});

describe("requireHumanUser", () => {
  it("refuses a full-access API key", async () => {
    authenticateRequest.mockResolvedValue({ userId: "u1", apiKey: fullKey });
    const res = await requireHumanUser(req("DELETE", { authorization: "Bearer ctx7sk_abc" }));
    expect(res).toBeInstanceOf(NextResponse);
    expect((res as NextResponse).status).toBe(403);
    expect(await (res as NextResponse).json()).toMatchObject({ code: "api_key_not_allowed" });
  });
});

describe("cronRoute", () => {
  const run = vi.fn(async () => NextResponse.json({ ran: true }));
  const { GET, POST } = cronRoute(run);
  afterEach(() => run.mockClear());

  it("runs with the cron secret on GET and POST", async () => {
    const auth = { authorization: "Bearer s3cret" };
    expect((await GET(req("GET", auth))).status).toBe(200);
    expect((await POST(req("POST", auth))).status).toBe(200);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("never runs a GET without the secret, even with a wrong one", async () => {
    expect((await GET(req("GET"))).status).toBe(401);
    expect((await GET(req("GET", { authorization: "Bearer s3cre" }))).status).toBe(401);
    expect(run).not.toHaveBeenCalled();
  });

  it("refuses a POST from an API key instead of the secret", async () => {
    authenticateRequest.mockResolvedValue({ userId: "u1", apiKey: fullKey });
    const res = await POST(req("POST", { authorization: "Bearer ctx7sk_abc" }));
    expect(res.status).toBe(403);
    expect(run).not.toHaveBeenCalled();
  });
});
