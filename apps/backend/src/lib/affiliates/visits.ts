import { createHash, randomBytes } from "node:crypto";
import { trustedClientIp } from "@/lib/net/client-ip";

// Which visits of an affiliate link count, and a small request limit for the
// two public affiliate routes. Both live in this process's memory only: a
// visitor's address is never written anywhere, and the salt below changes at
// every start. Counts are information for the affiliate; no money depends on
// them (commissions come from the credit ledger).

const SALT = randomBytes(16);
const MAX_KEYS = 20_000;
const REPEAT_MS = 30 * 60_000;

const BOT =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|facebookcatalog|whatsapp|curl|wget|python|headless|monitor|http-?client|axios|node-fetch|go-http/i;

const seen = new Map<string, number>();
const windows = new Map<string, { start: number; hits: number }>();

function key(...parts: string[]): string {
  const h = createHash("sha256").update(SALT);
  for (const p of parts) h.update(p).update("\0");
  return h.digest("base64url").slice(0, 22);
}

function trim(map: Map<string, unknown>): void {
  // Oldest first: a Map keeps insertion order.
  while (map.size > MAX_KEYS) map.delete(map.keys().next().value!);
}

/** A person opening the link, once per half hour. Bots and previews do not count. */
export function countsAsVisit(req: Request, code: string, now = Date.now()): boolean {
  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return false;
  const purpose = req.headers.get("sec-purpose") ?? req.headers.get("purpose") ?? "";
  if (/prefetch|preview/i.test(purpose)) return false;
  const k = key(trustedClientIp(req) ?? "", ua, code);
  const last = seen.get(k);
  if (last !== undefined && now - last < REPEAT_MS) return false;
  seen.delete(k);
  seen.set(k, now);
  trim(seen);
  return true;
}

/** False once an address passes `limit` requests in a minute. */
export function withinLimit(req: Request, scope: string, limit: number, now = Date.now()): boolean {
  const k = key(scope, trustedClientIp(req) ?? "");
  const w = windows.get(k);
  if (!w || now - w.start >= 60_000) {
    windows.delete(k);
    windows.set(k, { start: now, hits: 1 });
    trim(windows);
    return true;
  }
  w.hits += 1;
  return w.hits <= limit;
}
