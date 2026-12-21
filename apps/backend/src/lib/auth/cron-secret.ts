import { createHash, timingSafeEqual } from "node:crypto";

// The scheduled-job credential: `Authorization: Bearer <CRON_SECRET>`. Every
// cron route checks it here. A plain `===` stops at the first differing
// character, so its response time tells an attacker how much of a guess was
// right and lets them recover the secret one character at a time.

/**
 * Constant-time string equality. Both sides are hashed first, so the compared
 * buffers always have the same length and neither content nor length leaks.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** True when the request carries `Bearer <CRON_SECRET>`. Always false while CRON_SECRET is unset. */
export function hasCronSecret(
  req: { headers: { get(name: string): string | null } },
  secret: string | undefined = process.env.CRON_SECRET
): boolean {
  if (!secret) return false;
  return constantTimeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`);
}
