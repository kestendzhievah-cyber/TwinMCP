import type { NextRequest } from "next/server";
import {
  serverEndpointDelete,
  serverEndpointGet,
  serverEndpointPost,
} from "@/lib/mcp/server-endpoint";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The universal MCP URL, the same for every account: /api/mcp. Directory
// listings (Claude connectors, awesome-remote-mcp-servers…) need one URL for
// everyone, so the server is not in the path: it comes from the credential
// (lib/mcp/universal.ts): the server an API key or an OAuth grant is bound
// to, else the user's only server. Then the very handler of /api/mcp/<server>
// (lib/mcp/server-endpoint.ts): same relay, aggregation, billing, rate limits,
// tool policy and activity log.
//
// No token: 401 with WWW-Authenticate pointing at
// /.well-known/oauth-protected-resource/api/mcp, which describes this URL.

export async function GET(req: NextRequest) {
  return serverEndpointGet(req, { requireAuth: true });
}

export async function DELETE(req: NextRequest) {
  return serverEndpointDelete(req);
}

export async function POST(req: NextRequest) {
  return serverEndpointPost(req, { kind: "universal" });
}
