// Guards for the multi-tenant MCP hosting path (2026-12 security review).
//
// Every tenant's MCP traffic and secrets go through one control-plane
// container. These tests pin the protections that keep one tenant (or the
// internet) away from another tenant's tools and secrets, and the build/deploy
// settings that keep that container trustworthy.
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  connKey,
  registerAgent,
  relayToAgent,
  resolveAgentResponse,
  unregisterAgent,
  type AgentConn,
  type RelayEvent,
} from "@/lib/agent/registry";
import { readRequestTextCapped } from "@/lib/net/request-body";
import {
  BRIDGE_SESSION_TIMEOUT_MS,
  buildInitScript,
  buildLauncherScript,
  isReservedEnvName,
  startBridgeCommand,
  stopBridgeCommand,
  upgradeBridgesCommand,
} from "@/lib/upstash/mcp-bridge";
import {
  MAX_CONFIG_KEYS,
  MAX_CONFIG_VALUE_LENGTH,
  installMcpSchema,
  updateUserServerSchema,
} from "@/lib/validation/platform";
import { OFFICIAL_MCPS, RETIRED_SLUGS } from "@/lib/servers/seed-catalog";

const APP = resolve(__dirname, "../..");
const ROOT = resolve(APP, "../..");
const read = (p: string) => readFileSync(p, "utf8");

// ---------------------------------------------------------------------------
// Request bodies are bounded (one client cannot exhaust the shared container)
// ---------------------------------------------------------------------------

describe("readRequestTextCapped", () => {
  const post = (body: BodyInit, headers?: HeadersInit) =>
    new Request("https://twinmcp.test/api/mcp/s", { method: "POST", body, headers });

  it("returns a body under the cap", async () => {
    const r = await readRequestTextCapped(post('{"jsonrpc":"2.0"}'), 1024);
    expect(r).toEqual({ kind: "ok", text: '{"jsonrpc":"2.0"}' });
  });

  it("refuses a declared Content-Length over the cap without reading", async () => {
    const r = await readRequestTextCapped(post("x", { "content-length": "999999" }), 1024);
    expect(r.kind).toBe("too_large");
  });

  it("stops reading an undeclared body as soon as it crosses the cap", async () => {
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled++;
        controller.enqueue(new Uint8Array(512));
        if (pulled > 100) controller.close();
      },
    });
    const req = new Request("https://twinmcp.test/x", {
      method: "POST",
      body: stream,
      // @ts-expect-error -- Node needs duplex for a streamed request body
      duplex: "half",
    });
    const r = await readRequestTextCapped(req, 2048);
    expect(r.kind).toBe("too_large");
    expect(pulled).toBeLessThan(10);
  });

  it("decodes multi-byte UTF-8 split across chunks", async () => {
    const bytes = new TextEncoder().encode("héllo wörld");
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(bytes.slice(0, 2));
        c.enqueue(bytes.slice(2));
        c.close();
      },
    });
    const req = new Request("https://twinmcp.test/x", {
      method: "POST",
      body: stream,
      // @ts-expect-error -- Node needs duplex for a streamed request body
      duplex: "half",
    });
    expect(await readRequestTextCapped(req, 1024)).toEqual({ kind: "ok", text: "héllo wörld" });
  });
});

// ---------------------------------------------------------------------------
// A local-agent answer can only be delivered by the agent it was sent to
// ---------------------------------------------------------------------------

describe("resolveAgentResponse — bound to the user and key of the link", () => {
  function linkFor(userId: string, apiKeyId: string) {
    const key = connKey(userId, "srv");
    const sent: RelayEvent[] = [];
    const conn: AgentConn = { send: (e) => sent.push(e), connectedAt: Date.now(), apiKeyId };
    registerAgent(key, conn);
    return { key, conn, sent };
  }

  it("another user cannot resolve (or consume) a pending request", async () => {
    const { key, conn, sent } = linkFor("user-a", "key-a");
    const pending = relayToAgent(key, "blender", "{}");
    const id = (sent[0] as { id: string }).id;

    expect(
      resolveAgentResponse(id, { userId: "user-b", apiKeyId: "key-b" }, { ok: true, body: "evil" })
    ).toBe(false);
    // Still pending: the right agent answers afterwards.
    expect(
      resolveAgentResponse(id, { userId: "user-a", apiKeyId: "key-a" }, { ok: true, body: "real" })
    ).toBe(true);
    await expect(pending).resolves.toEqual({ ok: true, body: "real" });
    unregisterAgent(key, conn);
  });

  it("the same user with a different key cannot answer for the link's key", async () => {
    const { key, conn, sent } = linkFor("user-c", "key-c");
    const pending = relayToAgent(key, "blender", "{}");
    const id = (sent[0] as { id: string }).id;
    expect(
      resolveAgentResponse(id, { userId: "user-c", apiKeyId: "other" }, { ok: true, body: "x" })
    ).toBe(false);
    expect(
      resolveAgentResponse(id, { userId: "user-c", apiKeyId: "key-c" }, { ok: true, body: "y" })
    ).toBe(true);
    await expect(pending).resolves.toMatchObject({ body: "y" });
    unregisterAgent(key, conn);
  });
});

// ---------------------------------------------------------------------------
// MCP config: bounded, and cannot hijack the in-box launcher
// ---------------------------------------------------------------------------

describe("MCP config validation", () => {
  const install = (config: Record<string, unknown>) =>
    installMcpSchema.safeParse({ mcpServerId: "m1", config });

  it("accepts an ordinary config", () => {
    expect(install({ GITHUB_TOKEN: "{{secret:GH}}", PORT: 3000, READ_ONLY: true }).success).toBe(
      true
    );
  });

  it.each([
    "PATH",
    "LD_PRELOAD",
    "NODE_OPTIONS",
    "npm_config_registry",
    "UV_INDEX_URL",
    "PYTHONPATH",
  ])("refuses the reserved runtime name %s", (k) => {
    expect(install({ [k]: "x" }).success).toBe(false);
    expect(updateUserServerSchema.safeParse({ config: { [k]: "x" } }).success).toBe(false);
  });

  it("bounds the number of keys and the size of a value", () => {
    const many = Object.fromEntries(
      Array.from({ length: MAX_CONFIG_KEYS + 1 }, (_, i) => [`K${i}`, "v"])
    );
    expect(install(many).success).toBe(false);
    expect(install({ BIG: "x".repeat(MAX_CONFIG_VALUE_LENGTH + 1) }).success).toBe(false);
    expect(install({ OK: "x".repeat(MAX_CONFIG_VALUE_LENGTH) }).success).toBe(true);
  });

  it("the launcher never exports a reserved name, even from an old saved config", () => {
    const script = buildLauncherScript({
      slug: "fs",
      startCmd: "npx -y some-mcp",
      port: 8080,
      config: { PATH: "/evil", LD_PRELOAD: "/evil.so", API_KEY: "it's ok" },
    });
    // The launcher sets its own PATH; the user's value must not appear.
    expect(script).not.toContain("/evil");
    expect(script).not.toMatch(/LD_PRELOAD/);
    expect(script).toContain(`export API_KEY='it'\\''s ok'`);
    expect(isReservedEnvName("node_options")).toBe(true);
    expect(isReservedEnvName("GITHUB_TOKEN")).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Bridge processes: one per session, reaped (the stateless leak, 2026-12-20)
// ---------------------------------------------------------------------------

describe("the bridge does not leak a process per request", () => {
  const launcher = () =>
    buildLauncherScript({ slug: "fs", startCmd: "npx -y some-mcp", port: 8080, config: {} });

  it("runs supergateway stateful, with sessions that expire", () => {
    // Stateless mode spawned a stdio process for every request and never
    // killed it: a box hit its 512-process cap after ~120 requests.
    expect(launcher()).toContain(`--stateful --sessionTimeout ${BRIDGE_SESSION_TIMEOUT_MS}`);
    expect(BRIDGE_SESSION_TIMEOUT_MS).toBeGreaterThan(60_000);
  });

  it("starts each bridge in its own process group and stops the whole group", () => {
    expect(startBridgeCommand("fs")).toContain("$(command -v setsid) sh ");
    expect(buildInitScript(["fs"])).toContain("$(command -v setsid) sh ");
    const stop = stopBridgeCommand("fs");
    expect(stop).toContain('kill -TERM -"$p"');
    expect(stop).toContain('kill -KILL -"$p"');
    // A bridge started before setsid: its PID alone.
    expect(stop).toContain('|| kill "$p"');
  });

  // The box shell is dash: every generated command must at least parse
  // (a missing `;` once made stop a silent no-op). Skipped without a sh.
  const hasSh = spawnSync("sh", ["-c", "true"]).status === 0;
  it.skipIf(!hasSh)("every generated shell command parses", () => {
    const launcher = buildLauncherScript({
      slug: "fs",
      startCmd: 'npx -y "some-mcp" --flag',
      port: 8080,
      config: { API_KEY: "it's ok" },
    });
    for (const cmd of [
      stopBridgeCommand("fs"),
      startBridgeCommand("fs"),
      upgradeBridgesCommand(),
      buildInitScript(["fs", "other"]),
      launcher,
    ]) {
      const r = spawnSync("sh", ["-n", "-c", cmd], { encoding: "utf8" });
      expect(r.stderr, cmd).toBe("");
      expect(r.status, cmd).toBe(0);
    }
  });

  it("upgrades the launchers of an older box to the same flags", () => {
    const cmd = upgradeBridgesCommand();
    expect(cmd).toContain(`--stateful --sessionTimeout ${BRIDGE_SESSION_TIMEOUT_MS}`);
    expect(cmd).toContain("grep -q -- '--stateful'");
    expect(cmd).toContain("nohup $(command -v setsid) sh ");
  });
});

// ---------------------------------------------------------------------------
// Catalogue: only what a box can actually run is published
// ---------------------------------------------------------------------------

describe("catalogue entries are runnable in a box", () => {
  it("every published entry has a start command", () => {
    const broken = OFFICIAL_MCPS.filter(
      (m) => !RETIRED_SLUGS.includes(m.slug) && !m.startCmd.trim()
    );
    expect(broken.map((m) => m.slug)).toEqual([]);
  });

  it("GitHub (Go/Docker-only upstream) stays retired until a runtime exists", () => {
    expect(RETIRED_SLUGS).toContain("github");
    expect(OFFICIAL_MCPS.some((m) => m.slug === "github")).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Migrations: a file the journal does not list is never applied
// ---------------------------------------------------------------------------

describe("drizzle migrations", () => {
  it("every migration file is in the journal (the migrator ignores the rest)", () => {
    const dir = resolve(APP, "src/db/migrations");
    const files = readdirSync(dir)
      .filter((f) => f.endsWith(".sql") && f !== "0000_init_extensions.sql")
      .map((f) => f.replace(/\.sql$/, ""))
      .sort();
    const journal = JSON.parse(read(resolve(dir, "meta/_journal.json"))) as {
      entries: { tag: string; when: number }[];
    };
    expect(journal.entries.map((e) => e.tag).sort()).toEqual(files);
    const whens = journal.entries.map((e) => e.when);
    expect([...whens].sort((a, b) => a - b)).toEqual(whens);
  });
});

// ---------------------------------------------------------------------------
// Deployment: nothing tenant-reachable published, supply chain pinned
// ---------------------------------------------------------------------------

describe("deployment configuration", () => {
  const compose = read(resolve(ROOT, "docker-compose.yml"));

  it("publishes no database port and the app on loopback only", () => {
    expect(compose).not.toMatch(/["']?5432:5432/);
    expect(compose).not.toMatch(/-\s*["']3000:3000["']/);
    expect(compose).toMatch(/127\.0\.0\.1:3000:3000/);
  });

  it("runs no shared, unauthenticated MCP gateway and never mounts the Docker socket", () => {
    expect(compose).not.toMatch(/mcp-gateway/);
    expect(compose).not.toMatch(/docker\.sock/);
    expect(read(resolve(ROOT, "Caddyfile"))).not.toMatch(/mcp-gateway|8811/);
  });

  it("verifies TLS to the npm registry", () => {
    expect(read(resolve(ROOT, ".npmrc"))).not.toMatch(/^\s*strict-ssl\s*=\s*false/m);
  });

  it("builds from the committed lockfile, frozen", () => {
    for (const f of ["Dockerfile", "Dockerfile.build"]) {
      const df = read(resolve(ROOT, f));
      expect(df, f).toMatch(/COPY[^\n]*pnpm-lock\.yaml/);
      const installs = df.match(/pnpm install[^\n]*/g) ?? [];
      expect(installs.length, f).toBeGreaterThan(0);
      for (const line of installs) expect(line, f).toContain("--frozen-lockfile");
    }
    expect(read(resolve(ROOT, ".dockerignore"))).not.toMatch(/^pnpm-lock\.yaml$/m);
  });

  it("sends HSTS", () => {
    expect(read(resolve(APP, "next.config.mjs"))).toMatch(/^\s*key: "Strict-Transport-Security"/m);
  });
});

describe("proxy routes read bodies through the cap", () => {
  it.each([
    // The server endpoint's handler, shared by /api/mcp/<server> and /api/mcp.
    "src/lib/mcp/server-endpoint.ts",
    "src/app/api/mcp/[serverSlug]/[mcpSlug]/route.ts",
    "src/app/api/agent/respond/route.ts",
  ])("%s", (file) => {
    const src = read(resolve(APP, file));
    expect(src).toContain("readRequestTextCapped");
    expect(src).not.toMatch(/await req\.(text|json)\(\)/);
  });

  it.each(["src/app/api/mcp/[serverSlug]/route.ts", "src/app/api/mcp/route.ts"])(
    "%s only delegates to the shared handler",
    (file) => {
      const src = read(resolve(APP, file));
      expect(src).toContain("serverEndpointPost(req, {");
      expect(src).not.toMatch(/req\.(text|json|body|arrayBuffer|formData)\b/);
    }
  );
});
