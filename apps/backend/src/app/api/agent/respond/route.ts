import { type NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/auth";
import { resolveAgentResponse } from "@/lib/agent/registry";
import { MAX_BUFFERED_RESULT_BYTES } from "@/lib/mcp/relay";
import { readRequestTextCapped } from "@/lib/net/request-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The local agent posts the result of a relayed JSON-RPC request here, correlated
 * by the `id` the proxy pushed over the link stream. The id is an unguessable
 * random UUID; on top of it, only the user (and API key) the request was relayed
 * to may resolve it (lib/agent/registry.ts).
 */
export async function POST(req: NextRequest) {
  const auth = await authenticateRequest(req);
  if (!auth) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  // A tool result is relayed whole (the aggregate endpoint caps results at
  // 10 MB): allow that plus the JSON envelope, never an unbounded body.
  const raw = await readRequestTextCapped(req, MAX_BUFFERED_RESULT_BYTES + 1024 * 1024);
  if (raw.kind === "too_large") {
    return NextResponse.json({ message: "Response body too large" }, { status: 413 });
  }
  let payload: { id?: string; ok?: boolean; body?: string; contentType?: string };
  try {
    payload = JSON.parse(raw.text) as typeof payload;
  } catch {
    return NextResponse.json({ message: "Invalid JSON" }, { status: 400 });
  }
  if (!payload.id || typeof payload.body !== "string") {
    return NextResponse.json({ message: "Missing id or body" }, { status: 400 });
  }

  const delivered = resolveAgentResponse(
    payload.id,
    { userId: auth.userId, apiKeyId: auth.apiKey?.id },
    {
      ok: payload.ok !== false,
      body: payload.body,
      contentType: payload.contentType,
    }
  );
  // `delivered: false` just means the request already timed out / never existed.
  return NextResponse.json({ delivered });
}
