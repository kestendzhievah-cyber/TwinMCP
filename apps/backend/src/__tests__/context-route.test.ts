import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  authenticateRequest: async () => ({ userId: "u1", apiKeyId: "k1", via: "api_key", plan: "pro" }),
}));
vi.mock("@/lib/rate-limit", () => ({ checkAbuseLimit: async () => ({ ok: true }) }));
vi.mock("@/lib/usage", () => ({ logUsage: () => {} }));
vi.mock("@/lib/openai", () => ({ embed: async () => [0.1, 0.2] }));
const rows = [
  { content: "Install with npm.", position: 0, distance: 0.1 },
  { content: "Call init() first.", position: 3, distance: 0.2 },
];
vi.mock("@/db", () => ({
  getDb: () => ({
    select: () => ({
      from: () => ({ where: () => ({ orderBy: () => ({ limit: async () => rows }) }) }),
    }),
  }),
}));

const { GET } = await import("@/app/api/v2/context/route");
const get = (qs: string) => GET(new NextRequest(`https://twinmcp.fr/api/v2/context?${qs}`));

describe("GET /api/v2/context", () => {
  it("answers plain text by default (MCP docs tool, playground)", async () => {
    const res = await get("query=setup&libraryId=/acme/sdk");
    expect(res.headers.get("content-type")).toContain("text/plain");
    expect(await res.text()).toContain("Install with npm.");
  });

  // The SDK's default and `twinmcp docs --json` read this shape.
  it("answers the snippet JSON for type=json", async () => {
    const res = await get("query=setup&libraryId=/acme/sdk&type=json");
    expect(await res.json()).toEqual({
      codeSnippets: [],
      infoSnippets: [
        { content: "Install with npm.", pageId: "/acme/sdk#0" },
        { content: "Call init() first.", pageId: "/acme/sdk#3" },
      ],
    });
  });
});
