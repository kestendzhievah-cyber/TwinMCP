// Sessions on the in-box supergateway bridge.
//
// The bridge runs in stateful Streamable-HTTP mode (lib/upstash/mcp-bridge.ts):
// ONE stdio process per MCP session, killed when the session is closed or
// idles out. The old stateless mode spawned a process for every request and
// never killed it, so a box hit its 512-process cap after ~120 requests.
//
// Stateful mode refuses a non-initialize request that carries no valid
// session (HTTP 400 "No valid session ID provided"), so the relay owns the
// sessions:
//   - a request that arrives without one (the aggregated endpoint, tools/list
//     probes, a client that skips initialize) borrows a pooled session the
//     relay opened, one request at a time, and gives it back once the
//     response body has been read;
//   - a client's own session (per-MCP route) is passed through. When the
//     bridge has forgotten it (idle timeout, box paused, bridge restarted) the
//     relay opens a replacement, maps the client's id onto it and resends: the
//     request never reached the MCP, and the client keeps its own id;
//   - a bridge still running the old stateless launcher answers initialize
//     without a session id: requests then go through without one, as before.
//
// Per-process state, like the other relay caches (single container).

import { BRIDGE_SESSION_TIMEOUT_MS } from "@/lib/upstash/mcp-bridge";

/** An idle pooled session is reused only well inside the bridge's timeout. */
export const IDLE_REUSE_MS = BRIDGE_SESSION_TIMEOUT_MS - 60_000;
/** Idle sessions kept per bridge; each one is a live MCP process in the box. */
export const MAX_IDLE_PER_BRIDGE = 2;
/** How long a bridge seen answering without sessions is treated as stateless. */
const STATELESS_TTL_MS = 10 * 60_000;
/** Client-session aliases kept (oldest evicted first). */
const MAX_ALIASES = 2_000;

const SESSION_HEADER = "mcp-session-id";

/** Sends the request on the given bridge session (none when null). */
export type SendOnSession = (sessionId: string | null) => Promise<Response>;

/**
 * Opening a session failed before the request itself was sent: it never
 * reached the MCP, whatever `cause` says (a timeout included).
 */
export class SessionOpenError extends Error {
  readonly cause: unknown;
  constructor(cause: unknown) {
    super("could not open an MCP session on the bridge");
    this.name = "SessionOpenError";
    this.cause = cause;
  }
}

interface IdleSession {
  id: string;
  at: number;
}

const idle = new Map<string, IdleSession[]>();
const statelessUntil = new Map<string, number>();
const aliases = new Map<string, string>();
const reopening = new Map<string, Promise<OpenedSession>>();

/** Test hook: forget every pooled session, alias and stateless mark. */
export function resetBridgeSessions(): void {
  idle.clear();
  statelessUntil.clear();
  aliases.clear();
  reopening.clear();
}

/** Number of idle pooled sessions for a bridge (tests, diagnostics). */
export function idleCount(url: string): number {
  return idle.get(url)?.length ?? 0;
}

/** True when the JSON body is a single `initialize` request. */
export function isInitializeBody(bodyText: string | undefined): boolean {
  if (!bodyText) return false;
  try {
    const msg = JSON.parse(bodyText) as { method?: unknown } | null;
    return !!msg && !Array.isArray(msg) && msg.method === "initialize";
  } catch {
    return false;
  }
}

/**
 * True when the bridge refused the request because it does not know the
 * session. supergateway answers 400 ("No valid session ID provided" on POST,
 * "Invalid or missing session ID" on GET/DELETE); the MCP spec says 404. The
 * request never reached the MCP, so it is safe to send again.
 *
 * The body often cannot be read: Upstash's public URL proxy re-frames the
 * bridge's error responses as `transfer-encoding: chunked` without chunking
 * them (verified on a box, 2026-12-20: clean `Content-Length: 105` inside,
 * "Invalid character in chunk size" outside). A 400 with an unreadable body
 * is then taken as the session refusal: supergateway's other 400s are for
 * malformed bodies, and resending one of those only fails the same way.
 */
export async function isUnknownSession(res: Response): Promise<boolean> {
  if (res.status !== 400 && res.status !== 404) return false;
  let text: string;
  try {
    text = await res.clone().text();
  } catch {
    return res.status === 400;
  }
  return /session/i.test(text);
}

function discard(res: Response): void {
  void res.body?.cancel().catch(() => undefined);
}

function isStateless(url: string, now = Date.now()): boolean {
  const until = statelessUntil.get(url);
  if (until === undefined) return false;
  if (until > now) return true;
  statelessUntil.delete(url);
  return false;
}

/** Take the freshest reusable idle session, dropping the ones too old to trust. */
export function takeIdleSession(url: string, now = Date.now()): string | null {
  const list = idle.get(url);
  if (!list) return null;
  let found: string | null = null;
  while (list.length > 0 && found === null) {
    const s = list.pop()!;
    if (now - s.at < IDLE_REUSE_MS) found = s.id;
  }
  if (list.length === 0) idle.delete(url);
  return found;
}

/** Give a session back to the pool, or close it when the pool is full. */
export function returnIdleSession(
  url: string,
  token: string | null,
  id: string,
  now = Date.now()
): void {
  const list = idle.get(url) ?? [];
  if (list.length >= MAX_IDLE_PER_BRIDGE) {
    closeBridgeSession(url, token, id);
    return;
  }
  list.push({ id, at: now });
  idle.set(url, list);
}

/** Fire-and-forget DELETE: the bridge kills the session's MCP process. */
export function closeBridgeSession(url: string, token: string | null, id: string): void {
  const headers: Record<string, string> = { [SESSION_HEADER]: id };
  if (token) headers.authorization = `Bearer ${token}`;
  void fetch(url, { method: "DELETE", headers, signal: AbortSignal.timeout(5_000) })
    .then((r) => r.body?.cancel())
    .catch(() => undefined);
}

export type OpenedSession =
  | { kind: "session"; id: string }
  /** The bridge answered initialize without a session id (old launcher). */
  | { kind: "stateless" }
  /** initialize was refused (asleep box, warming bridge…): answer with this. */
  | { kind: "response"; response: Response };

/**
 * Open a session on the bridge for the relay's own use: initialize, then
 * notifications/initialized. A transport failure is thrown as a
 * SessionOpenError: the caller's own request was never sent.
 */
export async function openBridgeSession(
  url: string,
  token: string | null,
  signal?: AbortSignal
): Promise<OpenedSession> {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  };
  if (token) headers.authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers,
      signal,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "twinmcp-relay-init",
        method: "initialize",
        params: {
          protocolVersion: "2025-06-18",
          capabilities: {},
          clientInfo: { name: "twinmcp-relay", version: "1.0.0" },
        },
      }),
    });
  } catch (err) {
    throw new SessionOpenError(err);
  }
  if (!res.ok) return { kind: "response", response: res };
  const id = res.headers.get(SESSION_HEADER);
  await res.text().catch(() => "");
  if (!id) {
    statelessUntil.set(url, Date.now() + STATELESS_TTL_MS);
    return { kind: "stateless" };
  }
  statelessUntil.delete(url);
  try {
    const done = await fetch(url, {
      method: "POST",
      headers: { ...headers, [SESSION_HEADER]: id },
      signal,
      body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
    });
    await done.text().catch(() => "");
  } catch (err) {
    closeBridgeSession(url, token, id);
    throw new SessionOpenError(err);
  }
  return { kind: "session", id };
}

const NULL_BODY_STATUS = new Set([101, 204, 205, 304]);

/** A copy of `res` whose session header is `id` (or removed when null). */
export function withSessionHeader(res: Response, id: string | null): Response {
  const headers = new Headers(res.headers);
  if (id) headers.set(SESSION_HEADER, id);
  else headers.delete(SESSION_HEADER);
  return new Response(NULL_BODY_STATUS.has(res.status) ? null : res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

/**
 * A copy of `res` that calls `done` once, when its body has been read to the
 * end, failed or been cancelled (a response without a body: right away).
 */
export function onBodyDone(res: Response, done: () => void): Response {
  let called = false;
  const finish = () => {
    if (called) return;
    called = true;
    done();
  };
  if (!res.body) {
    finish();
    return res;
  }
  const reader = res.body.getReader();
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done: end, value } = await reader.read();
        if (end) {
          controller.close();
          finish();
        } else {
          controller.enqueue(value);
        }
      } catch (err) {
        finish();
        controller.error(err);
      }
    },
    cancel(reason) {
      finish();
      return reader.cancel(reason);
    },
  });
  return new Response(body, {
    status: res.status,
    statusText: res.statusText,
    headers: res.headers,
  });
}

/**
 * A POST that came without a session: send it on a pooled session (opening
 * one when none is idle), then return the session to the pool once the answer
 * has been read. The caller never sees the pooled session id.
 */
export async function postOnPooledSession(
  url: string,
  token: string | null,
  send: SendOnSession,
  signal?: AbortSignal
): Promise<Response> {
  if (isStateless(url)) {
    const res = await send(null);
    // The bridge has been relaunched with the stateful launcher since.
    if (!(await isUnknownSession(res))) return res;
    discard(res);
    statelessUntil.delete(url);
  }

  const pooled = takeIdleSession(url);
  if (pooled) {
    const res = await sendPooled(url, token, pooled, send);
    if (!(await isUnknownSession(res))) return settle(url, token, pooled, res);
    // A pooled session the bridge has since forgotten: open a new one.
    discard(res);
  }

  const opened = await openBridgeSession(url, token, signal);
  if (opened.kind === "response") return opened.response;
  if (opened.kind === "stateless") return send(null);
  const res = await sendPooled(url, token, opened.id, send);
  return settle(url, token, opened.id, res);
}

/** Send on a pooled session; on a transport failure, end the session. */
async function sendPooled(
  url: string,
  token: string | null,
  id: string,
  send: SendOnSession
): Promise<Response> {
  try {
    return await send(id);
  } catch (err) {
    closeBridgeSession(url, token, id);
    throw err;
  }
}

/** Hide the pooled session from the caller, and recycle it after the body. */
function settle(url: string, token: string | null, id: string, res: Response): Response {
  if (res.status >= 500) {
    closeBridgeSession(url, token, id);
    return withSessionHeader(res, null);
  }
  return onBodyDone(withSessionHeader(res, null), () => returnIdleSession(url, token, id));
}

function aliasKey(url: string, clientSessionId: string): string {
  return `${url} ${clientSessionId}`;
}

/**
 * A request (POST, GET stream, DELETE) on the client's own session. When the
 * bridge no longer knows it, a POST or GET is sent again on a replacement
 * session mapped onto the client's id; a DELETE of a forgotten session is
 * simply answered as done. The client keeps seeing its own session id.
 */
export async function sendOnClientSession(
  url: string,
  token: string | null,
  clientSessionId: string,
  method: string,
  send: SendOnSession,
  signal?: AbortSignal
): Promise<Response> {
  const key = aliasKey(url, clientSessionId);
  const mapped = aliases.get(key) ?? clientSessionId;
  const res = await send(mapped);

  if (method === "DELETE") {
    aliases.delete(key);
    if (!(await isUnknownSession(res))) return res;
    discard(res);
    return new Response(null, { status: 200 });
  }
  if (!(await isUnknownSession(res))) return keepClientId(res, mapped, clientSessionId);
  discard(res);

  // A concurrent request may have replaced the session already.
  const current = aliases.get(key);
  if (current && current !== mapped) {
    return keepClientId(await send(current), current, clientSessionId);
  }

  let pending = reopening.get(key);
  if (!pending) {
    pending = openBridgeSession(url, token, signal).finally(() => reopening.delete(key));
    reopening.set(key, pending);
  }
  const opened = await pending;
  if (opened.kind === "response") return opened.response.clone();
  if (opened.kind === "stateless") return send(null);
  remember(key, opened.id);
  return keepClientId(await send(opened.id), opened.id, clientSessionId);
}

function remember(key: string, bridgeId: string): void {
  aliases.delete(key);
  aliases.set(key, bridgeId);
  while (aliases.size > MAX_ALIASES) {
    const oldest = aliases.keys().next().value;
    if (oldest === undefined) break;
    aliases.delete(oldest);
  }
}

function keepClientId(res: Response, bridgeId: string, clientId: string): Response {
  if (bridgeId === clientId) return res;
  return withSessionHeader(res, res.headers.has(SESSION_HEADER) ? clientId : null);
}

/**
 * Send one request to a bridge, choosing its session: the client's own (mapped
 * when replaced), a pooled one for a POST that has none, or none at all for an
 * initialize (the bridge creates the client's session) and for a GET/DELETE
 * without a session (the bridge answers those itself).
 */
export function sendThroughSession(opts: {
  url: string;
  token: string | null;
  method: string;
  bodyText: string | undefined;
  clientSessionId: string | null;
  send: SendOnSession;
  signal?: AbortSignal;
}): Promise<Response> {
  const { url, token, method, clientSessionId, send, signal } = opts;
  if (clientSessionId) {
    return sendOnClientSession(url, token, clientSessionId, method, send, signal);
  }
  if (method !== "POST" || isInitializeBody(opts.bodyText)) return send(null);
  return postOnPooledSession(url, token, send, signal);
}
