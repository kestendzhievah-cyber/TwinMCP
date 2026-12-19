import { type NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gte } from "drizzle-orm";
import { getDb } from "@/db";
import { userServers, mcpServers } from "@/db/schema/platform";
import { toolCalls } from "@/db/schema/activity";
import { forbidden, notFound, serverError } from "@/lib/errors";
import { requireManagementUser } from "@/lib/session";
import { assertServerOwnership, ForbiddenError, NotFoundError } from "@/lib/auth/rbac";
import { getBoxClient } from "@/lib/upstash/box-client";
import { logFileForMcp, TWINMCP_DOCS_SLUG } from "@/lib/provisioning";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface LogLine {
  ts: string | null;
  source: string;
  message: string;
}

const ISO_RE = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?)/;

function parseLines(raw: string, source: string): LogLine[] {
  return raw
    .split(/\r?\n/)
    .filter((l) => l.length > 0)
    .map((line) => {
      const m = line.match(ISO_RE);
      if (m) {
        return { ts: m[1], source, message: line.slice(m[1].length).trimStart() };
      }
      return { ts: null, source, message: line };
    });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireManagementUser(req);
  if (session instanceof NextResponse) return session;
  const { id } = await params;

  const url = new URL(req.url);
  const slugFilter = url.searchParams.get("slug")?.trim() || "all";
  const lines = Math.max(1, Math.min(Number(url.searchParams.get("lines") ?? 200), 2000));

  try {
    const srv = await assertServerOwnership(session.userId, id);
    const db = getDb();

    // TwinMCP Docs is served by the control plane, so it has no box log:
    // show its recorded tool calls instead.
    if (slugFilter === TWINMCP_DOCS_SLUG) {
      const sinceWindow = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const rows = await db
        .select({
          ts: toolCalls.createdAt,
          tool: toolCalls.toolName,
          status: toolCalls.status,
          errorCode: toolCalls.errorCode,
          latency: toolCalls.latencyMs,
        })
        .from(toolCalls)
        .where(
          and(
            eq(toolCalls.serverId, srv.id),
            eq(toolCalls.mcpSlug, TWINMCP_DOCS_SLUG),
            gte(toolCalls.createdAt, sinceWindow)
          )
        )
        .orderBy(desc(toolCalls.createdAt))
        .limit(lines);

      return NextResponse.json({
        slug: TWINMCP_DOCS_SLUG,
        source: "control-plane",
        boxId: null,
        fetchedAt: new Date().toISOString(),
        lines: rows
          .map((r) => ({
            ts: r.ts.toISOString(),
            source: TWINMCP_DOCS_SLUG,
            message: `${r.tool ?? "(unknown tool)"} ${r.status}${r.errorCode ? ` ${r.errorCode}` : ""} (${r.latency ?? "?"}ms)`,
          }))
          .reverse(),
      });
    }

    // For real MCPs we need a running box.
    if (srv.status !== "running" || !srv.boxId) {
      return NextResponse.json({
        slug: slugFilter,
        source: "box",
        boxId: srv.boxId,
        fetchedAt: new Date().toISOString(),
        lines: [],
        notice: `Server is ${srv.status}; no logs available.`,
      });
    }

    const client = getBoxClient();

    if (slugFilter === "all") {
      const installed = await db
        .select({ slug: mcpServers.slug })
        .from(userServers)
        .innerJoin(mcpServers, eq(mcpServers.id, userServers.mcpServerId))
        .where(eq(userServers.serverId, srv.id));

      const allLines: LogLine[] = [];
      for (const m of installed) {
        if (m.slug === TWINMCP_DOCS_SLUG) continue;
        const raw = await client.tail(
          srv.boxId,
          logFileForMcp(m.slug),
          Math.ceil(lines / Math.max(installed.length, 1))
        );
        allLines.push(...parseLines(raw, m.slug));
      }
      // Sort by timestamp when present, keep insertion order otherwise
      allLines.sort((a, b) => {
        if (!a.ts && !b.ts) return 0;
        if (!a.ts) return -1;
        if (!b.ts) return 1;
        return a.ts.localeCompare(b.ts);
      });
      return NextResponse.json({
        slug: "all",
        source: "box",
        boxId: srv.boxId,
        fetchedAt: new Date().toISOString(),
        lines: allLines.slice(-lines),
      });
    }

    // Single MCP slug — verify it's installed on this server (else 404)
    const [match] = await db
      .select({ id: userServers.id })
      .from(userServers)
      .innerJoin(mcpServers, eq(mcpServers.id, userServers.mcpServerId))
      .where(and(eq(userServers.serverId, srv.id), eq(mcpServers.slug, slugFilter)))
      .limit(1);
    if (!match) return notFound(`MCP '${slugFilter}' not installed on this server`);

    const raw = await client.tail(srv.boxId, logFileForMcp(slugFilter), lines);
    return NextResponse.json({
      slug: slugFilter,
      source: "box",
      boxId: srv.boxId,
      fetchedAt: new Date().toISOString(),
      lines: parseLines(raw, slugFilter),
    });
  } catch (err) {
    if (err instanceof NotFoundError) return notFound(err.message);
    if (err instanceof ForbiddenError) return forbidden(err.message);
    console.error("[server logs]", err);
    return serverError();
  }
}
