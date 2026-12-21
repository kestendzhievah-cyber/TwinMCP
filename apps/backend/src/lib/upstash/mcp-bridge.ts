// In-box stdio→HTTP bridge for user MCP servers.
//
// Each installed MCP (a stdio process like `mcp-server-filesystem`) is wrapped by
// `supergateway`, which exposes it over Streamable HTTP on a deterministic port.
// That port is then published to a bearer-protected public URL via the Box SDK
// (`getPublicURL`). The control plane proxy forwards client traffic to that URL.
//
// The exact supergateway flags live HERE so they are trivial to adjust against a
// live Upstash Box at deploy time (see docs/adr/0001-mcp-runtime.md).

/** First port assigned to an MCP bridge inside a box. */
export const BRIDGE_BASE_PORT = 8080;

/** Path supergateway serves the Streamable HTTP MCP transport on. */
export const MCP_STREAM_PATH = "/mcp";

/**
 * Pinned supergateway version. Pinning (vs bare `supergateway`) means a resume
 * doesn't hit the registry to re-resolve "latest" — combined with
 * npm_config_prefer_offline it resolves straight from the box's persistent npm
 * cache, so waking a paused box is a ~2s process restart, not a 30–90s
 * re-download (measured: cold 7.8s → warm 2.2s on a free-tier box).
 */
export const SUPERGATEWAY_VERSION = "3.4.3";

/**
 * How long a bridge keeps an MCP session (and its stdio process) after the
 * session's last request ended. supergateway's default stateless mode spawned
 * a new stdio process for EVERY request and never killed it: ~4 processes per
 * request, so a box hit its 512-process cap after ~120 requests and refused to
 * start anything (`spawn /bin/sh EAGAIN`). In stateful mode each session owns
 * one process, killed on DELETE or after this idle time. An open GET stream
 * keeps its session alive. The relay (lib/mcp/bridge-session.ts) reopens a
 * session the bridge has forgotten, so a client never sees the expiry.
 */
export const BRIDGE_SESSION_TIMEOUT_MS = 10 * 60_000;

/** The supergateway flags that give each MCP session one process, reaped on expiry. */
const STATEFUL_FLAGS = `--stateful --sessionTimeout ${BRIDGE_SESSION_TIMEOUT_MS}`;

// The box runs as a non-root user whose home (and only writable persistent dir)
// is /workspace/home — the workspace root /workspace is NOT user-writable.
const BOX_WORKDIR = "/workspace/home";

/** Path of the per-MCP launcher script written into the box. */
export function launcherPath(slug: string): string {
  return `${BOX_WORKDIR}/mcp-${safeSlug(slug)}.sh`;
}

/** Path of the aggregate init script replayed when a keep-alive box resumes. */
export const INIT_SCRIPT_PATH = `${BOX_WORKDIR}/init-mcps.sh`;

/** Log file an MCP bridge writes to inside the box. */
export function logFileForMcp(slug: string): string {
  return `/tmp/mcp-${safeSlug(slug)}.log`;
}

/** PID file an MCP bridge writes so it can be stopped by PID. */
export function pidPath(slug: string): string {
  return `${BOX_WORKDIR}/mcp-${safeSlug(slug)}.pid`;
}

function safeSlug(slug: string): string {
  return slug.replace(/[^a-z0-9_-]/gi, "_");
}

// Env names the launcher itself relies on, or that change which code the
// shell / Node / Python / npm / uv load (PATH, LD_PRELOAD, NODE_OPTIONS, a
// package-index override…). A config key with one of these names would not
// configure the MCP, it would hijack or break the bridge: refused at the API
// (lib/validation/platform.ts) and never exported here (rows saved before).
const RESERVED_ENV_NAMES = new Set([
  "PATH",
  "HOME",
  "SHELL",
  "USER",
  "IFS",
  "ENV",
  "BASH_ENV",
  "PS4",
  "NODE_OPTIONS",
  "NODE_PATH",
  "NODE_TLS_REJECT_UNAUTHORIZED",
  "NODE_EXTRA_CA_CERTS",
  "PYTHONPATH",
  "PYTHONHOME",
  "PYTHONSTARTUP",
  "SSL_CERT_FILE",
  "SSL_CERT_DIR",
]);
const RESERVED_ENV_PREFIXES = ["LD_", "DYLD_", "NPM_CONFIG_", "UV_", "PIP_"];

/** True for an env name a user config may not set (case-insensitive). */
export function isReservedEnvName(name: string): boolean {
  const upper = name.toUpperCase();
  return RESERVED_ENV_NAMES.has(upper) || RESERVED_ENV_PREFIXES.some((p) => upper.startsWith(p));
}

/** Emit `export KEY='value'` lines for env-safe keys only (UPPER_SNAKE). */
function envExports(config: Record<string, unknown>): string {
  const lines: string[] = [];
  for (const [k, v] of Object.entries(config)) {
    if (!/^[A-Z_][A-Z0-9_]*$/.test(k)) continue;
    if (isReservedEnvName(k)) continue;
    const escaped = String(v).replace(/'/g, "'\\''");
    lines.push(`export ${k}='${escaped}'`);
  }
  return lines.join("\n");
}

/**
 * Build the per-MCP launcher script. It exports the MCP's config as env vars,
 * then runs supergateway in the foreground (the init script backgrounds it).
 */
export function buildLauncherScript(opts: {
  slug: string;
  startCmd: string;
  port: number;
  config: Record<string, unknown>;
}): string {
  const exports = envExports(opts.config);
  // The MCP stdio command. supergateway runs it and bridges stdio↔HTTP.
  const stdio = opts.startCmd.replace(/"/g, '\\"');
  return [
    "#!/bin/sh",
    "set -e",
    // Make uv-installed tools resolvable (Python MCP servers run via `uvx`).
    'export PATH="$HOME/.local/bin:$PATH"',
    // The box filesystem (incl. the npm cache) survives an idle pause, so prefer
    // the warm cache over the registry — this is what makes resume fast.
    "export npm_config_prefer_offline=true",
    exports,
    // Record the PID `exec` will inherit so the process can be stopped later.
    // Started through setsid (startBridgeCommand), it is also the id of the
    // process group that holds supergateway and every MCP process it spawns.
    `echo $$ > ${pidPath(opts.slug)}`,
    `exec npx -y supergateway@${SUPERGATEWAY_VERSION} \\`,
    `  --stdio "${stdio}" \\`,
    `  --outputTransport streamableHttp \\`,
    `  ${STATEFUL_FLAGS} \\`,
    `  --streamableHttpPath ${MCP_STREAM_PATH} \\`,
    `  --port ${opts.port} \\`,
    `  --healthEndpoint /healthz \\`,
    `  --cors`,
    "",
  ].join("\n");
}

/**
 * Command that stops a running MCP bridge: its whole process group (the
 * launcher was started by setsid, so the group holds supergateway and every
 * MCP process it spawned), then the PID alone for a bridge started before
 * setsid was used. SIGKILL after a second for anything that ignored SIGTERM,
 * so the port is free for the bridge that replaces it.
 */
export function stopBridgeCommand(slug: string): string {
  const pid = pidPath(slug);
  return [
    `p="$(cat ${pid} 2>/dev/null)"`,
    `if [ -n "$p" ]; then kill -TERM -"$p" 2>/dev/null || kill "$p" 2>/dev/null`,
    `sleep 1`,
    `kill -KILL -"$p" 2>/dev/null; fi`,
    `rm -f ${pid}`,
    `true`,
  ].join("; ");
}

/**
 * Command that backgrounds a single MCP launcher (used at install time and by
 * the resume init script). `< /dev/null` fully detaches stdin and `nohup`
 * detaches from SIGHUP, so the daemon survives after the `exec` session that
 * launched it returns — the common reason an exec-launched process gets reaped.
 * `setsid` (when the box has it) puts the bridge in its own process group, so
 * stopBridgeCommand can kill it with everything it spawned.
 */
export function startBridgeCommand(slug: string): string {
  return `nohup $(command -v setsid) sh ${launcherPath(slug)} < /dev/null > ${logFileForMcp(slug)} 2>&1 &`;
}

/**
 * Shell lines that bring the launchers and the init script of a box provisioned
 * before the stateful bridge up to date, in place and idempotently: the
 * stateful flags in each launcher, setsid in the init script. Run on resume,
 * just before the init script relaunches the bridges.
 */
export function upgradeBridgesCommand(): string {
  return [
    `for f in ${BOX_WORKDIR}/mcp-*.sh; do`,
    `[ -f "$f" ] || continue;`,
    `grep -q -- '--stateful' "$f" ||`,
    `sed -i 's|--outputTransport streamableHttp|--outputTransport streamableHttp ${STATEFUL_FLAGS}|' "$f";`,
    `done;`,
    `[ -f ${INIT_SCRIPT_PATH} ] && sed -i 's|^nohup sh |nohup $(command -v setsid) sh |' ${INIT_SCRIPT_PATH};`,
    `true`,
  ].join(" ");
}

/** Build the aggregate init script that (re)launches every MCP bridge in the background. */
export function buildInitScript(slugs: string[]): string {
  const lines = ["#!/bin/sh"];
  for (const slug of slugs) lines.push(startBridgeCommand(slug));
  lines.push("");
  return lines.join("\n");
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function parseJsonRpc(text: string): { result?: Record<string, unknown>; error?: unknown } | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  // Streamable HTTP may answer as SSE: `event: message\ndata: {...}`.
  const dataLine = trimmed.split(/\r?\n/).find((l) => l.startsWith("data:"));
  const payload = dataLine ? dataLine.slice("data:".length).trim() : trimmed;
  try {
    return JSON.parse(payload);
  } catch {
    return null;
  }
}

/**
 * Real MCP healthcheck: POST `initialize` to the public URL and require a valid
 * JSON-RPC result (serverInfo or capabilities). Retries while the bridge warms up.
 */
export async function healthcheckMcp(
  publicUrl: string,
  token: string | null,
  opts: { attempts?: number; delayMs?: number } = {}
): Promise<boolean> {
  // Generous by default: the first bridge start cold-downloads supergateway AND
  // the MCP package via npx (~30-60s) before it can answer.
  const attempts = opts.attempts ?? 30;
  const delayMs = opts.delayMs ?? 3_000;
  const target = publicUrl.replace(/\/$/, "") + MCP_STREAM_PATH;
  const body = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "twinmcp-healthcheck", version: "1.0.0" },
    },
  });

  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(target, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body,
      });
      if (res.ok) {
        const parsed = parseJsonRpc(await res.text());
        const result = parsed?.result;
        if (result && (result.serverInfo || result.capabilities)) {
          // A stateful bridge opened a session (and an MCP process) for this
          // check: end it now rather than after the idle timeout.
          const session = res.headers.get("mcp-session-id");
          if (session) await endSession(target, token, session);
          return true;
        }
      }
    } catch {
      // bridge not up yet — retry
    }
    if (i < attempts - 1) await sleep(delayMs);
  }
  return false;
}

/** DELETE a bridge session; the bridge kills its MCP process. Best effort. */
async function endSession(target: string, token: string | null, session: string): Promise<void> {
  try {
    const res = await fetch(target, {
      method: "DELETE",
      headers: {
        "mcp-session-id": session,
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      signal: AbortSignal.timeout(5_000),
    });
    await res.body?.cancel();
  } catch {
    // the bridge ends it after BRIDGE_SESSION_TIMEOUT_MS anyway
  }
}
