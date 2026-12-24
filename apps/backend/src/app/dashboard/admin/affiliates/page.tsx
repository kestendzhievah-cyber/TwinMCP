import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { isAdminUser } from "@/lib/admin";
import { AFFILIATE } from "@/lib/affiliates/program";
import { listForAdmin } from "@/lib/affiliates/store";
import { formatDateTime } from "@/lib/format";
import { formatEur } from "@/lib/wallet/pricing";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AdminPageHeader } from "../admin-ui";
import { BlockButton, SettleForm } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Affiliés" };

const STATUS = { requested: "À payer", paid: "Payé", rejected: "Refusé" } as const;

export default async function AdminAffiliatesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in?returnTo=/dashboard/admin/affiliates");
  if (!isAdminUser(user)) redirect("/dashboard");

  const { affiliates, payouts } = await listForAdmin();
  const eur = (m: number) => formatEur(m, "fr");

  return (
    <div className="space-y-6 md:space-y-8">
      <AdminPageHeader
        title="Affiliés"
        description={`${AFFILIATE.commissionPct} % en argent sur chaque paiement, disponibles après ${AFFILIATE.holdDays} jours. Le virement se fait depuis votre banque : cette page ne fait que l’enregistrer.`}
      />

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle as="h2">Versements</CardTitle>
          <CardDescription>
            {payouts.length === 0
              ? "Aucune demande pour le moment."
              : "Attendez la facture et le RIB, faites le virement, puis notez sa référence."}
          </CardDescription>
        </CardHeader>
        {payouts.length > 0 && (
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Demandé le</TableHead>
                  <TableHead>Affilié</TableHead>
                  <TableHead className="text-right">Montant</TableHead>
                  <TableHead>État</TableHead>
                  <TableHead>Référence</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payouts.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{formatDateTime(p.requestedAt)}</TableCell>
                    <TableCell>{p.email ?? `Compte supprimé (${p.code})`}</TableCell>
                    <TableCell className="text-right tabular-nums">{eur(p.amountMicros)}</TableCell>
                    <TableCell>
                      <Badge variant={p.status === "paid" ? "success" : "secondary"}>
                        {STATUS[p.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {p.status === "requested" ? <SettleForm id={p.id} /> : p.reference}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle as="h2">Tous les affiliés</CardTitle>
          {affiliates.length === 0 && (
            <CardDescription>Personne n’a encore rejoint le programme.</CardDescription>
          )}
        </CardHeader>
        {affiliates.length > 0 && (
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Affilié</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead className="text-right">Visites</TableHead>
                  <TableHead className="text-right">Inscrits</TableHead>
                  <TableHead className="text-right">Clients</TableHead>
                  <TableHead className="text-right">Paiements HT</TableHead>
                  <TableHead className="text-right">Commissions</TableHead>
                  <TableHead className="text-right">Versé</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {affiliates.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      {a.email ?? "Compte supprimé"}
                      {a.sharedIp > 0 && (
                        <span className="block text-sm text-destructive">
                          À vérifier : {a.sharedIp} inscrit(s) sur la même connexion Internet
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-sm">{a.code}</TableCell>
                    <TableCell className="text-right tabular-nums">{a.visits}</TableCell>
                    <TableCell className="text-right tabular-nums">{a.referrals}</TableCell>
                    <TableCell className="text-right tabular-nums">{a.clients}</TableCell>
                    <TableCell className="text-right tabular-nums">{eur(a.baseMicros)}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {eur(a.commissionMicros)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{eur(a.paidMicros)}</TableCell>
                    <TableCell className="text-right">
                      <BlockButton id={a.id} blocked={a.status === "blocked"} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
