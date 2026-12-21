// The universal MCP endpoint, /api/mcp: one URL for every account, for
// directory listings that need a single URL. The server is not in the path, so
// it comes from the credential:
//
//   1. an API key bound to one server, or an OAuth grant bound to the server
//      picked on the consent screen (lib/oauth.ts consentServerChoice);
//   2. an OAuth token whose RFC 8707 resource names a server (/api/mcp/<slug>);
//   3. otherwise (a full key, an unbound proxy key, an "All my servers" grant)
//      the user's only server.
//
// Several servers and nothing that picks one: a JSON-RPC error naming the
// per-server URLs. Everything after the pick is the per-server endpoint
// (lib/mcp/server-endpoint.ts), unchanged.
//
// Pure helpers only (no DB, no Next imports), so they stay unit-testable.

import { buildServerUrl } from "./client-config";

/** One of the user's servers (destroyed ones excluded). */
export interface OwnedServer {
  id: string;
  slug: string;
  name: string;
}

/** How the server endpoint loads a server: by id (a pick) or by slug (a path). */
export type ServerRef = { id: string } | { slug: string };

/** What a credential says about its server (AuthedApiKey's reach fields). */
export interface UniversalKey {
  serverId: string | null;
  resourceServerSlug?: string | null;
}

export type UniversalPick =
  | { kind: "server"; ref: ServerRef }
  /** The user has no server yet. */
  | { kind: "no_server" }
  /** Several servers and a credential that names none of them. */
  | { kind: "ambiguous"; servers: readonly OwnedServer[] };

/** The server a credential names by itself, or null when it names none. */
export function boundServerRef(key: UniversalKey | null | undefined): ServerRef | null {
  if (key?.serverId) return { id: key.serverId };
  if (key?.resourceServerSlug) return { slug: key.resourceServerSlug };
  return null;
}

/**
 * The server a request to /api/mcp targets. `owned` is only read when the
 * credential names no server (the caller may skip the query otherwise).
 */
export function pickUniversalServer(
  key: UniversalKey | null | undefined,
  owned: readonly OwnedServer[]
): UniversalPick {
  const bound = boundServerRef(key);
  if (bound) return { kind: "server", ref: bound };
  if (owned.length === 1) return { kind: "server", ref: { id: owned[0].id } };
  if (owned.length === 0) return { kind: "no_server" };
  return { kind: "ambiguous", servers: owned };
}

/** At most this many per-server URLs are spelled out in the ambiguity error. */
export const AMBIGUOUS_URL_LIMIT = 10;

/** The per-server URLs of an ambiguous pick, for the error's message and body. */
export function perServerUrls(
  origin: string,
  servers: readonly OwnedServer[]
): Array<{ slug: string; name: string; url: string }> {
  return servers.map((s) => ({ slug: s.slug, name: s.name, url: buildServerUrl(origin, s.slug) }));
}

/** The text of the JSON-RPC error answered when /api/mcp cannot pick a server. */
export function universalPickMessage(
  pick: Exclude<UniversalPick, { kind: "server" }>,
  opts: { origin: string; universalUrl: string; via?: "api_key" | "oauth" }
): string {
  const origin = opts.origin.replace(/\/+$/, "");
  if (pick.kind === "no_server") {
    return `You have no TwinMCP server yet. Create one at ${origin}/dashboard/servers, then connect again.`;
  }
  const urls = perServerUrls(origin, pick.servers);
  const listed = urls
    .slice(0, AMBIGUOUS_URL_LIMIT)
    .map((u) => `${u.url} (${u.name})`)
    .join(", ");
  const more =
    urls.length > AMBIGUOUS_URL_LIMIT ? ` and ${urls.length - AMBIGUOUS_URL_LIMIT} more` : "";
  const fix =
    opts.via === "oauth"
      ? "Connect again and pick one server on the TwinMCP sign-in, or use one server's own URL"
      : "Use an API key bound to one server, or one server's own URL";
  return `This credential reaches ${urls.length} servers, so ${opts.universalUrl} cannot tell which one to use. ${fix}: ${listed}${more}.`;
}
