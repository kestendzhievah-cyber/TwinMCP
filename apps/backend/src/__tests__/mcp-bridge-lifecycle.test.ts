import { describe, expect, it } from "vitest";
import {
  buildInitScript,
  pidPath,
  startBridgeCommand,
  stopBridgeCommand,
} from "@/lib/upstash/mcp-bridge";

// Regression: stopping an MCP killed only the recorded launcher PID, so the
// supergateway it spawned kept the port with the old env. A reconfigured MCP
// (new API key) then never picked up its new config.
describe("MCP bridge start/stop commands", () => {
  it("launches each bridge in its own process group", () => {
    expect(startBridgeCommand("airtable")).toMatch(/^nohup \$\(command -v setsid\) sh /);
    for (const line of buildInitScript(["airtable", "notion"])
      .split("\n")
      .filter(Boolean)
      .slice(1)) {
      expect(line).toContain("$(command -v setsid)");
    }
  });

  it("kills the whole process group, then force-kills it", () => {
    const cmd = stopBridgeCommand("airtable");
    expect(cmd).toContain(`p="$(cat ${pidPath("airtable")} 2>/dev/null)"`);
    expect(cmd).toContain('kill -TERM -"$p"');
    expect(cmd).toContain('kill -KILL -"$p"');
    expect(cmd).toContain(`rm -f ${pidPath("airtable")}`);
    expect(cmd.endsWith("true")).toBe(true);
  });

  it("with a port, also stops a leftover supergateway on that port", () => {
    const cmd = stopBridgeCommand("airtable", 8081);
    expect(cmd).toContain('grep -E "[s]upergateway.* --port 8081( |$)"');
    expect(cmd).toContain('kill -TERM "$q"');
    expect(cmd).toContain('kill -KILL "$q"');
  });

  it("skips the port sweep without a valid port", () => {
    expect(stopBridgeCommand("airtable", null)).not.toContain("supergateway");
    expect(stopBridgeCommand("airtable", Number.NaN)).not.toContain("supergateway");
  });
});
