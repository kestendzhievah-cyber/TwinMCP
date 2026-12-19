import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { isAdminEmail } from "@/lib/admin";
import { AccountPanel } from "./account-panel";

export const dynamic = "force-dynamic";

// The root layout's template adds the site name.
export const metadata = { title: "Social account" };

export default async function SocialAccountPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Hard gate: only allowlisted admins. The API is gated server-side regardless.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/sign-in?returnTo=/dashboard/admin/social/${encodeURIComponent(id)}`);
  if (!isAdminEmail(user.email)) redirect("/dashboard");

  return <AccountPanel id={id} />;
}
