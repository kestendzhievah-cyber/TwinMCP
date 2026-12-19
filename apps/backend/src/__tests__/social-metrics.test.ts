import { describe, expect, it } from "vitest";
import {
  addDays,
  bioLink,
  contentTotals,
  dayKey,
  engagementRate,
  followerDelta,
  followerSeries,
  formatBreakdown,
  isDayKey,
  lastWeeks,
  normalizeHandle,
  platformOfAttribution,
  profileUrl,
  relativeChange,
  summarizeSignups,
  topPosts,
  weekStart,
  weeklyContent,
  type PostStats,
} from "@/lib/social/metrics";
import { readAttribution } from "@/lib/analytics/attribution";
import { syncWindow } from "@/lib/social/sync";

const post = (over: Partial<PostStats> & { publishedAt: Date }): PostStats => ({
  format: "reel",
  views: null,
  reach: null,
  likes: null,
  comments: null,
  shares: null,
  saves: null,
  ...over,
});

describe("normalizeHandle", () => {
  it.each([
    ["twinmcp", "twinmcp"],
    ["@TwinMCP", "twinmcp"],
    ["  @@twin.mcp_fr ", "twin.mcp_fr"],
    ["https://www.instagram.com/twinmcp/", "twinmcp"],
    ["instagram.com/twinmcp?igsh=abc", "twinmcp"],
    ["https://www.tiktok.com/@twinmcp?lang=fr", "twinmcp"],
    ["m.tiktok.com/@twinmcp/video/123", "twinmcp"],
  ])("%s → %s", (raw, out) => {
    expect(normalizeHandle(raw)).toBe(out);
  });

  it.each([[""], ["two words"], ["a".repeat(31)], ["semi;colon"], [42], [null]])(
    "rejects %s",
    (raw) => {
      expect(normalizeHandle(raw)).toBeNull();
    }
  );
});

describe("links", () => {
  it("builds the bio link that the sign-up attribution reads back", () => {
    const link = bioLink("tiktok", "twinmcp");
    expect(link).toBe(
      "https://twinmcp.fr/?utm_source=tiktok&utm_medium=social&utm_campaign=bio&utm_content=twinmcp"
    );
    const a = readAttribution(new URL(link).search);
    expect(platformOfAttribution(a)).toBe("tiktok");
    expect(normalizeHandle(a?.utm_content)).toBe("twinmcp");
  });

  it("points to the public profile", () => {
    expect(profileUrl("instagram", "twinmcp")).toBe("https://www.instagram.com/twinmcp/");
    expect(profileUrl("tiktok", "twinmcp")).toBe("https://www.tiktok.com/@twinmcp");
  });
});

describe("platformOfAttribution", () => {
  it("reads utm_source aliases, case-insensitively", () => {
    expect(platformOfAttribution({ utm_source: "Instagram" })).toBe("instagram");
    expect(platformOfAttribution({ utm_source: "ig" })).toBe("instagram");
    expect(platformOfAttribution({ utm_source: "l.instagram.com" })).toBe("instagram");
    expect(platformOfAttribution({ utm_source: "TikTok" })).toBe("tiktok");
    expect(platformOfAttribution({ utm_source: "tt" })).toBe("tiktok");
  });

  it("falls back to the referrer host", () => {
    expect(platformOfAttribution({ utm_source: "bio", referrer_host: "l.instagram.com" })).toBe(
      "instagram"
    );
    expect(platformOfAttribution({ referrer_host: "www.tiktok.com" })).toBe("tiktok");
  });

  it("ignores everything else", () => {
    expect(platformOfAttribution(null)).toBeNull();
    expect(platformOfAttribution({ utm_source: "google" })).toBeNull();
    expect(platformOfAttribution({ referrer_host: "notinstagram.com.evil.io" })).toBeNull();
    expect(platformOfAttribution({ referrer_host: "fakeinstagram.com" })).toBeNull();
  });
});

describe("summarizeSignups", () => {
  const now = new Date("2026-12-19T12:00:00Z");
  const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000);

  it("counts by platform, window and account, and buckets by week", () => {
    const s = summarizeSignups(
      [
        {
          createdAt: daysAgo(1),
          plan: "free",
          attribution: { utm_source: "instagram", utm_content: "twinmcp" },
        },
        {
          createdAt: daysAgo(2),
          plan: "pro",
          attribution: { utm_source: "instagram", utm_content: "@TwinMCP" },
        },
        { createdAt: daysAgo(9), plan: "free", attribution: { utm_source: "ig" } },
        {
          createdAt: daysAgo(20),
          plan: "free",
          attribution: { utm_source: "tiktok", utm_content: "twinmcp" },
        },
        { createdAt: daysAgo(200), plan: "pro", attribution: { utm_source: "tiktok" } },
        { createdAt: daysAgo(1), plan: "pro", attribution: { utm_source: "google" } },
      ],
      now
    );
    expect(s.byPlatform.instagram).toEqual({ total: 3, last7: 2, prev7: 1, last30: 3, funded: 1 });
    expect(s.byPlatform.tiktok).toEqual({ total: 2, last7: 0, prev7: 0, last30: 1, funded: 1 });
    expect(s.byAccount["instagram:twinmcp"]).toMatchObject({ total: 2, last7: 2 });
    expect(s.byAccount["tiktok:twinmcp"]).toMatchObject({ total: 1, last30: 1 });
    expect(s.weekly).toHaveLength(12);
    expect(s.weekly[11]).toEqual({ week: "2026-12-14", instagram: 2, tiktok: 0 });
    // The 200-day-old sign-up is outside the 12 weeks.
    expect(s.weekly.reduce((n, w) => n + w.tiktok, 0)).toBe(1);
  });
});

describe("days and weeks", () => {
  it("uses the Paris calendar day", () => {
    expect(dayKey(new Date("2026-12-19T22:59:00Z"))).toBe("2026-12-19");
    expect(dayKey(new Date("2026-12-19T23:01:00Z"))).toBe("2026-12-20");
    expect(dayKey(new Date("2026-07-01T22:30:00Z"))).toBe("2026-07-02"); // UTC+2 in summer
  });

  it("validates day keys", () => {
    expect(isDayKey("2026-12-19")).toBe(true);
    expect(isDayKey("2026-02-30")).toBe(false);
    expect(isDayKey("2026-12-19T00:00")).toBe(false);
    expect(isDayKey(20261219)).toBe(false);
  });

  it("does calendar arithmetic and Monday weeks", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(weekStart("2026-12-19")).toBe("2026-12-14"); // Saturday
    expect(weekStart("2026-12-20")).toBe("2026-12-14"); // Sunday
    expect(weekStart("2026-12-14")).toBe("2026-12-14"); // Monday
    expect(lastWeeks("2026-12-19", 3)).toEqual(["2026-11-30", "2026-12-07", "2026-12-14"]);
  });
});

describe("followers", () => {
  const series = followerSeries([
    { day: "2026-12-19", followers: 1300 },
    { day: "2026-11-01", followers: 1000 },
    { day: "2026-12-12", followers: 1250 },
    { day: "2026-12-10", followers: null },
    { day: "2026-11-19", followers: 1100 },
  ]);

  it("sorts and drops days without a count", () => {
    expect(series.map((p) => p.day)).toEqual([
      "2026-11-01",
      "2026-11-19",
      "2026-12-12",
      "2026-12-19",
    ]);
  });

  it("measures the change against the snapshot on or before the cutoff", () => {
    expect(followerDelta(series, 7)).toBe(50); // vs 12 Dec
    expect(followerDelta(series, 30)).toBe(200); // vs 19 Nov, on the cutoff
    expect(followerDelta(series, 31)).toBe(300); // vs 1 Nov (19 Nov is after the cutoff)
    expect(followerDelta(series, 60)).toBeNull();
    expect(followerDelta(series.slice(0, 1), 7)).toBeNull();
  });
});

describe("content metrics", () => {
  const at = (d: string) => new Date(`${d}T12:00:00Z`);

  it("computes engagement on views, reach as a fallback", () => {
    expect(
      engagementRate(
        post({
          publishedAt: at("2026-12-01"),
          views: 1000,
          likes: 40,
          comments: 5,
          shares: 3,
          saves: 2,
        })
      )
    ).toBe(0.05);
    expect(engagementRate(post({ publishedAt: at("2026-12-01"), reach: 200, likes: 10 }))).toBe(
      0.05
    );
    expect(engagementRate(post({ publishedAt: at("2026-12-01"), likes: 10 }))).toBeNull();
  });

  it("totals a period, the rate only over posts that have an audience", () => {
    const t = contentTotals([
      post({ publishedAt: at("2026-12-01"), views: 1000, likes: 100 }),
      post({ publishedAt: at("2026-12-02"), likes: 50 }), // no views: not in the rate
    ]);
    expect(t).toEqual({ posts: 2, views: 1000, interactions: 150, engagementRate: 0.1 });
    expect(contentTotals([]).engagementRate).toBeNull();
  });

  it("buckets posts by publication week", () => {
    const weeks = weeklyContent(
      [
        post({ publishedAt: at("2026-12-15"), views: 500 }),
        post({ publishedAt: at("2026-12-19"), views: 300 }),
        post({ publishedAt: at("2026-12-08"), views: 100 }),
      ],
      new Date("2026-12-19T18:00:00Z"),
      3
    );
    expect(weeks.map((w) => [w.week, w.posts, w.views])).toEqual([
      ["2026-11-30", 0, 0],
      ["2026-12-07", 1, 100],
      ["2026-12-14", 2, 800],
    ]);
  });

  it("ranks the best posts, ignoring tiny audiences for the rate", () => {
    const a = post({ publishedAt: at("2026-12-01"), views: 5000, likes: 100 }); // 2 %
    const b = post({ publishedAt: at("2026-12-02"), views: 800, likes: 80 }); // 10 %
    const c = post({ publishedAt: at("2026-12-03"), views: 3, likes: 3 }); // 100 %, 3 views
    const d = post({ publishedAt: at("2026-12-04") }); // no numbers
    expect(topPosts([a, b, c, d], "views")).toEqual([a, b, c]);
    expect(topPosts([a, b, c, d], "engagement")).toEqual([b, a]);
    expect(topPosts([a, b, c], "views", 1)).toEqual([a]);
  });

  it("compares formats by average views", () => {
    const rows = formatBreakdown([
      post({ publishedAt: at("2026-12-01"), format: "reel", views: 900 }),
      post({ publishedAt: at("2026-12-02"), format: "reel", views: 100 }),
      post({ publishedAt: at("2026-12-03"), format: "carousel", views: 700 }),
    ]);
    expect(rows.map((r) => [r.format, r.posts, r.avgViews])).toEqual([
      ["carousel", 1, 700],
      ["reel", 2, 500],
    ]);
  });

  it("gives a relative change only with a base", () => {
    expect(relativeChange(150, 100)).toBe(0.5);
    expect(relativeChange(5, 0)).toBeNull();
  });
});

describe("syncWindow", () => {
  const now = new Date("2026-12-19T06:00:00Z");

  it("backfills 90 days on the first run", () => {
    expect(syncWindow(null, null, now)).toEqual({
      today: "2026-12-19",
      followersFrom: "2026-09-20",
      postsFrom: "2026-09-20",
    });
  });

  it("then resumes 3 days before the last synced day, and re-reads 35 days of posts", () => {
    expect(syncWindow(new Date("2026-12-18T06:00:00Z"), "2026-12-18", now)).toEqual({
      today: "2026-12-19",
      followersFrom: "2026-12-15",
      postsFrom: "2026-11-14",
    });
  });

  it("never asks for more than 90 days after a long gap", () => {
    expect(syncWindow(new Date("2026-01-01T00:00:00Z"), "2026-01-01", now).followersFrom).toBe(
      "2026-09-20"
    );
  });
});
