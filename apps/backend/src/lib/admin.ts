import { type NextRequest, NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { forbidden } from "@/lib/errors";
import { requireManagementUser, type SessionUser } from "@/lib/session";
import { createClient } from "@/utils/supabase/server";

// Who may use the admin console (/dashboard/admin, /api/v2/admin/*, manual
// cron runs). Enforced server-side on every one of those; never trust the
// hidden nav link.
//
// ADMIN_EMAILS (comma-separated, case-insensitive) fully replaces the default
// list, so access can be restricted or handed off without touching code.
const DEFAULT_ADMIN_EMAILS = ["kestendzhievah@gmail.com", "akestendzhiev@gmail.com"];

/** The current admin allowlist, lowercased + trimmed. */
export function adminEmails(): string[] {
  const fromEnv = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return fromEnv.length > 0 ? fromEnv : DEFAULT_ADMIN_EMAILS;
}

export interface AdminIdentity {
  email?: string | null;
  /** Supabase's email_confirmed_at: an unconfirmed address proves nothing. */
  email_confirmed_at?: string | null;
}

/**
 * An admin is someone whose CONFIRMED email is on the allowlist: an address
 * nobody proved they own must not open the console. This only protects while
 * Supabase "Confirm email" is on; with it off, sign-up confirms instantly.
 */
export function isAdmin(identity: AdminIdentity | null | undefined): boolean {
  const email = identity?.email?.trim().toLowerCase();
  if (!email || !identity?.email_confirmed_at) return false;
  return adminEmails().includes(email);
}

/**
 * API gate: a signed-in admin, never an API key (a leaked key must not reach
 * platform-wide data or mint credit). Returns the session or a ready response.
 */
export async function requireAdmin(req: NextRequest): Promise<SessionUser | NextResponse> {
  const session = await requireManagementUser(req);
  if (session instanceof NextResponse) return session;
  if (session.apiKey || !isAdmin(session)) return forbidden("Admins only");
  return session;
}

/** Page gate for /dashboard/admin/*: redirects anyone who is not an admin. */
export async function requireAdminPage(returnTo: string): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
  if (!isAdmin(user)) redirect("/dashboard");
}
