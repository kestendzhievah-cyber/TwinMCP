import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { isAdminEmail } from "@/lib/admin";
import { SocialPanel } from "./social-panel";

export const dynamic = "force-dynamic";

// The root layout's template adds the site name.
export const metadata = { title: "Social" };

export default async function SocialPage() {
  // Hard gate: only allowlisted admins. The API is gated server-side regardless.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/sign-in?returnTo=/dashboard/admin/social");
  if (!isAdminEmail(user.email)) redirect("/dashboard");

  return <SocialPanel />;
}
