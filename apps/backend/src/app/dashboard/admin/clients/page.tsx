import { requireAdminPage } from "@/lib/admin";
import { AdminPageHeader } from "../admin-ui";
import { ClientsPanel } from "./clients-panel";

export const dynamic = "force-dynamic";

export const metadata = { title: "Clients · TwinMCP" };

export default async function ClientsPage() {
  await requireAdminPage("/dashboard/admin/clients");

  return (
    <div className="space-y-6 md:space-y-8">
      <AdminPageHeader
        title="Clients"
        description="Tous vos comptes clients — plan, serveurs, MCPs, usage et état, en un coup d’œil. Visible par les admins uniquement."
      />
      <ClientsPanel />
    </div>
  );
}
