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
import { formatDateTime } from "@/lib/format";
import { formatEur, formatEurAmount } from "@/lib/wallet/pricing";
import {
  AFFILIATE,
  AFFILIATE_PATHS,
  affiliateLink,
  canRequestPayout,
} from "@/lib/affiliates/program";
import { getAffiliate, getOverview } from "@/lib/affiliates/store";
import { CopyLink, JoinForm, PayoutButton } from "./actions";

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
  if (!user) redirect("/sign-in?returnTo=/dashboard/affiliates");

  const affiliate = await getAffiliate(user.id);
  const header = (
    <PageHeader
      title="Affiliates"
      description={`Earn ${AFFILIATE.commissionPct}% in cash on every top-up of the people you refer.`}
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
              {AFFILIATE.commissionPct}% of each top-up excl. VAT, with no time limit, paid by bank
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

  const { balance, referrals, payouts } = await getOverview(affiliate);
  const open = payouts.some((p) => p.status === "requested");
  const stats = [
    { label: "Sign-ups", value: String(referrals.length) },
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
            Say that the link is paid when you share it.{" "}
            <Link
              href={`${AFFILIATE_PATHS.en}#rules` as Route}
              className="text-brand underline underline-offset-4"
            >
              Programme rules
            </Link>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <CopyLink label="English" url={affiliateLink(SITE_URL, affiliate.code, "en")} />
          <CopyLink label="French" url={affiliateLink(SITE_URL, affiliate.code, "fr")} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle as="h2">Earnings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <dl className="grid grid-cols-2 gap-6 lg:grid-cols-4">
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

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle as="h2">People you referred</CardTitle>
          <CardDescription>
            {referrals.length === 0
              ? "Nobody has signed up through your link yet."
              : "Names and addresses are not shown, to protect their privacy."}
          </CardDescription>
        </CardHeader>
        {referrals.length > 0 && (
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Signed up</TableHead>
                  <TableHead className="text-right">Topped up excl. VAT</TableHead>
                  <TableHead className="text-right">Your commission</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {referrals.map((r, i) => (
                  <TableRow key={i}>
                    <TableCell>{formatDateTime(r.joinedAt)}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatEur(r.baseMicros)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatEur(r.commissionMicros)}
                    </TableCell>
                  </TableRow>
                ))}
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
