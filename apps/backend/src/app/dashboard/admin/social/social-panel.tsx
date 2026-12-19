"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { RefreshCw, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { OverviewPayload, SignupCounts, SocialPlatform, SyncResult } from "@/lib/social/types";
import { AdminPageHeader, EmptyNote, ErrorNotice } from "../admin-ui";
import { AddAccountDialog } from "./add-account-dialog";
import { Sparkline, WeeklyColumns } from "./charts";
import {
  KIND_LABEL,
  PLATFORM_LABEL,
  PLATFORM_SERIES,
  api,
  fmtChange,
  fmtCount,
  fmtDelta,
  fmtRate,
  fmtSynced,
} from "./social-shared";

const PLATFORMS: SocialPlatform[] = ["instagram", "tiktok"];

export function SocialPanel() {
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [error, setError] = useState("");
  const [syncing, setSyncing] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api<OverviewPayload>("/api/v2/admin/social"));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function syncNow() {
    setSyncing(true);
    try {
      const r = await api<SyncResult>("/api/v2/admin/social/sync", { method: "POST", body: "{}" });
      if (r.failed) toast.error(`${r.failed} of ${r.accounts} account(s) failed to sync`);
      else toast.success(`${r.synced} account(s) synced`);
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSyncing(false);
    }
  }

  const configured = data?.metricool.configured ?? false;
  const hasMetricoolAccounts = data?.accounts.some((a) => a.source === "metricool") ?? false;

  return (
    <div className="space-y-8 md:space-y-10">
      <AdminPageHeader
        title="Social"
        description="The Instagram and TikTok accounts we follow: followers, posts, what works, and the sign-ups they bring. Metricool accounts refresh every morning; the others are entered by hand."
        actions={
          data && (
            <>
              {configured && hasMetricoolAccounts && (
                <Button variant="outline" onClick={() => void syncNow()} disabled={syncing}>
                  <RefreshCw className={cn(syncing && "animate-spin")} />
                  {syncing ? "Syncing…" : "Sync now"}
                </Button>
              )}
              <AddAccountDialog metricoolConfigured={configured} />
            </>
          )
        }
      />

      {error && (
        <ErrorNotice onRetry={() => void load()} retryLabel="Try again">
          {error}
        </ErrorNotice>
      )}

      {!data && !error && (
        <div className="space-y-6">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {data && !configured && (
        <p className="border-y border-input py-4 text-sm text-muted-foreground">
          Metricool is not connected yet. Set{" "}
          <code className="font-mono text-foreground">METRICOOL_USER_TOKEN</code> and{" "}
          <code className="font-mono text-foreground">METRICOOL_USER_ID</code> in the server
          environment (Metricool, account settings, API; it needs a plan with API access), then
          restart the app. Until then, accounts can be filled by hand.
        </p>
      )}

      {data && (
        <>
          <SignupsSection signups={data.signups} />
          <AccountsSection data={data} />
        </>
      )}
    </div>
  );
}

function changeLine(c: SignupCounts): string {
  if (!c.last7 && !c.prev7) return "none in the last 14 days";
  return `${fmtChange(c.prev7 ? (c.last7 - c.prev7) / c.prev7 : null)} on the 7 days before (${c.prev7})`;
}

function SignupsSection({ signups }: { signups: OverviewPayload["signups"] }) {
  const total = PLATFORMS.reduce((s, p) => s + signups.byPlatform[p].total, 0);
  return (
    <section aria-labelledby="social-signups" className="space-y-5">
      <div>
        <h2 id="social-signups" className="font-display text-xl">
          Sign-ups from social
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          New TwinMCP accounts whose first visit came from an Instagram or TikTok link (its{" "}
          <code className="font-mono">utm_source</code>). Put each account&apos;s bio link, on its
          page, in its bio so they are counted, per account too.
        </p>
      </div>

      <dl className="grid border-t border-input sm:grid-cols-2">
        {PLATFORMS.map((p) => {
          const c = signups.byPlatform[p];
          return (
            <div
              key={p}
              className={cn(
                "border-b border-input py-4 sm:pr-6",
                p === "tiktok" && "sm:border-l sm:pl-6"
              )}
            >
              <dt
                className={cn(
                  "flex items-center gap-2 text-sm text-muted-foreground",
                  PLATFORM_SERIES[p]
                )}
              >
                <span aria-hidden className="size-2.5 rounded-sm bg-[var(--series)]" />
                {PLATFORM_LABEL[p]}, last 7 days
              </dt>
              <dd className="mt-1 text-3xl font-semibold text-foreground">{c.last7}</dd>
              <dd className="mt-1 text-sm text-muted-foreground">{changeLine(c)}</dd>
              <dd className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm tabular-nums">
                <span>
                  <span className="font-medium text-foreground">{c.last30}</span>{" "}
                  <span className="text-muted-foreground">in 30 days</span>
                </span>
                <span>
                  <span className="font-medium text-foreground">{c.total}</span>{" "}
                  <span className="text-muted-foreground">in all</span>
                </span>
                <span>
                  <span className="font-medium text-foreground">{c.funded}</span>{" "}
                  <span className="text-muted-foreground">topped up</span>
                </span>
              </dd>
            </div>
          );
        })}
      </dl>

      {total > 0 ? (
        <WeeklyColumns
          weeks={signups.weekly.map((w) => w.week)}
          series={PLATFORMS.map((p) => ({
            key: p,
            label: PLATFORM_LABEL[p],
            seriesClass: PLATFORM_SERIES[p],
            values: signups.weekly.map((w) => w[p]),
          }))}
          unit="sign-ups"
          caption="Sign-ups from Instagram and TikTok by week"
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          No sign-up from Instagram or TikTok yet. The weekly chart appears with the first one.
        </p>
      )}
    </section>
  );
}

function AccountsSection({ data }: { data: OverviewPayload }) {
  const order = { own: 0, competitor: 1, inspiration: 2 } as const;
  const accounts = [...data.accounts].sort((a, b) => order[a.kind] - order[b.kind]);
  return (
    <section aria-labelledby="social-accounts" className="space-y-4">
      <div>
        <h2 id="social-accounts" className="font-display text-xl">
          Accounts
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          Views and engagement count the posts published in the period, at their latest numbers.
          Engagement is likes, comments, shares and saves over views.
        </p>
      </div>

      {accounts.length === 0 ? (
        <EmptyNote icon={<Users />}>
          No account yet. Add the TwinMCP Instagram and TikTok accounts to start the curves.
        </EmptyNote>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead>
              <tr className="border-y border-input text-muted-foreground">
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Account
                </th>
                <th scope="col" className="py-2.5 pr-4 text-right font-medium">
                  Followers
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  90 days
                </th>
                <th scope="col" className="py-2.5 pr-4 text-right font-medium">
                  Posts, 7 days
                </th>
                <th scope="col" className="py-2.5 pr-4 text-right font-medium">
                  Views, 7 days
                </th>
                <th scope="col" className="py-2.5 pr-4 text-right font-medium">
                  Engagement, 30 days
                </th>
                <th scope="col" className="py-2.5 pr-4 text-right font-medium">
                  Sign-ups, 30 days
                </th>
                <th scope="col" className="py-2.5 font-medium">
                  Updated
                </th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {accounts.map((a) => (
                <tr key={a.id} className="border-b border-border align-middle">
                  <td className="py-3 pr-4">
                    <Link
                      href={`/dashboard/admin/social/${a.id}` as Route}
                      className="font-medium text-foreground underline-offset-4 hover:text-brand hover:underline"
                    >
                      {a.label || `@${a.handle}`}
                    </Link>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>
                        @{a.handle} on {PLATFORM_LABEL[a.platform]}
                      </span>
                      {a.kind !== "own" && <Badge variant="secondary">{KIND_LABEL[a.kind]}</Badge>}
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-right">
                    <div className="font-medium text-foreground">{fmtCount(a.followers)}</div>
                    <div className="text-xs text-muted-foreground">
                      {a.followersDelta7 === null
                        ? "no 7-day change yet"
                        : `${fmtDelta(a.followersDelta7)} in 7 days`}
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <Sparkline points={a.spark} platform={a.platform} />
                  </td>
                  <td className="py-3 pr-4 text-right">
                    <div className="text-foreground">{a.last7.posts}</div>
                    <div className="text-xs text-muted-foreground">
                      {a.prev7.posts} the week before
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-right">
                    <div className="text-foreground">{fmtCount(a.last7.views)}</div>
                    <div className="text-xs text-muted-foreground">
                      {a.prev7.views || a.last7.views
                        ? `${fmtChange(a.prev7.views ? (a.last7.views - a.prev7.views) / a.prev7.views : null)} on the week before`
                        : "none"}
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-right text-foreground">
                    {fmtRate(a.last30.engagementRate)}
                  </td>
                  <td className="py-3 pr-4 text-right">
                    <div className="text-foreground">{a.signups.last30}</div>
                    <div className="text-xs text-muted-foreground">{a.signups.total} in all</div>
                  </td>
                  <td className="py-3 text-xs text-muted-foreground">
                    {a.source === "metricool" ? (
                      a.lastSyncError ? (
                        <span className="text-destructive">Sync failed</span>
                      ) : (
                        <>Metricool, {fmtSynced(a.lastSyncedAt)}</>
                      )
                    ) : (
                      <>By hand{a.followersDay ? `, ${a.followersDay}` : ""}</>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
