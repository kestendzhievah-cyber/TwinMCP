import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

// nOAuth class: admin rights were granted on the address alone. An OAuth
// sign-in whose provider email is unverified (or an auto-confirmed sign-up)
// would have made anyone typing an admin's address an admin. The gate now also
// requires an address Supabase vouches for.

const requireManagementUser = vi.fn();
vi.mock("@/lib/session", () => ({ requireManagementUser }));
vi.mock("@/db", () => ({ getDb: () => ({}) }));

const { isAdminUser } = await import("@/lib/admin");
const { requireAdmin } = await import("@/lib/admin/prospects-lib");

const ADMIN = "boss@example.com";
const created = "2026-12-01T10:00:00.000Z";

beforeEach(() => vi.stubEnv("ADMIN_EMAILS", ADMIN));
afterEach(() => {
  vi.unstubAllEnvs();
  requireManagementUser.mockReset();
});

describe("isAdminUser", () => {
  it("accepts an allow-listed address confirmed by link", () => {
    expect(
      isAdminUser({
        email: "Boss@Example.com",
        created_at: created,
        email_confirmed_at: "2026-12-01T10:04:00.000Z",
        identities: [{ provider: "email" }],
      })
    ).toBe(true);
  });

  it("accepts an allow-listed address a provider verified (Google)", () => {
    expect(
      isAdminUser({
        email: ADMIN,
        created_at: created,
        email_confirmed_at: created,
        identities: [{ provider: "google", identity_data: { email: ADMIN, email_verified: true } }],
      })
    ).toBe(true);
  });

  it("refuses an OAuth identity whose email the provider did not verify", () => {
    expect(
      isAdminUser({
        email: ADMIN,
        created_at: created,
        email_confirmed_at: null,
        identities: [
          { provider: "github", identity_data: { email: ADMIN, email_verified: false } },
        ],
      })
    ).toBe(false);
  });

  it("refuses an auto-confirmed email sign-up (nobody clicked a link)", () => {
    expect(
      isAdminUser({
        email: ADMIN,
        created_at: created,
        email_confirmed_at: created,
        identities: [{ provider: "email" }],
      })
    ).toBe(false);
  });

  it("refuses confirmed addresses that are not allow-listed, and no user", () => {
    expect(
      isAdminUser({
        email: "someone@example.com",
        created_at: created,
        email_confirmed_at: "2026-12-01T10:04:00.000Z",
        identities: [{ provider: "email" }],
      })
    ).toBe(false);
    expect(isAdminUser(null)).toBe(false);
  });
});

describe("requireAdmin", () => {
  const req = {} as NextRequest;

  it("is 403 for an allow-listed address the session does not vouch for", async () => {
    requireManagementUser.mockResolvedValue({ userId: "u1", email: ADMIN, emailConfirmed: false });
    const res = await requireAdmin(req);
    expect(res).toHaveProperty("status", 403);
  });

  it("is 403 for an API-key session (no email)", async () => {
    requireManagementUser.mockResolvedValue({ userId: "u1", apiKey: { id: "k" } });
    expect(await requireAdmin(req)).toHaveProperty("status", 403);
  });

  it("lets a confirmed admin through", async () => {
    const session = { userId: "u1", email: ADMIN, emailConfirmed: true };
    requireManagementUser.mockResolvedValue(session);
    expect(await requireAdmin(req)).toBe(session);
  });
});
