import { requireAdminPage } from "@/lib/admin";
import { ClientDetailPanel } from "./client-detail-panel";

export const dynamic = "force-dynamic";

export const metadata = { title: "Client · TwinMCP" };

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("/dashboard/admin/clients");

  const { id } = await params;
  return <ClientDetailPanel clientId={id} />;
}
