// The client IP for rate limits on public routes.
//
// Production (since 2026-12-18): Cloudflare → cloudflared tunnel → the app on
// loopback; no request reaches the app any other way. Cloudflare APPENDS the
// address it saw to any X-Forwarded-For the client sent, and a client-sent
// X-Real-Ip does not reach the app as sent: on 2026-12-21, requests carrying a
// forged X-Real-Ip were keyed on the sender's real address (oauth/register
// limiter log). The
// earlier Traefik setup (Dokploy) behaved the same way. So the left-most
// X-Forwarded-For entry is whatever the client typed (a free key for every
// request); only the right-most entry, or X-Real-Ip, comes from our proxy.
// Exposing the app without such a proxy in front would make both forgeable.
// Pure helper + a Request wrapper.

/** X-Real-Ip when set, else the right-most X-Forwarded-For hop. */
export function pickClientIp(
  realIp: string | null | undefined,
  forwardedFor: string | null | undefined
): string | null {
  const real = realIp?.trim();
  if (real) return real;
  const hops = (forwardedFor ?? "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);
  return hops.at(-1) ?? null;
}

export function trustedClientIp(req: Request): string | null {
  return pickClientIp(req.headers.get("x-real-ip"), req.headers.get("x-forwarded-for"));
}
