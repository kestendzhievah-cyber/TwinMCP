import { describe, expect, it, vi } from "vitest";
import {
  MetricoolClient,
  MetricoolError,
  mapBrand,
  mapInstagramPost,
  mapInstagramReel,
  mapTikTokVideo,
  mapTimeline,
  metricoolConfig,
  parseMetricoolDate,
  unwrapList,
  zonedToUtc,
} from "@/lib/social/metricool";

const TOKEN = "test-token-not-real";
const cfg = { token: TOKEN, userId: "6430083" };

function fakeFetch(routes: Record<string, unknown | ((url: URL) => unknown)>) {
  const calls: { url: URL; headers: Record<string, string> }[] = [];
  const fn = vi.fn(async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string> });
    const route = routes[url.pathname.replace(/^\/api/, "")];
    const body = typeof route === "function" ? route(url) : route;
    if (body === undefined) return new Response("{}", { status: 404 });
    if (body instanceof Response) return body;
    return new Response(JSON.stringify(body), { status: 200 });
  });
  return { fn, calls };
}

describe("metricoolConfig", () => {
  it("needs both the token and a numeric user id", () => {
    expect(metricoolConfig({ METRICOOL_USER_TOKEN: "t", METRICOOL_USER_ID: "12" })).toEqual({
      token: "t",
      userId: "12",
    });
    expect(metricoolConfig({ METRICOOL_USER_TOKEN: "t" })).toBeNull();
    expect(metricoolConfig({ METRICOOL_USER_TOKEN: "t", METRICOOL_USER_ID: "me" })).toBeNull();
    expect(metricoolConfig({ METRICOOL_USER_TOKEN: " ", METRICOOL_USER_ID: "12" })).toBeNull();
  });
});

describe("MetricoolClient", () => {
  it("authenticates with X-Mc-Auth and sends userId, blogId and the range", async () => {
    const { fn, calls } = fakeFetch({ "/v2/analytics/posts/tiktok": { data: [] } });
    const client = new MetricoolClient(cfg, { fetch: fn });
    await client.posts(1234567, "tiktok", "2026-12-01", "2026-12-19");
    const { url, headers } = calls[0];
    expect(url.origin + url.pathname).toBe(
      "https://app.metricool.com/api/v2/analytics/posts/tiktok"
    );
    expect(headers["X-Mc-Auth"]).toBe(TOKEN);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      userId: "6430083",
      blogId: "1234567",
      from: "2026-12-01T00:00:00",
      to: "2026-12-19T23:59:59",
      timezone: "Europe/Paris",
    });
    // The token never travels in the URL.
    expect(url.toString()).not.toContain(TOKEN);
  });

  it("explains an auth failure without echoing the token or the body", async () => {
    const { fn } = fakeFetch({
      "/admin/simpleProfiles": new Response(`{"error":"bad token ${TOKEN}"}`, { status: 401 }),
    });
    const err = await new MetricoolClient(cfg, { fetch: fn }).listBrands().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(MetricoolError);
    expect((err as MetricoolError).status).toBe(401);
    expect((err as Error).message).toContain("METRICOOL_USER_TOKEN");
    expect((err as Error).message).not.toContain(TOKEN);
  });

  it("lists brands with their handles", async () => {
    const { fn } = fakeFetch({
      "/admin/simpleProfiles": [
        {
          id: 1234567,
          label: "TwinMCP",
          instagram: "TwinMCP",
          tiktok: "@twinmcp",
          timezone: "Europe/Paris",
        },
        { label: "no id" },
      ],
    });
    expect(await new MetricoolClient(cfg, { fetch: fn }).listBrands()).toEqual([
      {
        blogId: 1234567,
        label: "TwinMCP",
        instagram: "twinmcp",
        tiktok: "twinmcp",
        timezone: "Europe/Paris",
      },
    ]);
  });

  it("tries the next follower metric when the first one has no series", async () => {
    const { fn, calls } = fakeFetch({
      "/v2/analytics/timelines": (url: URL) =>
        url.searchParams.get("metric") === "followers"
          ? { data: [{ metric: "followers", values: [] }] }
          : {
              data: [
                {
                  metric: "followers_count",
                  values: [{ dateTime: "2026-12-18T00:00:00+01:00", value: 120 }],
                },
              ],
            },
    });
    const points = await new MetricoolClient(cfg, { fetch: fn }).followers(
      1,
      "instagram",
      "2026-12-01",
      "2026-12-19"
    );
    expect(points).toEqual([{ day: "2026-12-18", value: 120 }]);
    expect(calls.map((c) => c.url.searchParams.get("metric"))).toEqual([
      "followers",
      "followers_count",
    ]);
    expect(calls[0].url.searchParams.get("subject")).toBe("account");
    expect(calls[0].url.searchParams.get("network")).toBe("instagram");
  });

  it("asks TikTok for followers_count first, without a subject", async () => {
    const { fn, calls } = fakeFetch({
      "/v2/analytics/timelines": {
        data: [{ values: [{ dateTime: "2026-12-18T00:00:00", value: 5 }] }],
      },
    });
    await new MetricoolClient(cfg, { fetch: fn }).followers(
      1,
      "tiktok",
      "2026-12-01",
      "2026-12-19"
    );
    expect(calls[0].url.searchParams.get("metric")).toBe("followers_count");
    expect(calls[0].url.searchParams.has("subject")).toBe(false);
  });

  it("merges Instagram feed posts and reels, and keeps one half when the other fails", async () => {
    const feed = {
      data: [
        {
          postId: "p1",
          type: "CAROUSEL_ALBUM",
          publishedAt: { dateTime: "2026-12-10T18:00:00", timezone: "Europe/Paris" },
          likes: 10,
        },
      ],
    };
    const reels = {
      data: [
        {
          reelId: "r1",
          publishedAt: { dateTime: "2026-12-11T18:00:00", timezone: "Europe/Paris" },
          views: 900,
        },
      ],
    };
    const both = fakeFetch({
      "/v2/analytics/posts/instagram": feed,
      "/v2/analytics/reels/instagram": reels,
    });
    const r = await new MetricoolClient(cfg, { fetch: both.fn }).posts(
      1,
      "instagram",
      "2026-12-01",
      "2026-12-19"
    );
    expect(r.posts.map((p) => [p.externalId, p.format])).toEqual([
      ["ig:p1", "carousel"],
      ["ig:r1", "reel"],
    ]);
    expect(r.warnings).toEqual([]);

    const half = fakeFetch({ "/v2/analytics/posts/instagram": feed });
    const r2 = await new MetricoolClient(cfg, { fetch: half.fn }).posts(
      1,
      "instagram",
      "2026-12-01",
      "2026-12-19"
    );
    expect(r2.posts).toHaveLength(1);
    expect(r2.warnings[0]).toContain("/v2/analytics/reels/instagram answered 404");

    const none = fakeFetch({});
    await expect(
      new MetricoolClient(cfg, { fetch: none.fn }).posts(1, "instagram", "2026-12-01", "2026-12-19")
    ).rejects.toBeInstanceOf(MetricoolError);
  });

  it("turns a network failure into a MetricoolError", async () => {
    const fn = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(new MetricoolClient(cfg, { fetch: fn }).listBrands()).rejects.toThrow(
      "Metricool /admin/simpleProfiles failed"
    );
  });
});

describe("dates", () => {
  it("reads a wall-clock time in its time zone", () => {
    expect(zonedToUtc("2026-12-10T18:00:00", "Europe/Paris")?.toISOString()).toBe(
      "2026-12-10T17:00:00.000Z"
    );
    expect(zonedToUtc("2026-07-10T18:00:00", "Europe/Madrid")?.toISOString()).toBe(
      "2026-07-10T16:00:00.000Z"
    );
    expect(zonedToUtc("2026-12-10T18:00:00", "Not/AZone")?.toISOString()).toBe(
      "2026-12-10T18:00:00.000Z"
    );
  });

  it("parses every shape Metricool sends", () => {
    expect(
      parseMetricoolDate({
        dateTime: "2026-12-10T18:00:00",
        timezone: "Europe/Madrid",
      })?.toISOString()
    ).toBe("2026-12-10T17:00:00.000Z");
    expect(parseMetricoolDate("2026-12-10T18:00:00Z")?.toISOString()).toBe(
      "2026-12-10T18:00:00.000Z"
    );
    expect(parseMetricoolDate("2026-12-10T18:00:00+01:00")?.toISOString()).toBe(
      "2026-12-10T17:00:00.000Z"
    );
    expect(parseMetricoolDate(1796925600)?.toISOString()).toBe("2026-12-10T18:00:00.000Z");
    expect(parseMetricoolDate("1796925600000")?.toISOString()).toBe("2026-12-10T18:00:00.000Z");
    expect(parseMetricoolDate("")).toBeNull();
    expect(parseMetricoolDate("not a date")).toBeNull();
    expect(parseMetricoolDate(null)).toBeNull();
  });
});

describe("mappers", () => {
  it("unwraps v2 lists and bare arrays", () => {
    expect(unwrapList({ data: [1] })).toEqual([1]);
    expect(unwrapList([2])).toEqual([2]);
    expect(unwrapList({ nope: true })).toEqual([]);
    expect(unwrapList(null)).toEqual([]);
  });

  it("keeps one point per day from the first series that has points", () => {
    expect(
      mapTimeline({
        data: [
          { metric: "a", values: [] },
          {
            metric: "b",
            values: [
              { dateTime: "2026-12-12T00:00:00+01:00", value: 102 },
              { dateTime: "2026-12-11T00:00:00+01:00", value: "101" },
              { dateTime: "2026-12-12T12:00:00+01:00", value: 103 },
              { dateTime: "bad", value: 1 },
              { dateTime: "2026-12-13T00:00:00+01:00", value: null },
            ],
          },
          { metric: "c", values: [{ dateTime: "2026-12-14T00:00:00", value: 999 }] },
        ],
      })
    ).toEqual([
      { day: "2026-12-11", value: 101 },
      { day: "2026-12-12", value: 103 },
    ]);
  });

  it("maps an Instagram post (missing numbers stay null)", () => {
    expect(
      mapInstagramPost({
        postId: "123",
        type: "FEED_IMAGE",
        url: "https://www.instagram.com/p/abc/",
        content: "  Host MCP servers  ",
        publishedAt: { dateTime: "2026-12-10T18:00:00", timezone: "Europe/Paris" },
        impressions: 1500,
        reach: 1200,
        likes: 80,
        comments: 4,
        saved: 9,
      })
    ).toEqual({
      externalId: "ig:123",
      url: "https://www.instagram.com/p/abc/",
      caption: "Host MCP servers",
      format: "post",
      publishedAt: new Date("2026-12-10T17:00:00Z"),
      views: 1500,
      reach: 1200,
      likes: 80,
      comments: 4,
      shares: null,
      saves: 9,
    });
    expect(mapInstagramPost({ type: "IMAGE" })).toBeNull();
    expect(mapInstagramPost({ postId: "1", publishedAt: { dateTime: "x" } })).toBeNull();
  });

  it("maps a reel, preferring views over impressions", () => {
    const r = mapInstagramReel({
      reelId: "r9",
      publishedAt: "2026-12-10T18:00:00Z",
      views: 4000,
      impressions: 9999,
      url: "javascript:alert(1)",
    });
    expect(r).toMatchObject({ externalId: "ig:r9", format: "reel", views: 4000, url: null });
  });

  it("maps a TikTok video", () => {
    expect(
      mapTikTokVideo({
        videoId: "7450",
        createTime: "1796925600",
        shareUrl: "https://www.tiktok.com/@twinmcp/video/7450",
        videoDescription: "MCP in 30 seconds",
        viewCount: 12000,
        likeCount: 900,
        commentCount: 30,
        shareCount: 12,
        saves: 40,
        reach: 10000,
      })
    ).toEqual({
      externalId: "tt:7450",
      url: "https://www.tiktok.com/@twinmcp/video/7450",
      caption: "MCP in 30 seconds",
      format: "video",
      publishedAt: new Date("2026-12-10T18:00:00Z"),
      views: 12000,
      reach: 10000,
      likes: 900,
      comments: 30,
      shares: 12,
      saves: 40,
    });
  });

  it("maps a brand", () => {
    expect(mapBrand({ id: "5", title: "T" })).toEqual({
      blogId: 5,
      label: "T",
      instagram: null,
      tiktok: null,
      timezone: null,
    });
    expect(mapBrand("x")).toBeNull();
  });
});
