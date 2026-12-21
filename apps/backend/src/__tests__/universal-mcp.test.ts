import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";

// The universal MCP URL, /api/mcp (lib/mcp/universal.ts): one URL for every
// account, the server taken from the credential, then the very handler of
// /api/mcp/<server> (lib/mcp/server-endpoint.ts). Also: the OAuth consent
// binding that feeds it, and the per-server routes, which must not change.

const mocks = vi.hoisted(() => ({
  authenticateRequest: vi.fn(),
  requireSessionUser: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ authenticateRequest: mocks.authenticateRequest }));
vi.mock("@/lib/session", () => ({ requireSessionUser: mocks.requireSessionUser }));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("@/lib/provisioning", () => ({
  TWINMCP_DOCS_SLUG: "twinmcp-docs",
  RuntimeGoneError: class extends Error {},
  claimReprovision: vi.fn(),
  isInsufficientCreditError: () => false,
  resumeServer: vi.fn(),
}));
vi.mock("@/lib/queue/qstash", () => ({ enqueue: vi.fn() }));
vi.mock("@/lib/activity/record", () => ({ recordToolCall: vi.fn() }));
vi.mock("@/lib/analytics/server", () => ({ trackServer: vi.fn() }));
vi.mock("@/lib/usage-metrics", () => ({ recordMcpUsage: vi.fn() }));
vi.mock("@/lib/billing/quota-nudge", () => ({ notifyCreditExhausted: vi.fn() }));
vi.mock("@/lib/wallet/ledger", () => ({ hasCredit: vi.fn(async () => true), debit: vi.fn() }));
vi.mock("@/lib/wallet/after-debit", () => ({ afterBalanceChange: vi.fn() }));

// ---------------------------------------------------------------------------
// A fake database that answers from fixtures. Each query's WHERE is rendered
// by drizzle's own dialect, so the tests see the real parameters (which
// server a request loaded, whose servers were listed).
// ---------------------------------------------------------------------------

interface FakeServer {
  id: string;
  slug: string;
  name: string;
  userId: string;
  status: string;
  mcps: string[];
}

const fake = vi.hoisted(() => ({
  servers: [] as FakeServer[],
  client: null as Record<string, unknown> | null,
  /** Params of every loadServer query (server endpoint). */
  loads: [] as unknown[][],
  /** Params of every "list the user's servers" query. */
  lists: [] as unknown[][],
  /** Rows inserted into oauth_codes. */
  codes: [] as Record<string, unknown>[],
}));

const dialect = new PgDialect();
const paramsOf = (cond: unknown): unknown[] => (cond ? dialect.sqlToQuery(cond as SQL).params : []);

vi.mock("@/db", async () => {
  const { servers } = await import("@/db/schema/platform");
  const { oauthClients, oauthCodes } = await import("@/db/schema/oauth");

  function answer(fields: Record<string, unknown> | undefined, table: unknown, params: unknown[]) {
    if (table === oauthClients) return fake.client ? [fake.client] : [];
    if (table !== servers) return [];
    const [userId, ...rest] = params;
    const mine = fake.servers.filter((s) => s.userId === userId);
    if (fields && "serverStatus" in fields) {
      // loadServer: one row per enabled MCP (left joins), by id or slug.
      fake.loads.push(params);
      const s = mine.find((x) => rest.includes(x.id) || rest.includes(x.slug));
      if (!s) return [];
      const base = {
        serverId: s.id,
        serverSlug: s.slug,
        serverStatus: s.status,
        hostType: "upstash_box",
        boxId: "box-1",
        mcpEndpoint: null,
        tokenCiphertext: null,
        tokenIv: null,
        tokenTag: null,
        toolPolicy: null,
      };
      if (s.mcps.length === 0) return [{ ...base, userServerId: null, mcpSlug: null }];
      return s.mcps.map((m) => ({ ...base, userServerId: `${s.id}:${m}`, mcpSlug: m }));
    }
    // The user's servers (universal pick, consent): destroyed ones excluded.
    fake.lists.push(params);
    return mine
      .filter((s) => s.status !== "destroyed")
      .map((s) => ({ id: s.id, slug: s.slug, name: s.name }));
  }

  function select(fields?: Record<string, unknown>) {
    let table: unknown;
    let cond: unknown;
    const q: Record<string, unknown> = {};
    q.from = (t: unknown) => ((table = t), q);
    q.where = (c: unknown) => ((cond = c), q);
    for (const m of ["leftJoin", "innerJoin", "orderBy", "limit"]) q[m] = () => q;
    q.then = (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) =>
      Promise.resolve()
        .then(() => answer(fields, table, paramsOf(cond)))
        .then(res, rej);
    return q;
  }

  return {
    getDb: () => ({
      select,
      insert: (table: unknown) => ({
        values: (v: Record<string, unknown>) => {
          if (table === oauthCodes) fake.codes.push(v);
          return Promise.resolve();
        },
      }),
      update: () => ({ set: () => ({ where: () => Promise.resolve() }) }),
    }),
  };
});

import * as universalRoute from "@/app/api/mcp/route";
import * as serverRoute from "@/app/api/mcp/[serverSlug]/route";
import * as authorizeRoute from "@/app/oauth/authorize/route";
import { GET as prmRoot } from "@/app/.well-known/oauth-protected-resource/route";
import { GET as prmPath } from "@/app/.well-known/oauth-protected-resource/[...path]/route";
import {
  consentServerChoice,
  isUniversalResource,
  parseResource,
  resolveConsentServer,
} from "@/lib/oauth";
import {
  AMBIGUOUS_URL_LIMIT,
  boundServerRef,
  pickUniversalServer,
  universalPickMessage,
} from "@/lib/mcp/universal";
import { universalMcpUrl } from "@/lib/mcp/client-config";
import { PROXY_ERROR, PROXY_REQUEST_ID_HEADER } from "@/lib/errors";
import { SERVER_SCOPE_MESSAGE } from "@/lib/auth/key-scope";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const ORIGIN = "https://twinmcp.fr";
const UNIVERSAL = `${ORIGIN}/api/mcp`;

const ALPHA: FakeServer = {
  id: "srv-a",
  slug: "alpha",
  name: "Alpha",
  userId: "u1",
  status: "running",
  mcps: ["twinmcp-docs"],
};
const BETA: FakeServer = {
  id: "srv-b",
  slug: "beta",
  name: "Beta",
  userId: "u1",
  status: "running",
  mcps: ["twinmcp-docs"],
};
const GONE: FakeServer = {
  id: "srv-x",
  slug: "gone",
  name: "Gone",
  userId: "u1",
  status: "destroyed",
  mcps: [],
};

type Via = "api_key" | "oauth";

/** An AuthedContext as lib/auth.ts builds it. */
function principal(opts: {
  scope?: "full" | "mcp_proxy";
  serverId?: string | null;
  resourceServerSlug?: string | null;
  via?: Via;
}) {
  const via = opts.via ?? "api_key";
  return {
    userId: "u1",
    apiKeyId: "k1",
    apiKey: {
      id: "k1",
      scope: opts.scope ?? (via === "oauth" ? "mcp_proxy" : "full"),
      serverId: opts.serverId ?? null,
      expiresAt: null,
      externalUserId: null,
      ...(via === "oauth" ? { resourceServerSlug: opts.resourceServerSlug ?? null } : {}),
    },
    ...(via === "oauth" ? { via } : {}),
    plan: "free",
    hasStripeCustomer: false,
  };
}

function rpcRequest(path: string, method: string, opts: { token?: boolean } = {}) {
  return new NextRequest(`${ORIGIN}${path}`, {
    method: "POST",
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: {} }),
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...(opts.token === false ? {} : { authorization: "Bearer ctx7sk_test" }),
    },
  });
}

const postUniversal = (method: string, opts?: { token?: boolean }) =>
  universalRoute.POST(rpcRequest("/api/mcp", method, opts));

const postServer = (slug: string, method: string) =>
  serverRoute.POST(rpcRequest(`/api/mcp/${slug}`, method), {
    params: Promise.resolve({ serverSlug: slug }),
  });

/** The server id or slug the (only) loadServer query of a request named. */
function loadedRef(): unknown {
  expect(fake.loads).toHaveLength(1);
  return fake.loads[0][1];
}

beforeAll(() => {
  process.env.OAUTH_ISSUER = ORIGIN;
  delete process.env.OAUTH_DISABLED;
});

beforeEach(() => {
  mocks.authenticateRequest.mockReset();
  mocks.requireSessionUser.mockReset();
  fake.servers = [ALPHA, BETA, GONE];
  fake.client = null;
  fake.loads = [];
  fake.lists = [];
  fake.codes = [];
});

// ---------------------------------------------------------------------------
// 401 discovery
// ---------------------------------------------------------------------------

describe("/api/mcp without a token: OAuth discovery", () => {
  const RESOURCE_METADATA = `resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource/api/mcp"`;

  it("POST answers 401 with WWW-Authenticate pointing at this resource's metadata", async () => {
    mocks.authenticateRequest.mockResolvedValue(null);
    const res = await postUniversal("initialize", { token: false });
    expect(res.status).toBe(401);
    const www = res.headers.get("www-authenticate") ?? "";
    expect(www).toContain('Bearer realm="twinmcp"');
    expect(www).toContain(RESOURCE_METADATA);
    expect(www).toContain('scope="mcp"');
    expect(www).not.toContain("invalid_token");
    expect(res.headers.get(PROXY_REQUEST_ID_HEADER)).toBeTruthy();
    expect((await res.json()).error.code).toBe(PROXY_ERROR.UNAUTHORIZED);
    expect(fake.loads).toHaveLength(0);
  });

  it("an invalid token gets the same 401, flagged invalid_token", async () => {
    mocks.authenticateRequest.mockResolvedValue(null);
    const res = await postUniversal("initialize");
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toContain('error="invalid_token"');
  });

  it("GET answers 401 too (a probe may GET first), 405 once authenticated", async () => {
    mocks.authenticateRequest.mockResolvedValue(null);
    const anon = await universalRoute.GET(new NextRequest(UNIVERSAL));
    expect(anon.status).toBe(401);
    expect(anon.headers.get("www-authenticate")).toContain(RESOURCE_METADATA);

    mocks.authenticateRequest.mockResolvedValue(principal({}));
    const authed = await universalRoute.GET(
      new NextRequest(UNIVERSAL, { headers: { authorization: "Bearer ctx7sk_test" } })
    );
    expect(authed.status).toBe(405);
    expect(authed.headers.get("allow")).toBe("POST, DELETE");
  });

  it("DELETE answers 401 without a token, 200 with one", async () => {
    mocks.authenticateRequest.mockResolvedValue(null);
    expect(
      (await universalRoute.DELETE(new NextRequest(UNIVERSAL, { method: "DELETE" }))).status
    ).toBe(401);
    mocks.authenticateRequest.mockResolvedValue(principal({}));
    expect(
      (await universalRoute.DELETE(new NextRequest(UNIVERSAL, { method: "DELETE" }))).status
    ).toBe(200);
  });

  it("both protected-resource documents describe the universal URL", async () => {
    const root = await prmRoot();
    expect((await root.json()).resource).toBe(UNIVERSAL);
    const inserted = await prmPath(
      new Request(`${ORIGIN}/.well-known/oauth-protected-resource/api/mcp`),
      {
        params: Promise.resolve({ path: ["api", "mcp"] }),
      }
    );
    expect(inserted.status).toBe(200);
    const doc = await inserted.json();
    expect(doc.resource).toBe(UNIVERSAL);
    expect(doc.authorization_servers).toEqual([ORIGIN]);
    expect(doc.scopes_supported).toEqual(["mcp"]);
  });
});

// ---------------------------------------------------------------------------
// Which server a request targets
// ---------------------------------------------------------------------------

describe("/api/mcp picks the server from the credential", () => {
  it("OAuth bound to the server chosen on the consent screen: that server, no list query", async () => {
    mocks.authenticateRequest.mockResolvedValue(principal({ via: "oauth", serverId: "srv-b" }));
    const res = await postUniversal("initialize");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.result.protocolVersion).toBeTruthy();
    expect(body.result.serverInfo).toBeTruthy();
    expect(res.headers.get("mcp-session-id")).toBeTruthy();
    expect(loadedRef()).toBe("srv-b");
    expect(fake.lists).toHaveLength(0);
  });

  it("OAuth token whose resource names a server (/api/mcp/<slug>): that server", async () => {
    mocks.authenticateRequest.mockResolvedValue(
      principal({ via: "oauth", resourceServerSlug: "alpha" })
    );
    expect((await postUniversal("ping")).status).toBe(200);
    expect(loadedRef()).toBe("alpha");
    expect(fake.lists).toHaveLength(0);
  });

  it("API key bound to a server: that server, through the shared aggregate (tools/list)", async () => {
    mocks.authenticateRequest.mockResolvedValue(
      principal({ scope: "mcp_proxy", serverId: "srv-a" })
    );
    const res = await postUniversal("tools/list");
    expect(res.status).toBe(200);
    const names = (await res.json()).result.tools.map((t: { name: string }) => t.name);
    expect(names).toContain("twinmcp-docs__get-context");
    expect(loadedRef()).toBe("srv-a");
    expect(fake.lists).toHaveLength(0);
  });

  it("single-server default: a full key on an account with one server reaches it", async () => {
    fake.servers = [ALPHA, GONE];
    mocks.authenticateRequest.mockResolvedValue(principal({ scope: "full" }));
    expect((await postUniversal("initialize")).status).toBe(200);
    expect(fake.lists).toHaveLength(1);
    expect(fake.lists[0][0]).toBe("u1");
    expect(loadedRef()).toBe("srv-a");
  });

  it("single-server default: an 'All my servers' OAuth grant with one server reaches it", async () => {
    fake.servers = [BETA];
    mocks.authenticateRequest.mockResolvedValue(principal({ via: "oauth" }));
    expect((await postUniversal("tools/list")).status).toBe(200);
    expect(loadedRef()).toBe("srv-b");
  });

  it("ambiguous key: a JSON-RPC error naming the per-server URLs, nothing loaded", async () => {
    mocks.authenticateRequest.mockResolvedValue(principal({ scope: "full" }));
    const res = await postUniversal("initialize");
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.jsonrpc).toBe("2.0");
    expect(body.id).toBe(1);
    expect(body.error.code).toBe(PROXY_ERROR.INVALID_REQUEST);
    expect(body.error.message).toContain(`${ORIGIN}/api/mcp/alpha (Alpha)`);
    expect(body.error.message).toContain(`${ORIGIN}/api/mcp/beta (Beta)`);
    expect(body.error.message).not.toContain("/api/mcp/gone");
    expect(body.error.message).toContain("API key bound to one server");
    expect(body.servers).toEqual([
      { slug: "alpha", name: "Alpha", url: `${ORIGIN}/api/mcp/alpha` },
      { slug: "beta", name: "Beta", url: `${ORIGIN}/api/mcp/beta` },
    ]);
    expect(fake.loads).toHaveLength(0);
  });

  it("ambiguous OAuth grant: the error says to connect again and pick a server", async () => {
    mocks.authenticateRequest.mockResolvedValue(principal({ via: "oauth" }));
    const res = await postUniversal("tools/list");
    expect(res.status).toBe(400);
    expect((await res.json()).error.message).toMatch(/Connect again and pick one server/);
  });

  it("no server yet: 404 that says so", async () => {
    fake.servers = [GONE];
    mocks.authenticateRequest.mockResolvedValue(principal({ scope: "full" }));
    const res = await postUniversal("initialize");
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe(PROXY_ERROR.NOT_FOUND);
    expect(body.error.message).toContain(`${ORIGIN}/dashboard/servers`);
  });

  it("a binding to a server that no longer exists: 404", async () => {
    mocks.authenticateRequest.mockResolvedValue(
      principal({ scope: "mcp_proxy", serverId: "srv-deleted" })
    );
    const res = await postUniversal("initialize");
    expect(res.status).toBe(404);
    expect((await res.json()).error.message).toMatch(/no longer exists/);
  });

  it("parse errors still come first (no server lookup for a bad body)", async () => {
    mocks.authenticateRequest.mockResolvedValue(principal({ scope: "full" }));
    const res = await universalRoute.POST(
      new NextRequest(UNIVERSAL, {
        method: "POST",
        body: "{not json",
        headers: { authorization: "Bearer ctx7sk_test" },
      })
    );
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe(PROXY_ERROR.PARSE_ERROR);
    expect(fake.lists).toHaveLength(0);
  });
});

describe("pickUniversalServer / universalPickMessage (pure)", () => {
  const owned = [
    { id: "a", slug: "alpha", name: "Alpha" },
    { id: "b", slug: "beta", name: "Beta" },
  ];

  it("a bound server wins over everything, then the resource slug, then the only server", () => {
    expect(pickUniversalServer({ serverId: "b", resourceServerSlug: "alpha" }, owned)).toEqual({
      kind: "server",
      ref: { id: "b" },
    });
    expect(pickUniversalServer({ serverId: null, resourceServerSlug: "alpha" }, owned)).toEqual({
      kind: "server",
      ref: { slug: "alpha" },
    });
    expect(pickUniversalServer({ serverId: null }, [owned[1]])).toEqual({
      kind: "server",
      ref: { id: "b" },
    });
    expect(pickUniversalServer({ serverId: null }, [])).toEqual({ kind: "no_server" });
    expect(pickUniversalServer({ serverId: null }, owned)).toEqual({
      kind: "ambiguous",
      servers: owned,
    });
    expect(pickUniversalServer(undefined, owned).kind).toBe("ambiguous");
  });

  it("boundServerRef needs no list when the credential names its server", () => {
    expect(boundServerRef({ serverId: "a" })).toEqual({ id: "a" });
    expect(boundServerRef({ serverId: null, resourceServerSlug: "beta" })).toEqual({
      slug: "beta",
    });
    expect(boundServerRef({ serverId: null })).toBeNull();
    expect(boundServerRef(undefined)).toBeNull();
  });

  it("names at most AMBIGUOUS_URL_LIMIT URLs, then a count", () => {
    const many = Array.from({ length: AMBIGUOUS_URL_LIMIT + 3 }, (_, i) => ({
      id: `id${i}`,
      slug: `s${i}`,
      name: `S${i}`,
    }));
    const msg = universalPickMessage(
      { kind: "ambiguous", servers: many },
      { origin: ORIGIN, universalUrl: UNIVERSAL }
    );
    expect(msg).toContain(`${ORIGIN}/api/mcp/s0 (S0)`);
    expect(msg).not.toContain(`/api/mcp/s${AMBIGUOUS_URL_LIMIT} `);
    expect(msg).toContain("and 3 more");
    expect(msg).toContain(`reaches ${AMBIGUOUS_URL_LIMIT + 3} servers`);
  });

  it("universalMcpUrl is /api/mcp on the origin, router mode as a query", () => {
    expect(universalMcpUrl("https://twinmcp.fr/")).toBe(UNIVERSAL);
    expect(universalMcpUrl("https://twinmcp.fr", { router: true })).toBe(
      `${UNIVERSAL}?mode=router`
    );
  });
});

// ---------------------------------------------------------------------------
// OAuth consent: the server picker that binds the grant
// ---------------------------------------------------------------------------

describe("consent server choice (pure)", () => {
  const a = { id: "a", slug: "alpha" };
  const b = { id: "b", slug: "beta" };

  it("recognises the universal resource, and only it", () => {
    expect(isUniversalResource(UNIVERSAL)).toBe(true);
    expect(isUniversalResource(`${UNIVERSAL}/`)).toBe(true);
    expect(isUniversalResource(`${ORIGIN}/mcp`)).toBe(true);
    expect(isUniversalResource(`${UNIVERSAL}/alpha`)).toBe(false);
    expect(isUniversalResource(ORIGIN)).toBe(false);
    expect(isUniversalResource(null)).toBe(false);
    // The resource indicator itself is accepted and names no server.
    expect(parseResource(UNIVERSAL, [ORIGIN])).toEqual({
      ok: true,
      resource: UNIVERSAL,
      serverSlug: null,
    });
  });

  it("universal + one server: picked without asking; + none: unbound", () => {
    expect(consentServerChoice([a], { serverSlug: null, universal: true })).toEqual({
      kind: "fixed",
      serverId: "a",
    });
    expect(consentServerChoice([], { serverSlug: null, universal: true })).toEqual({
      kind: "fixed",
      serverId: null,
    });
  });

  it("universal + several servers: a picker without 'All my servers'", () => {
    expect(consentServerChoice([a, b], { serverSlug: null, universal: true })).toEqual({
      kind: "pick",
      allowAll: false,
      preselected: "a",
    });
  });

  it("per-server URLs keep today's picker: URL's server preselected, 'All' allowed", () => {
    expect(consentServerChoice([a, b], { serverSlug: "beta", universal: false })).toEqual({
      kind: "pick",
      allowAll: true,
      preselected: "b",
    });
    expect(consentServerChoice([a], { serverSlug: null, universal: false })).toEqual({
      kind: "pick",
      allowAll: true,
      preselected: "a",
    });
    expect(consentServerChoice([], { serverSlug: null, universal: false })).toEqual({
      kind: "pick",
      allowAll: true,
      preselected: "all",
    });
  });

  it("resolveConsentServer re-checks the submitted field against the user's servers", () => {
    const uni = { serverSlug: null, universal: true };
    const per = { serverSlug: null, universal: false };
    expect(resolveConsentServer("b", [a, b], uni)).toEqual({ ok: true, serverId: "b" });
    expect(resolveConsentServer("all", [a, b], uni)).toEqual({ ok: false });
    expect(resolveConsentServer("someone-elses", [a, b], uni)).toEqual({ ok: false });
    // A fixed choice ignores the field.
    expect(resolveConsentServer("all", [a], uni)).toEqual({ ok: true, serverId: "a" });
    expect(resolveConsentServer("all", [a, b], per)).toEqual({ ok: true, serverId: null });
    expect(resolveConsentServer("a", [a, b], per)).toEqual({ ok: true, serverId: "a" });
    expect(resolveConsentServer("zzz", [a, b], per)).toEqual({ ok: false });
  });
});

describe("POST /oauth/authorize stores the chosen server on the grant", () => {
  const CLIENT = {
    id: "00000000-0000-4000-8000-000000000001",
    clientId: "tmcp_client_test",
    clientName: "Claude",
    redirectUris: ["https://claude.ai/api/mcp/auth_callback"],
    clientUri: null,
    createdAt: new Date(),
    lastUsedAt: null,
  };
  const CSRF = "c".repeat(43);

  function consentPost(server: string, resource: string) {
    const form = new FormData();
    for (const [k, v] of Object.entries({
      client_id: CLIENT.clientId,
      redirect_uri: CLIENT.redirectUris[0],
      response_type: "code",
      code_challenge: "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
      code_challenge_method: "S256",
      state: "st",
      resource,
      csrf: CSRF,
      decision: "allow",
      server,
    })) {
      form.set(k, v);
    }
    return authorizeRoute.POST(
      new NextRequest(`${ORIGIN}/oauth/authorize`, {
        method: "POST",
        body: form,
        headers: { cookie: `tmcp_oauth_csrf=${CSRF}`, "sec-fetch-site": "same-origin" },
      })
    );
  }

  beforeEach(() => {
    fake.client = CLIENT;
    mocks.requireSessionUser.mockResolvedValue({ userId: "u1" });
  });

  it("universal URL, server picked: the code carries that server and the resource", async () => {
    const res = await consentPost("srv-b", UNIVERSAL);
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toMatch(
      /^https:\/\/claude\.ai\/api\/mcp\/auth_callback\?code=tmcp_ac_/
    );
    expect(fake.codes).toHaveLength(1);
    expect(fake.codes[0]).toMatchObject({ serverId: "srv-b", resource: UNIVERSAL, userId: "u1" });
  });

  it("universal URL refuses 'All my servers' when there are several: consent again, no code", async () => {
    const res = await consentPost("all", UNIVERSAL);
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toMatch(/^\/oauth\/consent\?/);
    expect(fake.codes).toHaveLength(0);
  });

  it("universal URL with a single server binds it whatever the form says", async () => {
    fake.servers = [ALPHA, GONE];
    const res = await consentPost("all", UNIVERSAL);
    expect(res.headers.get("location")).toContain("code=");
    expect(fake.codes[0]).toMatchObject({ serverId: "srv-a" });
  });

  it("a server the user does not own is refused", async () => {
    const res = await consentPost("srv-of-someone-else", UNIVERSAL);
    expect(res.headers.get("location")).toMatch(/^\/oauth\/consent\?/);
    expect(fake.codes).toHaveLength(0);
  });

  it("per-server URL: 'All my servers' still allowed (unchanged)", async () => {
    const res = await consentPost("all", `${ORIGIN}/api/mcp/alpha`);
    expect(res.headers.get("location")).toContain("code=");
    expect(fake.codes[0]).toMatchObject({ serverId: null, resource: `${ORIGIN}/api/mcp/alpha` });
  });
});

// ---------------------------------------------------------------------------
// The per-server route is unchanged
// ---------------------------------------------------------------------------

describe("/api/mcp/<server> (unchanged)", () => {
  it("initialize and tools/list on the server the path names", async () => {
    mocks.authenticateRequest.mockResolvedValue(principal({ scope: "full" }));
    const init = await postServer("alpha", "initialize");
    expect(init.status).toBe(200);
    expect((await init.json()).result.protocolVersion).toBeTruthy();
    expect(fake.loads[0]).toEqual(["u1", "alpha"]);

    fake.loads = [];
    const list = await postServer("beta", "tools/list");
    expect(list.status).toBe(200);
    const tools = (await list.json()).result.tools.map((t: { name: string }) => t.name);
    expect(tools).toContain("twinmcp-docs__get-context");
    expect(fake.loads[0]).toEqual(["u1", "beta"]);
    // Never lists the user's servers: the path is the pick.
    expect(fake.lists).toHaveLength(0);
  });

  it("an unknown server is a 404 naming it", async () => {
    mocks.authenticateRequest.mockResolvedValue(principal({ scope: "full" }));
    const res = await postServer("nope", "initialize");
    expect(res.status).toBe(404);
    expect((await res.json()).error.message).toBe("Server 'nope' not found");
  });

  it("a key bound to another server is refused (403)", async () => {
    mocks.authenticateRequest.mockResolvedValue(
      principal({ scope: "mcp_proxy", serverId: "srv-b" })
    );
    const res = await postServer("alpha", "initialize");
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error.code).toBe(PROXY_ERROR.KEY_RESTRICTED);
    expect(body.error.message).toBe(SERVER_SCOPE_MESSAGE);
  });

  it("an OAuth token minted for another server's URL is refused (RFC 8707 audience)", async () => {
    mocks.authenticateRequest.mockResolvedValue(
      principal({ via: "oauth", resourceServerSlug: "beta" })
    );
    expect((await postServer("alpha", "initialize")).status).toBe(403);
  });

  it("no token: 401 pointing at the server's own metadata", async () => {
    mocks.authenticateRequest.mockResolvedValue(null);
    const res = await postServer("alpha", "initialize");
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toContain(
      `resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource/api/mcp/alpha"`
    );
  });

  it("GET is still a plain 405 (no auth lookup); DELETE still 200 with a key", async () => {
    const get = await serverRoute.GET(new NextRequest(`${ORIGIN}/api/mcp/alpha`));
    expect(get.status).toBe(405);
    expect(get.headers.get("allow")).toBe("POST, DELETE");
    expect(mocks.authenticateRequest).not.toHaveBeenCalled();

    mocks.authenticateRequest.mockResolvedValue(principal({}));
    const del = await serverRoute.DELETE(
      new NextRequest(`${ORIGIN}/api/mcp/alpha`, { method: "DELETE" })
    );
    expect(del.status).toBe(200);
  });
});
