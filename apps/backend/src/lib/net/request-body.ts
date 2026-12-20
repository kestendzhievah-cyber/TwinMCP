// Bounded request-body reads.
//
// `await req.text()` buffers whatever the client sends. Every tenant's MCP
// traffic goes through one container, so a single oversized POST (a multi-GB
// body, or a slow drip that never ends) could exhaust its memory and take the
// proxy down for everyone. These helpers refuse a declared Content-Length over
// the cap up front, and stop reading (cancelling the stream) as soon as an
// undeclared or chunked body crosses it.

/** Largest JSON-RPC request the MCP proxy relays (tool arguments included). */
export const MAX_MCP_REQUEST_BYTES = Number(process.env.MCP_MAX_REQUEST_BYTES ?? 4 * 1024 * 1024);

export type CappedBody = { kind: "ok"; text: string } | { kind: "too_large"; limit: number };

/** Read a request body as UTF-8 text, at most `maxBytes`. */
export async function readRequestTextCapped(req: Request, maxBytes: number): Promise<CappedBody> {
  const declared = req.headers.get("content-length");
  if (declared !== null) {
    const n = Number(declared);
    if (Number.isFinite(n) && n > maxBytes) return { kind: "too_large", limit: maxBytes };
  }
  if (!req.body) return { kind: "ok", text: "" };

  const reader = req.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      void reader.cancel().catch(() => undefined);
      return { kind: "too_large", limit: maxBytes };
    }
    text += decoder.decode(value, { stream: true });
  }
  text += decoder.decode();
  return { kind: "ok", text };
}

/** "4 MB"-style label for an error message. */
export function formatByteLimit(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${Math.round(mb * 10) / 10} MB` : `${Math.round(bytes / 1024)} KB`;
}
