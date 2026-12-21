import type { NextRequest } from "next/server";
import {
  serverEndpointDelete,
  serverEndpointGet,
  serverEndpointPost,
} from "@/lib/mcp/server-endpoint";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// One MCP endpoint for a whole server (contract D3): /api/mcp/<serverSlug>.
// The handler is shared with the universal URL /api/mcp
// (lib/mcp/server-endpoint.ts); here the server is the one the path names.

type RouteCtx = { params: Promise<{ serverSlug: string }> };

export async function GET(req: NextRequest) {
  return serverEndpointGet(req);
}

export async function DELETE(req: NextRequest) {
  return serverEndpointDelete(req);
}

export async function POST(req: NextRequest, { params }: RouteCtx) {
  const { serverSlug } = await params;
  return serverEndpointPost(req, { kind: "slug", serverSlug });
}
