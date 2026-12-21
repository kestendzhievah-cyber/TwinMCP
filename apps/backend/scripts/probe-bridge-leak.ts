/**
 * Probe (2026-12-20): does the bridge still not leak processes on a real
 * Upstash Box? Uses the real launcher / start / stop / upgrade commands and the
 * relay's session layer (lib/mcp/bridge-session.ts) against the real
 * supergateway. Rerun it after bumping SUPERGATEWAY_VERSION. Every check
 * prints PASS or FAIL; the box is always deleted at the end.
 *
 *   UPSTASH_BOX_API_KEY=... node_modules/.bin/tsx scripts/probe-bridge-leak.ts
 */
import { getBoxClient } from "../src/lib/upstash/box-client";
import {
  BRIDGE_BASE_PORT,
  BRIDGE_SESSION_TIMEOUT_MS,
  INIT_SCRIPT_PATH,
  MCP_STREAM_PATH,
  buildInitScript,
  buildLauncherScript,
  healthcheckMcp,
  launcherPath,
  pidPath,
  startBridgeCommand,
  stopBridgeCommand,
  upgradeBridgesCommand,
} from "../src/lib/upstash/mcp-bridge";
import { idleCount, sendThroughSession } from "../src/lib/mcp/bridge-session";

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const SLUG = "web-scout";
const START = "npx -y @pinkpixel/web-scout-mcp@1.5.8";
const PORT = BRIDGE_BASE_PORT;

let rpcId = 0;
const body = (method: string, params: Record<string, unknown> = {}) =>
  JSON.stringify({ jsonrpc: "2.0", id: ++rpcId, method, params });

function parse(text: string): { result?: Record<string, unknown>; error?: unknown } | null {
  const line = text.split(/\r?\n/).find((l) => l.startsWith("data:"));
  try {
    return JSON.parse(line ? line.slice(5).trim() : text.trim());
  } catch {
    return null;
  }
}

async function relay(
  url: string,
  token: string,
  bodyText: string | undefined,
  clientSessionId: string | null,
  method: "POST" | "GET" | "DELETE" = "POST"
) {
  const base: Record<string, string> = {
    accept: "application/json, text/event-stream",
    authorization: `Bearer ${token}`,
  };
  if (method === "POST") base["content-type"] = "application/json";
  const res = await sendThroughSession({
    url,
    token,
    method,
    bodyText,
    clientSessionId,
    send: (sid) =>
      fetch(url, {
        method,
        headers: sid ? { ...base, "mcp-session-id": sid } : base,
        body: method === "POST" ? bodyText : undefined,
        signal: AbortSignal.timeout(60_000),
      }),
  });
  const session = res.headers.get("mcp-session-id");
  const text = await res.text().catch((e: Error) => `[unreadable body: ${e.message}]`);
  return { status: res.status, session, msg: parse(text), text };
}

async function main() {
  if (!process.env.UPSTASH_BOX_API_KEY) throw new Error("Set UPSTASH_BOX_API_KEY");
  const client = getBoxClient();
  let boxId: string | null = null;
  const sh = async (cmd: string) =>
    ((await client.exec(boxId!, cmd)).result ?? "").toString().trim();
  const procs = async () => Number(await sh("ps -e --no-headers | wc -l"));
  const top = async () =>
    (
      await sh("ps -eo comm --no-headers | sort | uniq -c | sort -rn | head -5 | tr '\\n' ' '")
    ).replace(/\s+/g, " ");
  const ok = (cond: boolean, label: string) => console.log(`  ${cond ? "PASS" : "FAIL"}  ${label}`);

  try {
    console.log("createBox (node, small)…");
    const box = await client.createBox({
      runtime: "node",
      size: "small",
      name: "twinmcp-probe-leak",
      keepAlive: false,
    });
    boxId = box.id;
    console.log(`  box ${box.id}`);
    console.log(
      `  ${await sh("node -v; command -v setsid || echo NO-SETSID; readlink -f /bin/sh")}`.replace(
        /\s+/g,
        " "
      )
    );

    // 1. New launcher, started like production, health-checked like production.
    const p0 = await procs();
    await client.writeFile(
      boxId,
      launcherPath(SLUG),
      buildLauncherScript({ slug: SLUG, startCmd: START, port: PORT, config: {} })
    );
    await client.writeFile(boxId, INIT_SCRIPT_PATH, buildInitScript([SLUG]));
    await sh(startBridgeCommand(SLUG));
    const ep = await client.exposePort(boxId, PORT);
    const url = ep.url.replace(/\/$/, "") + MCP_STREAM_PATH;
    const token = ep.token!;
    const t0 = Date.now();
    const healthy = await healthcheckMcp(ep.url, token, { attempts: 40, delayMs: 3000 });
    console.log(
      `\n1. launcher + healthcheck: healthy=${healthy} in ${Math.round((Date.now() - t0) / 1000)}s`
    );
    console.log(
      `  ${await sh(`grep -c -- '--stateful --sessionTimeout ${BRIDGE_SESSION_TIMEOUT_MS}' ${launcherPath(SLUG)}`)} launcher line(s) with the stateful flags`
    );
    const pid = await sh(`cat ${pidPath(SLUG)}`);
    const pgid = await sh(`ps -o pgid= -p ${pid}`);
    ok(
      pid.trim() === pgid.trim(),
      `bridge is its own process group (pid ${pid}, pgid ${pgid.trim()})`
    );
    await sleep(3000);
    const p1 = await procs();
    console.log(
      `  processes: before bridge ${p0}, bridge up + healthcheck session ended ${p1} · ${await top()}`
    );

    // 2. Aggregator style: requests without a session → pooled session.
    const t1 = Date.now();
    let good = 0;
    for (let i = 0; i < 30; i++) {
      const r = await relay(url, token, body("tools/list"), null);
      if (r.status === 200 && Array.isArray(r.msg?.result?.tools)) good++;
    }
    const p2 = await procs();
    console.log(
      `\n2. 30 tools/list without a session: ${good}/30 ok in ${Math.round((Date.now() - t1) / 1000)}s, idle pooled=${idleCount(url)}`
    );
    console.log(`  processes ${p1} → ${p2} · ${await top()}`);
    ok(good === 30, "every session-less request answered");
    ok(p2 - p1 <= 6, `processes did not grow per request (stateless measured +80 for 20 requests)`);

    const call = await relay(
      url,
      token,
      body("tools/call", {
        name: "UrlContentExtractor",
        arguments: { url: "https://example.com" },
      }),
      null
    );
    ok(
      call.status === 200 && !!call.msg?.result,
      `tools/call UrlContentExtractor via pooled session (HTTP ${call.status})`
    );

    // 3. Concurrency: 8 at once → up to 8 sessions, only MAX_IDLE kept.
    const burst = await Promise.all(
      Array.from({ length: 8 }, () => relay(url, token, body("tools/list"), null))
    );
    const p3 = await procs();
    await sleep(4000);
    const p3b = await procs();
    console.log(
      `\n3. 8 concurrent: ${burst.filter((b) => b.status === 200).length}/8 ok · processes right after ${p3}, 4 s later ${p3b}, idle pooled=${idleCount(url)}`
    );
    ok(p3b <= p2 + 6, "extra sessions closed after the burst");

    // 4. Client style: the client's own session (per-MCP route).
    const init = await relay(
      url,
      token,
      body("initialize", {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "probe-client", version: "1" },
      }),
      null
    );
    const clientSid = init.session;
    ok(!!clientSid, `client initialize got its own session (${clientSid?.slice(0, 8)}…)`);
    await relay(
      url,
      token,
      JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
      clientSid
    );
    let cgood = 0;
    for (let i = 0; i < 20; i++) {
      const r = await relay(url, token, body("tools/list"), clientSid);
      if (r.status === 200 && r.session === clientSid) cgood++;
    }
    const p4 = await procs();
    console.log(`\n4. 20 tools/list on the client's session: ${cgood}/20 ok · processes ${p4}`);
    ok(cgood === 20, "client session reused, client sees its own id");

    // 5. Expiry: same bridge with a 15 s timeout, then a restart (pause/resume).
    await sh(
      `sed -i 's|--sessionTimeout ${BRIDGE_SESSION_TIMEOUT_MS}|--sessionTimeout 15000|' ${launcherPath(SLUG)}`
    );
    const tStop = Date.now();
    await sh(stopBridgeCommand(SLUG));
    console.log(`\n5. stop took ${Math.round((Date.now() - tStop) / 100) / 10}s`);
    await sleep(1500);
    const pStop = await procs();
    console.log(`  processes after stop: ${pStop} (before bridge: ${p0}) · ${await top()}`);
    ok(pStop <= p0 + 1, "stop killed supergateway AND every MCP process it spawned");
    await sh(startBridgeCommand(SLUG));
    ok(
      await healthcheckMcp(ep.url, token, { attempts: 40, delayMs: 3000 }),
      "bridge restarted (15 s session timeout)"
    );
    // Old pooled sessions and the client session are unknown to the new bridge.
    const afterRestartPooled = await relay(url, token, body("tools/list"), null);
    ok(
      afterRestartPooled.status === 200 && Array.isArray(afterRestartPooled.msg?.result?.tools),
      `pooled request after restart (HTTP ${afterRestartPooled.status})`
    );
    const afterRestartClient = await relay(url, token, body("tools/list"), clientSid);
    ok(
      afterRestartClient.status === 200 &&
        afterRestartClient.session === clientSid &&
        Array.isArray(afterRestartClient.msg?.result?.tools),
      `client session after restart: replaced transparently (HTTP ${afterRestartClient.status}, id kept: ${afterRestartClient.session === clientSid})`
    );
    const pBefore = await procs();
    console.log(`  waiting 25 s for the sessions to expire… (processes now ${pBefore})`);
    await sleep(25_000);
    const pExpired = await procs();
    console.log(`  processes after expiry: ${pExpired} · ${await top()}`);
    ok(pExpired < pBefore, "expired sessions' MCP processes were reaped");
    const afterExpiryClient = await relay(
      url,
      token,
      body("tools/call", {
        name: "UrlContentExtractor",
        arguments: { url: "https://example.com" },
      }),
      clientSid
    );
    ok(
      afterExpiryClient.status === 200 && !!afterExpiryClient.msg?.result,
      `tools/call on the client's expired session: re-opened transparently (HTTP ${afterExpiryClient.status})`
    );
    const afterExpiryPooled = await relay(url, token, body("tools/list"), null);
    ok(
      afterExpiryPooled.status === 200,
      `pooled request after expiry (HTTP ${afterExpiryPooled.status})`
    );
    const del = await relay(url, token, undefined, clientSid, "DELETE");
    ok(del.status === 200, `client DELETE (HTTP ${del.status})`);

    // 6. An older box: stateless launcher + init script without setsid, upgraded on resume.
    await sh(stopBridgeCommand(SLUG));
    const old = buildLauncherScript({
      slug: SLUG,
      startCmd: START,
      port: PORT,
      config: {},
    }).replace(/ {2}--stateful --sessionTimeout \d+ \\\n/, "");
    await client.writeFile(boxId, launcherPath(SLUG), old);
    await client.writeFile(
      boxId,
      INIT_SCRIPT_PATH,
      `#!/bin/sh\nnohup sh ${launcherPath(SLUG)} < /dev/null > /tmp/mcp-${SLUG}.log 2>&1 &\n`
    );
    console.log(
      `\n6. old launcher has --stateful: ${await sh(`grep -c -- '--stateful' ${launcherPath(SLUG)} || true`)}`
    );
    await sh(
      `export npm_config_prefer_offline=true; ${upgradeBridgesCommand()}; sh ${INIT_SCRIPT_PATH}`
    );
    await sh(`export npm_config_prefer_offline=true; ${upgradeBridgesCommand()}`); // idempotent
    console.log(
      `  after upgrade (run twice): launcher stateful lines ${await sh(`grep -c -- '--stateful' ${launcherPath(SLUG)}`)}, init: ${await sh(`grep nohup ${INIT_SCRIPT_PATH}`)}`
    );
    ok(
      await healthcheckMcp(ep.url, token, { attempts: 40, delayMs: 3000 }),
      "upgraded bridge answers"
    );
    const pid2 = await sh(`cat ${pidPath(SLUG)}`);
    const pgid2 = (await sh(`ps -o pgid= -p ${pid2}`)).trim();
    ok(
      pid2.trim() === pgid2,
      `upgraded bridge in its own process group (pid ${pid2}, pgid ${pgid2})`
    );
    const pU = await procs();
    for (let i = 0; i < 20; i++) await relay(url, token, body("tools/list"), null);
    const pU2 = await procs();
    ok(pU2 - pU <= 6, `upgraded bridge: 20 requests, processes ${pU} → ${pU2}`);
    await sh(stopBridgeCommand(SLUG));
    await sleep(1500);
    const pEnd = await procs();
    ok(pEnd <= p0 + 1, `final stop: processes ${pEnd} (before bridge ${p0})`);
  } finally {
    if (boxId) {
      await client.deleteBox(boxId).then(
        () => console.log(`\nbox ${boxId} deleted`),
        (e) => console.log(`\n!! box ${boxId} NOT deleted: ${e}`)
      );
    }
  }
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
