import { requireAdminPage } from "@/lib/admin";
import { AdminPageHeader } from "../admin-ui";
import { CockpitPanel } from "./cockpit-panel";

export const dynamic = "force-dynamic";

export const metadata = { title: "À traiter · TwinMCP" };

export default async function CockpitPage() {
  await requireAdminPage("/dashboard/admin/cockpit");

  return (
    <div className="space-y-6 md:space-y-8">
      <AdminPageHeader
        title="À traiter"
        description="Votre cockpit du jour — uniquement ce qui demande une action. Visible par les admins uniquement."
      />
      <CockpitPanel />
    </div>
  );
}
