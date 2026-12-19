import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  parseAccountInput,
  parseAccountPatch,
  parsePostInput,
  parseSnapshotInput,
} from "@/lib/social/input";

const TODAY = "2026-12-19";

describe("parseAccountInput", () => {
  it("accepts a hand-filled account and normalizes the handle", () => {
    expect(
      parseAccountInput({ platform: "instagram", handle: "@TwinMCP", label: " TwinMCP " })
    ).toEqual({
      ok: true,
      value: {
        platform: "instagram",
        handle: "twinmcp",
        label: "TwinMCP",
        kind: "own",
        source: "manual",
        metricoolBlogId: null,
        notes: "",
      },
    });
  });

  it("needs a brand for a Metricool account, and drops it for a manual one", () => {
    expect(parseAccountInput({ platform: "tiktok", handle: "x", source: "metricool" }).ok).toBe(
      false
    );
    const m = parseAccountInput({
      platform: "tiktok",
      handle: "x",
      source: "metricool",
      metricoolBlogId: "8170651",
    });
    expect(m.ok && m.value.metricoolBlogId).toBe(8170651);
    const h = parseAccountInput({
      platform: "tiktok",
      handle: "x",
      source: "manual",
      metricoolBlogId: 3,
    });
    expect(h.ok && h.value.metricoolBlogId).toBeNull();
  });

  it.each([
    [{ platform: "youtube", handle: "x" }, "platform"],
    [{ platform: "instagram", handle: "two words" }, "handle"],
    [{ platform: "instagram", handle: "x", kind: "friend" }, "kind"],
    [{ platform: "instagram", handle: "x", source: "scraper" }, "source"],
    [
      { platform: "instagram", handle: "x", source: "metricool", metricoolBlogId: -1 },
      "metricoolBlogId",
    ],
  ])("rejects %j (%s)", (body, field) => {
    const r = parseAccountInput(body);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(field);
  });
});

describe("parseAccountPatch", () => {
  it("only takes the fields present", () => {
    expect(parseAccountPatch({ label: "New" })).toEqual({ ok: true, value: { label: "New" } });
    expect(parseAccountPatch({ kind: "competitor", handle: "ignored" })).toEqual({
      ok: true,
      value: { kind: "competitor" },
    });
    expect(parseAccountPatch({ kind: "x" }).ok).toBe(false);
  });
});

describe("parseSnapshotInput", () => {
  it("defaults to today and accepts formatted numbers", () => {
    expect(parseSnapshotInput({ followers: "1 250" }, TODAY)).toEqual({
      ok: true,
      value: { day: TODAY, followers: 1250, postsTotal: null },
    });
    expect(
      parseSnapshotInput({ day: "2026-12-01", followers: 10, postsTotal: "3" }, TODAY)
    ).toEqual({
      ok: true,
      value: { day: "2026-12-01", followers: 10, postsTotal: 3 },
    });
  });

  it.each([
    [{ followers: "" }],
    [{ followers: -1 }],
    [{ followers: "lots" }],
    [{ followers: 1, day: "2026-12-20" }],
    [{ followers: 1, day: "19/12/2026" }],
    [{ followers: 1, postsTotal: "x" }],
  ])("rejects %j", (body) => {
    expect(parseSnapshotInput(body, TODAY).ok).toBe(false);
  });
});

describe("parsePostInput", () => {
  const id = () => "fixed-uuid";

  it("derives a stable id from the link, so the same post updates", () => {
    const a = parsePostInput(
      {
        url: "https://www.instagram.com/reel/abc/?igsh=1#x",
        publishedOn: "2026-12-10",
        format: "reel",
        views: "1200",
        likes: 50,
      },
      TODAY,
      id
    );
    const b = parsePostInput(
      { url: "https://www.instagram.com/reel/abc/", views: 1500 },
      TODAY,
      id
    );
    expect(a.ok && b.ok).toBe(true);
    if (!a.ok || !b.ok) return;
    expect(a.value.externalId).toBe("manual:https://www.instagram.com/reel/abc/");
    expect(b.value.externalId).toBe(a.value.externalId);
    expect(a.value).toMatchObject({
      format: "reel",
      views: 1200,
      likes: 50,
      comments: null,
      publishedAt: new Date("2026-12-10T12:00:00Z"),
    });
  });

  it("uses a fresh id without a link", () => {
    const r = parsePostInput({ views: 10 }, TODAY, id);
    expect(r.ok && r.value.externalId).toBe("manual:fixed-uuid");
    expect(r.ok && r.value.format).toBe("other");
  });

  it.each([
    [{ url: "javascript:alert(1)" }],
    [{ url: "not a url" }],
    [{ publishedOn: "2026-12-25" }],
    [{ format: "tweet" }],
    [{ views: "many" }],
  ])("rejects %j", (body) => {
    expect(parsePostInput(body, TODAY, id).ok).toBe(false);
  });
});

// Every admin social route checks the admin allowlist itself: the nav link
// is hidden from others, but that is a convenience, not the gate.
describe("admin social routes", () => {
  const root = resolve(__dirname, "../app/api/v2/admin/social");
  const routes: string[] = [];
  const walk = (dir: string) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (f === "route.ts") routes.push(p);
    }
  };
  walk(root);

  it("finds the routes", () => {
    expect(routes.length).toBeGreaterThanOrEqual(6);
  });

  it.each(routes.map((r) => [r.slice(root.length) || "/"]))("%s gates every handler", (rel) => {
    const src = readFileSync(join(root, rel), "utf8");
    const handlers = src.match(/export async function (GET|POST|PATCH|PUT|DELETE)\b/g) ?? [];
    const gates =
      src.match(
        /const admin = await requireAdmin\(req\);\s*if \(admin instanceof NextResponse\) return admin;/g
      ) ?? [];
    expect(handlers.length).toBeGreaterThan(0);
    expect(gates.length).toBe(handlers.length);
  });

  it("the cron route takes the cron secret or an admin, and GET only the secret", () => {
    const src = readFileSync(resolve(__dirname, "../app/api/cron/social-sync/route.ts"), "utf8");
    expect(src).toMatch(
      /if \(!hasCronSecret\(req\)\) \{\s*const admin = await requireAdmin\(req\);/
    );
    expect(src).toMatch(
      /export async function GET[\s\S]*?if \(!hasCronSecret\(req\)\) \{\s*return NextResponse\.json\(\{ message: "Unauthorized" \}, \{ status: 401 \}\);/
    );
  });
});
