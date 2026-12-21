import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

// The relay's sessions on the in-box bridge (lib/mcp/bridge-session.ts).
// supergateway now runs stateful (one MCP process per session, reaped on
// expiry) instead of stateless (one process per request, never reaped: a box
// died after ~120 requests). A stateful bridge refuses a non-initialize
// request without a valid session, so the relay must:
//   - run session-less requests on pooled sessions it opened, reused;
//   - transparently replace a session the bridge forgot (timeout, pause);
//   - keep working with a bridge still on the old stateless launcher;
//   - say "never sent" when the session could not even be opened.

const mocks = vi.hoisted(() => ({
  hasCredit: vi.fn(),
  debit: vi.fn(),
}));

vi.mock("@/lib/wallet/ledger", () => ({ hasCredit: mocks.hasCredit, debit: mocks.debit }));
vi.mock("@/lib/wallet/after-debit", () => ({ afterBalanceChange: vi.fn() }));
vi.mock("@/lib/usage-metrics", () => ({ recordMcpUsage: vi.fn() }));
vi.mock("@/lib/billing/quota-nudge", () => ({ notifyCreditExhausted: vi.fn(async () => {}) }));
vi.mock("@/lib/analytics/server", () => ({ trackServer: vi.fn() }));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("@/db", () => ({ getDb: () => ({}) }));
vi.mock("@/lib/provisioning", () => ({
  RuntimeGoneError: class extends Error {},
  claimReprovision: vi.fn(),
  resumeServer: vi.fn(),
}));
vi.mock("@/lib/queue/qstash", () => ({ enqueue: vi.fn() }));
vi.mock("@/lib/agent/registry", () => ({ isAgentOnline: vi.fn(), relayToAgent: vi.fn() }));
vi.mock("@/lib/activity/record", () => ({ recordToolCall: vi.fn() }));
vi.mock("@/lib/oauth", () => ({ wwwAuthenticateHeader: () => "Bearer" }));

import {
  IDLE_REUSE_MS,
  MAX_IDLE_PER_BRIDGE,
  SessionOpenError,
  idleCount,
  resetBridgeSessions,
  sendThroughSession,
  takeIdleSession,
  returnIdleSession,
} from "@/lib/mcp/bridge-session";
import { forwardOnce } from "@/lib/mcp/relay";

const URL_ = "https://box-1.example/mcp";

interface Call {
  method: string;
  session: string | undefined;
  rpc: string | undefined;
}

/** A 400 as Upstash's public URL relays it: headers fine, body unreadable. */
function brokenBody400(): Response {
  const body = new ReadableStream({
    pull(controller) {
      controller.error(new TypeError("terminated"));
    },
  });
  return new Response(body, { status: 400, headers: { "transfer-encoding": "chunked" } });
}

/**
 * A fake supergateway: stateful (sessions, 400 on unknown) or stateless.
 * `brokenErrors`: its 400s arrive as through Upstash's proxy (unreadable).
 */
function fakeBridge(mode: "stateful" | "stateless" = "stateful", brokenErrors = false) {
  const sessions = new Set<string>();
  const calls: Call[] = [];
  let n = 0;
  const reply = (id: unknown, sid?: string) =>
    new Response(JSON.stringify({ jsonrpc: "2.0", id, result: { ok: true } }), {
      status: 200,
      headers: {
        "content-type": "application/json",
        ...(sid ? { "mcp-session-id": sid } : {}),
      },
    });
  const fetchMock = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    const headers = (init?.headers ?? {}) as Record<string, string>;
    const sid = headers["mcp-session-id"];
    const msg = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, session: sid, rpc: msg?.method });

    if (mode === "stateless") {
      if (method !== "POST") return new Response("Method not allowed.", { status: 405 });
      return reply(msg?.id);
    }
    if (method === "DELETE" || method === "GET") {
      if (!sid || !sessions.has(sid)) {
        if (brokenErrors) return brokenBody400();
        return new Response("Invalid or missing session ID", { status: 400 });
      }
      if (method === "DELETE") sessions.delete(sid);
      return new Response(null, { status: 200 });
    }
    if (sid && sessions.has(sid)) {
      if (msg?.id === undefined) return new Response(null, { status: 202 });
      return reply(msg.id, sid);
    }
    if (!sid && msg?.method === "initialize") {
      const id = `s${++n}`;
      sessions.add(id);
      return reply(msg.id, id);
    }
    if (brokenErrors) return brokenBody400();
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        error: { code: -32000, message: "Bad Request: No valid session ID provided" },
        id: null,
      }),
      { status: 400, headers: { "content-type": "application/json" } }
    );
  });
  vi.stubGlobal("fetch", fetchMock);
  const inits = () => calls.filter((c) => c.rpc === "initialize").length;
  const deletes = () => calls.filter((c) => c.method === "DELETE").length;
  return { sessions, calls, inits, deletes };
}

const toolsList = (id = 1) => JSON.stringify({ jsonrpc: "2.0", id, method: "tools/list" });

function post(body: string, clientSessionId: string | null = null) {
  return sendThroughSession({
    url: URL_,
    token: "tok",
    method: "POST",
    bodyText: body,
    clientSessionId,
    send: (sessionId) =>
      fetch(URL_, {
        method: "POST",
        headers: sessionId ? { "mcp-session-id": sessionId } : {},
        body,
      }),
  });
}

function request(method: "GET" | "DELETE", clientSessionId: string) {
  return sendThroughSession({
    url: URL_,
    token: "tok",
    method,
    bodyText: undefined,
    clientSessionId,
    send: (sessionId) =>
      fetch(URL_, { method, headers: sessionId ? { "mcp-session-id": sessionId } : {} }),
  });
}

beforeEach(() => resetBridgeSessions());
afterEach(() => vi.unstubAllGlobals());

describe("requests without a session run on pooled bridge sessions", () => {
  it("opens one session and reuses it for the next requests", async () => {
    const bridge = fakeBridge();
    for (let i = 0; i < 5; i++) {
      const res = await post(toolsList(i));
      expect(res.status).toBe(200);
      // The pooled session is the relay's: never shown to the caller.
      expect(res.headers.get("mcp-session-id")).toBeNull();
      expect(JSON.parse(await res.text()).id).toBe(i);
    }
    expect(bridge.inits()).toBe(1);
    expect(bridge.sessions.size).toBe(1);
    expect(idleCount(URL_)).toBe(1);
  });

  it("gives the session back only once the answer has been read", async () => {
    fakeBridge();
    const res = await post(toolsList());
    expect(idleCount(URL_)).toBe(0);
    await res.text();
    expect(idleCount(URL_)).toBe(1);
  });

  it("never shares a session between concurrent requests, and keeps few idle", async () => {
    const bridge = fakeBridge();
    const all = await Promise.all([post(toolsList(1)), post(toolsList(2)), post(toolsList(3))]);
    expect(bridge.inits()).toBe(3);
    await Promise.all(all.map((r) => r.text()));
    // Two kept for reuse, the third ended so its MCP process is reaped.
    expect(idleCount(URL_)).toBe(MAX_IDLE_PER_BRIDGE);
    await vi.waitFor(() => expect(bridge.deletes()).toBe(1));
    expect(bridge.sessions.size).toBe(MAX_IDLE_PER_BRIDGE);
  });

  it("replaces a pooled session the bridge has forgotten, without an error", async () => {
    const bridge = fakeBridge();
    await (await post(toolsList(1))).text();
    bridge.sessions.clear(); // idle timeout, or the box paused and resumed
    const res = await post(toolsList(2));
    expect(res.status).toBe(200);
    expect(JSON.parse(await res.text()).id).toBe(2);
    expect(bridge.inits()).toBe(2);
  });

  it("does not reuse an idle session close to the bridge's timeout", () => {
    returnIdleSession(URL_, null, "old", 0);
    expect(takeIdleSession(URL_, IDLE_REUSE_MS + 1)).toBeNull();
    returnIdleSession(URL_, null, "fresh", 1000);
    expect(takeIdleSession(URL_, 2000)).toBe("fresh");
  });

  it("passes a client's initialize straight through: the bridge opens its session", async () => {
    const bridge = fakeBridge();
    const res = await post(
      JSON.stringify({ jsonrpc: "2.0", id: 0, method: "initialize", params: {} })
    );
    expect(res.headers.get("mcp-session-id")).toBe("s1");
    expect(bridge.inits()).toBe(1);
    expect(idleCount(URL_)).toBe(0);
  });
});

describe("a client's own session", () => {
  it("is passed through while the bridge knows it", async () => {
    const bridge = fakeBridge();
    const init = await post(
      JSON.stringify({ jsonrpc: "2.0", id: 0, method: "initialize", params: {} })
    );
    const sid = init.headers.get("mcp-session-id")!;
    const res = await post(toolsList(), sid);
    expect(res.status).toBe(200);
    expect(bridge.calls.at(-1)?.session).toBe(sid);
    expect(bridge.inits()).toBe(1);
  });

  it("is replaced when the bridge forgot it; the client keeps its own id", async () => {
    const bridge = fakeBridge();
    const first = await post(toolsList(1), "client-sid");
    expect(first.status).toBe(200);
    expect(first.headers.get("mcp-session-id")).toBe("client-sid");
    expect(JSON.parse(await first.text()).id).toBe(1);
    expect(bridge.inits()).toBe(1);

    // The next request goes straight to the replacement session.
    const second = await post(toolsList(2), "client-sid");
    expect(second.status).toBe(200);
    expect(bridge.calls.at(-1)?.session).toBe("s1");
    expect(bridge.inits()).toBe(1);

    // Its GET stream and its DELETE follow the replacement too.
    expect((await request("GET", "client-sid")).status).toBe(200);
    expect(bridge.calls.at(-1)?.session).toBe("s1");
    expect((await request("DELETE", "client-sid")).status).toBe(200);
    expect(bridge.sessions.has("s1")).toBe(false);
  });

  it("answers a DELETE of a session the bridge already ended as done", async () => {
    fakeBridge();
    expect((await request("DELETE", "gone")).status).toBe(200);
  });
});

describe("error bodies mangled by Upstash's public URL proxy", () => {
  it("still recognise a forgotten session, pooled or the client's own", async () => {
    const bridge = fakeBridge("stateful", true);
    await (await post(toolsList(1))).text();
    bridge.sessions.clear();
    const pooled = await post(toolsList(2));
    expect(pooled.status).toBe(200);
    expect(JSON.parse(await pooled.text()).id).toBe(2);

    const own = await post(toolsList(3), "client-sid");
    expect(own.status).toBe(200);
    expect(own.headers.get("mcp-session-id")).toBe("client-sid");
    expect((await request("DELETE", "gone")).status).toBe(200);
  });

  it("does not take a 400 with a readable, unrelated body for a session refusal", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response('{"error":"Parse error"}', { status: 400 }))
    );
    const res = await post(toolsList(), "client-sid");
    expect(res.status).toBe(400);
    expect(await res.text()).toContain("Parse error");
  });
});

describe("a bridge still on the old stateless launcher", () => {
  it("keeps working, and stops opening sessions it does not need", async () => {
    const bridge = fakeBridge("stateless");
    for (let i = 0; i < 3; i++) {
      const res = await post(toolsList(i));
      expect(JSON.parse(await res.text()).id).toBe(i);
    }
    // One initialize to learn the bridge has no sessions, then none.
    expect(bridge.inits()).toBe(1);
    expect(bridge.calls.filter((c) => c.session).length).toBe(0);
  });
});

describe("a session that cannot be opened", () => {
  it("is reported as such: the request itself was never sent", async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_u: unknown, init?: RequestInit) => {
        calls.push(String(init?.body ?? ""));
        throw Object.assign(new Error("timeout"), { name: "TimeoutError" });
      })
    );
    await expect(post(toolsList())).rejects.toBeInstanceOf(SessionOpenError);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toContain('"initialize"');
  });

  it("makes forwardOnce flag a timed-out session open as not sent", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw Object.assign(new Error("aborted"), { name: "AbortError" });
      })
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    const attempt = await forwardOnce("https://box-1.example", "tok", {
      method: "POST",
      bodyText: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "x" },
      }),
      headers: { accept: "application/json, text/event-stream" },
    });
    expect(attempt.response).toBeNull();
    expect(attempt.outcome.kind).toBe("timeout");
    expect(attempt.notSent).toBe(true);
  });

  it("keeps a timeout of the request itself uncertain (it may have run)", async () => {
    let n = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_u: unknown, init?: RequestInit) => {
        n++;
        const body = String(init?.body ?? "");
        if (body.includes('"initialize"')) {
          return new Response("{}", { status: 200, headers: { "mcp-session-id": "s1" } });
        }
        if (body.includes("notifications/initialized")) return new Response(null, { status: 202 });
        throw Object.assign(new Error("aborted"), { name: "AbortError" });
      })
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    const attempt = await forwardOnce("https://box-1.example", "tok", {
      method: "POST",
      bodyText: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call" }),
      headers: {},
    });
    expect(n).toBeGreaterThanOrEqual(3);
    expect(attempt.outcome.kind).toBe("timeout");
    expect(attempt.notSent).toBeUndefined();
  });
});
