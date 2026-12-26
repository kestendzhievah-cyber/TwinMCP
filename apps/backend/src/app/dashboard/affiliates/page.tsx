import type { Metadata } from "next";
import Link from "next/link";
import type { Route } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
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
import { formatDate, formatDateTime } from "@/lib/format";
import { formatEur, formatEurAmount } from "@/lib/wallet/pricing";
import {
  AFFILIATE,
  AFFILIATE_PATHS,
  PAYMENT_WAIT_MS,
  canRequestPayout,
  platformLabel,
} from "@/lib/affiliates/program";
import { PAYMENTS_SHOWN, getAffiliate, getOverview } from "@/lib/affiliates/store";
import { BioLinks, ChooseCode, JoinForm, PayoutButton } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Affiliates" };

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://twinmcp.fr";
const MIN_PAYOUT = formatEurAmount(AFFILIATE.minPayoutEur);
const PAYOUT_LABEL = { requested: "Processing", paid: "Paid", rejected: "Refused" } as const;

export default async function AffiliatesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-up?returnTo=/dashboard/affiliates");

  const affiliate = await getAffiliate(user.id);
  const header = (
    <PageHeader
      title="Affiliates"
      description={`Earn ${AFFILIATE.commissionPct}% in cash on every payment of the clients you bring.`}
    />
  );

  if (!affiliate) {
    return (
      <div className="space-y-6 md:space-y-8">
        {header}
        <Card>
          <CardHeader>
            <CardTitle as="h2">Get your link</CardTitle>
            <CardDescription>
              {AFFILIATE.commissionPct}% of each payment excl. VAT, with no time limit, paid by bank
              transfer from {MIN_PAYOUT}. Commissions are available after {AFFILIATE.holdDays} days.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <JoinForm rulesHref={`${AFFILIATE_PATHS.en}#rules`} />
          </CardContent>
        </Card>
      </div>
    );
  }

  const { balance, totals, platforms, payments, payouts, canChooseCode } =
    await getOverview(affiliate);
  const now = Date.now();
  const open = payouts.some((p) => p.status === "requested");
  const stats = [
    { label: "Visits", value: String(totals.visits) },
    { label: "Sign-ups", value: String(totals.signups) },
    { label: "Paying clients", value: String(totals.clients) },
    { label: "Earned", value: formatEur(balance.earnedMicros) },
    { label: `Waiting ${AFFILIATE.holdDays} days`, value: formatEur(balance.pendingMicros) },
    { label: "Available", value: formatEur(balance.availableMicros) },
  ];

  return (
    <div className="space-y-6 md:space-y-8">
      {header}

      <Card>
        <CardHeader>
          <CardTitle as="h2">Your link</CardTitle>
          <CardDescription>
            Put it in your bio and under your videos. Say that it is a paid link.{" "}
            <Link
              href={`${AFFILIATE_PATHS.en}#rules` as Route}
              className="text-brand underline underline-offset-4"
            >
              Programme rules
            </Link>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <BioLinks origin={SITE_URL} code={affiliate.code} />
          {canChooseCode && <ChooseCode />}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle as="h2">Earnings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <dl className="grid grid-cols-2 gap-6 sm:grid-cols-3">
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="text-sm text-muted-foreground">{s.label}</dt>
                <dd className="mt-1 font-display text-2xl tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
          {affiliate.status === "blocked" ? (
            <p className="text-sm text-muted-foreground">
              Payouts are on hold for this account. Write to hello@twinmcp.fr.
            </p>
          ) : open ? (
            <p className="text-sm text-muted-foreground">
              Your payout is being processed. Send your invoice and bank details to hello@twinmcp.fr
              from your account address, if you have not yet.
            </p>
          ) : (
            <PayoutButton
              amount={formatEur(balance.availableMicros)}
              disabled={!canRequestPayout(balance.availableMicros)}
              minimum={MIN_PAYOUT}
            />
          )}
        </CardContent>
      </Card>

      {platforms.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle as="h2">Where your clients come from</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Link</TableHead>
                  <TableHead className="text-right">Visits</TableHead>
                  <TableHead className="text-right">Sign-ups</TableHead>
                  <TableHead className="text-right">Paying clients</TableHead>
                  <TableHead className="text-right">Commission</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {platforms.map((p) => (
                  <TableRow key={p.platform}>
                    <TableCell>{platformLabel(p.platform)}</TableCell>
                    <TableCell className="text-right tabular-nums">{p.visits}</TableCell>
                    <TableCell className="text-right tabular-nums">{p.signups}</TableCell>
                    <TableCell className="text-right tabular-nums">{p.clients}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatEur(p.commissionMicros)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle as="h2">Payments of your clients</CardTitle>
          <CardDescription>
            {payments.length === 0
              ? "Each payment will appear here with your commission."
              : `Each client keeps the same number. Names are not shown, to protect their privacy.${
                  payments.length === PAYMENTS_SHOWN ? ` Latest ${PAYMENTS_SHOWN} payments.` : ""
                }`}
          </CardDescription>
        </CardHeader>
        {payments.length > 0 && (
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Link</TableHead>
                  <TableHead className="text-right">Paid excl. VAT</TableHead>
                  <TableHead className="text-right">Your {AFFILIATE.commissionPct}%</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p, i) => {
                  const unlocks = new Date(p.paidAt.getTime() + PAYMENT_WAIT_MS);
                  return (
                    <TableRow key={i}>
                      <TableCell>{formatDateTime(p.paidAt)}</TableCell>
                      <TableCell>Client {p.client}</TableCell>
                      <TableCell>{platformLabel(p.platform)}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatEur(p.baseMicros)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatEur(p.commissionMicros)}
                      </TableCell>
                      <TableCell>
                        {p.baseMicros < 0
                          ? "Refund"
                          : unlocks.getTime() <= now
                            ? "Confirmed"
                            : `Confirmed on ${formatDate(unlocks)}`}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>

      {payouts.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle as="h2">Payouts</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Requested</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payouts.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{formatDateTime(p.requestedAt)}</TableCell>
                    <TableCell>
                      <Badge variant={p.status === "paid" ? "success" : "secondary"}>
                        {PAYOUT_LABEL[p.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>{p.reference ?? ""}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatEur(p.amountMicros)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
