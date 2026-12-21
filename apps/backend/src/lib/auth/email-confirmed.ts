// Whether Supabase vouches for a user's email address. Pure: shared by the
// sign-up credit (lib/wallet/signup-credit.ts) and the admin gate
// (lib/admin.ts), which must never trust an address nobody proved they own.

export interface ConfirmableUser {
  email?: string | null;
  email_confirmed_at?: string | null;
  /** auth.users.created_at: tells a real confirmation from an auto-confirm. */
  created_at?: string | null;
  identities?: { provider: string; identity_data?: Record<string, unknown> | null }[] | null;
}

/**
 * An email/password account confirmed within this long of its creation was
 * auto-confirmed (Supabase "Confirm email" off): nobody clicked a link, so the
 * address is not proven to belong to the person claiming the credit.
 */
export const AUTOCONFIRM_SLACK_MS = 5_000;

/**
 * Whether Supabase vouches for the address. Only server-set fields count:
 * `email_confirmed_at` (set on confirmation, and for OAuth when the provider
 * reports a verified email), or an OAuth identity whose provider data marks
 * the same address verified. user_metadata is user-writable: never trusted.
 * An email-only account whose confirmation stamp equals its creation time was
 * auto-confirmed and does not count (free credit would otherwise be farmable
 * with addresses the claimant does not own).
 */
export function isEmailConfirmed(user: ConfirmableUser): boolean {
  if (!user.email) return false;
  const oauth = (user.identities ?? []).some((i) => i.provider !== "email");
  if (user.email_confirmed_at) {
    if (oauth) return true;
    const confirmed = Date.parse(user.email_confirmed_at);
    const created = user.created_at ? Date.parse(user.created_at) : NaN;
    if (!Number.isFinite(created) || !Number.isFinite(confirmed)) return true;
    return confirmed - created > AUTOCONFIRM_SLACK_MS;
  }
  const email = user.email.toLowerCase();
  return (user.identities ?? []).some((identity) => {
    if (identity.provider === "email") return false;
    const data = identity.identity_data ?? {};
    return (
      data.email_verified === true &&
      typeof data.email === "string" &&
      data.email.toLowerCase() === email
    );
  });
}
