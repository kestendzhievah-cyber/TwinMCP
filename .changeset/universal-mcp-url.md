---
"@twinmcp/backend": patch
---

Add a universal MCP URL, `/api/mcp`, the same for every account (for directory listings that need one URL). Without a token it answers 401 with OAuth discovery for `/api/mcp`. With one, the server comes from the credential: the server an API key or OAuth grant is bound to, else the user's only server, else a JSON-RPC error naming the per-server URLs. It runs the same handler as `/api/mcp/<server>` (now in `lib/mcp/server-endpoint.ts`). The OAuth consent screen binds a universal grant to one server and picks it without asking when there is only one. The connect panel and Settings → Connectors show the universal URL next to the per-server one. Per-server URLs are unchanged.

Settings → Connectors no longer mentions a daily quota: tool calls made by a connector are paid from the TwinMCP balance.
