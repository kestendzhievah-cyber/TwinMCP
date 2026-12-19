"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Copy, ExternalLink, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { AccountSummary, DetailPayload, PostRow, SyncResult } from "@/lib/social/types";
import { AdminPageHeader, ErrorNotice } from "../../admin-ui";
import { FollowersChart, WeeklyViewsChart } from "../charts";
import {
  FORMAT_LABEL,
  KIND_LABEL,
  PLATFORM_LABEL,
  api,
  fmtChange,
  fmtCount,
  fmtDelta,
  fmtFull,
  fmtPublished,
  fmtRate,
  fmtSynced,
} from "../social-shared";
import { ManualEntry } from "./manual-entry";
import { AccountSettings } from "./account-settings";
import { Section } from "./section";

export function AccountPanel({ id }: { id: string }) {
  const [data, setData] = useState<DetailPayload | null>(null);
  const [error, setError] = useState("");
  const [syncing, setSyncing] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api<DetailPayload>(`/api/v2/admin/social/${encodeURIComponent(id)}`));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function syncNow() {
    setSyncing(true);
    try {
      const r = await api<SyncResult>("/api/v2/admin/social/sync", {
        method: "POST",
        body: JSON.stringify({ accountId: id }),
      });
      if (r.failed) toast.error(r.errors[0]?.error ?? "The sync failed");
      else toast.success(`Synced: ${r.snapshots} day(s), ${r.posts} post(s)`);
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSyncing(false);
    }
  }

  if (error && !data) {
    return (
      <div className="space-y-6">
        <BackLink />
        <ErrorNotice onRetry={() => void load()} retryLabel="Try again">
          {error}
        </ErrorNotice>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="space-y-6">
        <BackLink />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const a = data.account;
  const isMetricool = a.source === "metricool";

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <BackLink />
        <AdminPageHeader
          title={a.label || `@${a.handle}`}
          description={
            <>
              @{a.handle} on {PLATFORM_LABEL[a.platform]}, {KIND_LABEL[a.kind].toLowerCase()}.{" "}
              {isMetricool
                ? `From Metricool, last synced ${fmtSynced(a.lastSyncedAt)}.`
                : "Entered by hand."}
            </>
          }
          actions={
            <>
              <Button variant="outline" asChild>
                <a href={a.profileUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink />
                  Profile
                </a>
              </Button>
              {isMetricool && data.metricool.configured && (
                <Button variant="outline" onClick={() => void syncNow()} disabled={syncing}>
                  <RefreshCw className={cn(syncing && "animate-spin")} />
                  {syncing ? "Syncing…" : "Sync now"}
                </Button>
              )}
            </>
          }
        />
        {isMetricool && a.lastSyncError && <ErrorNotice>Last sync: {a.lastSyncError}</ErrorNotice>}
        {isMetricool && !data.metricool.configured && (
          <ErrorNotice>
            Metricool is not configured on this server (METRICOOL_USER_TOKEN, METRICOOL_USER_ID):
            this account will not refresh.
          </ErrorNotice>
        )}
      </div>

      <Stats a={a} />

      <Section
        title="Followers"
        note="One point per day. The change counts from the snapshot on or before that day."
      >
        <FollowersChart points={data.followers} platform={a.platform} />
      </Section>

      <Section
        title="Views by week"
        note="Views of the posts published each week, at their latest count. Hover or focus a week for its posts and engagement."
      >
        {data.weekly.some((w) => w.posts > 0) ? (
          <WeeklyViewsChart weeks={data.weekly} platform={a.platform} />
        ) : (
          <p className="text-sm text-muted-foreground">No post in the last 12 weeks yet.</p>
        )}
      </Section>

      <Section title="What works" note="Posts published in the last 90 days.">
        <div className="grid gap-8 lg:grid-cols-2">
          <TopList title="Most viewed" posts={data.topByViews} empty="No post with views yet." />
          <TopList
            title="Highest engagement"
            hint="Among posts seen 100 times or more."
            posts={data.topByEngagement}
            empty="No post has reached 100 views yet."
          />
        </div>
        {data.formats.length > 1 && (
          <div className="mt-8">
            <h3 className="font-sans text-sm font-medium text-foreground">By format</h3>
            <table className="mt-2 w-full max-w-2xl text-left text-sm tabular-nums">
              <thead>
                <tr className="border-y border-input text-muted-foreground">
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Format
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Posts
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Average views
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Engagement
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.formats.map((f) => (
                  <tr key={f.format} className="border-b border-border">
                    <td className="py-2 pr-4">{FORMAT_LABEL[f.format]}</td>
                    <td className="py-2 pr-4 text-right">{f.posts}</td>
                    <td className="py-2 pr-4 text-right">{fmtFull(f.avgViews)}</td>
                    <td className="py-2 text-right">{fmtRate(f.engagementRate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <BioLink a={a} />

      <Section title="Posts" note="The last 180 days, newest first.">
        <PostsTable posts={data.posts} accountId={a.id} onChange={load} />
      </Section>

      <ManualEntry account={a} snapshots={data.snapshots} primary={!isMetricool} onSaved={load} />

      <AccountSettings account={a} onSaved={load} />
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href={"/dashboard/admin/social" as Route}
      className="text-sm text-brand underline-offset-4 hover:underline"
    >
      All social accounts
    </Link>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="border-b border-input py-4 pr-6">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold text-foreground">{value}</dd>
      <dd className="mt-0.5 text-sm text-muted-foreground">{sub}</dd>
    </div>
  );
}

function Stats({ a }: { a: AccountSummary }) {
  const viewsChange = a.prev7.views ? (a.last7.views - a.prev7.views) / a.prev7.views : null;
  return (
    <dl className="grid border-t border-input sm:grid-cols-2 lg:grid-cols-5">
      <Stat
        label="Followers"
        value={fmtCount(a.followers)}
        sub={
          a.followersDelta7 === null
            ? "no 7-day change yet"
            : `${fmtDelta(a.followersDelta7)} in 7 days, ${a.followersDelta30 === null ? "30 days not reached" : `${fmtDelta(a.followersDelta30)} in 30`}`
        }
      />
      <Stat
        label="Posts, last 7 days"
        value={String(a.last7.posts)}
        sub={`${a.prev7.posts} the 7 days before`}
      />
      <Stat
        label="Views, last 7 days"
        value={fmtCount(a.last7.views)}
        sub={
          a.last7.views || a.prev7.views
            ? `${fmtChange(viewsChange)} on the 7 days before`
            : "no views yet"
        }
      />
      <Stat
        label="Engagement, 30 days"
        value={fmtRate(a.last30.engagementRate)}
        sub={`${fmtCount(a.last30.interactions)} interactions on ${a.last30.posts} post(s)`}
      />
      <Stat
        label="Sign-ups, 30 days"
        value={String(a.signups.last30)}
        sub={`${a.signups.total} in all, ${a.signups.funded} topped up`}
      />
    </dl>
  );
}

function postTitle(p: PostRow): string {
  const first = p.caption.split("\n")[0].trim();
  if (!first) return `${FORMAT_LABEL[p.format]} of ${fmtPublished(p.publishedAt)}`;
  return first.length > 90 ? `${first.slice(0, 88)}…` : first;
}

function PostLink({ p }: { p: PostRow }) {
  return p.url ? (
    <a
      href={p.url}
      target="_blank"
      rel="noopener noreferrer"
      className="text-foreground underline-offset-4 hover:text-brand hover:underline"
    >
      {postTitle(p)}
    </a>
  ) : (
    <span className="text-foreground">{postTitle(p)}</span>
  );
}

function TopList({
  title,
  hint,
  posts,
  empty,
}: {
  title: string;
  hint?: string;
  posts: PostRow[];
  empty: string;
}) {
  return (
    <div>
      <h3 className="font-sans text-sm font-medium text-foreground">{title}</h3>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {posts.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ol className="mt-2 border-t border-input">
          {posts.map((p, i) => (
            <li key={p.id} className="flex gap-4 border-b border-border py-3">
              <span
                aria-hidden
                className="w-5 shrink-0 font-display text-lg leading-6 text-muted-foreground"
              >
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">
                  <PostLink p={p} />
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {FORMAT_LABEL[p.format]}, {fmtPublished(p.publishedAt)}
                </p>
              </div>
              <div className="shrink-0 text-right text-sm tabular-nums">
                <p className="font-medium text-foreground">{fmtCount(p.views ?? p.reach)} views</p>
                <p className="text-xs text-muted-foreground">
                  {fmtRate(p.engagementRate)} engagement
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function BioLink({ a }: { a: AccountSummary }) {
  if (a.kind !== "own") return null;
  async function copy() {
    try {
      await navigator.clipboard.writeText(a.bioLink);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy: select the link and copy it.");
    }
  }
  return (
    <Section
      title="Link in bio"
      note="Put this link in the bio. Sign-ups that arrive through it are counted for this account."
    >
      <div className="flex max-w-3xl flex-col gap-2 sm:flex-row">
        <Input
          readOnly
          value={a.bioLink}
          aria-label="Link in bio"
          className="font-mono text-xs"
          onFocus={(e) => e.currentTarget.select()}
        />
        <Button variant="outline" onClick={() => void copy()}>
          <Copy />
          Copy
        </Button>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {a.signups.total
          ? `${a.signups.total} sign-up(s) so far through this link, ${a.signups.last7} in the last 7 days.`
          : "No sign-up through this link yet."}
      </p>
    </Section>
  );
}

function PostsTable({
  posts,
  accountId,
  onChange,
}: {
  posts: PostRow[];
  accountId: string;
  onChange: () => Promise<void>;
}) {
  const [removing, setRemoving] = useState<string | null>(null);
  if (!posts.length) {
    return <p className="text-sm text-muted-foreground">No post recorded in the last 180 days.</p>;
  }
  async function remove(p: PostRow) {
    setRemoving(p.id);
    try {
      await api(
        `/api/v2/admin/social/${encodeURIComponent(accountId)}/posts?postId=${encodeURIComponent(p.id)}`,
        { method: "DELETE" }
      );
      toast.success("Post removed");
      await onChange();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setRemoving(null);
    }
  }
  const cols = ["Views", "Likes", "Comments", "Shares", "Saves", "Engagement"];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[52rem] text-left text-sm tabular-nums">
        <thead>
          <tr className="border-y border-input text-muted-foreground">
            <th scope="col" className="py-2 pr-4 font-medium">
              Published
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              Post
            </th>
            {cols.map((c) => (
              <th key={c} scope="col" className="py-2 pr-4 text-right font-medium">
                {c}
              </th>
            ))}
            <th scope="col" className="py-2 font-medium">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {posts.map((p) => (
            <tr key={p.id} className="border-b border-border">
              <td className="whitespace-nowrap py-2 pr-4 text-muted-foreground">
                {fmtPublished(p.publishedAt)}
              </td>
              <td className="max-w-md py-2 pr-4">
                <p className="truncate">
                  <PostLink p={p} />
                </p>
                <p className="text-xs text-muted-foreground">{FORMAT_LABEL[p.format]}</p>
              </td>
              <td className="py-2 pr-4 text-right">{fmtCount(p.views ?? p.reach)}</td>
              <td className="py-2 pr-4 text-right">{fmtCount(p.likes)}</td>
              <td className="py-2 pr-4 text-right">{fmtCount(p.comments)}</td>
              <td className="py-2 pr-4 text-right">{fmtCount(p.shares)}</td>
              <td className="py-2 pr-4 text-right">{fmtCount(p.saves)}</td>
              <td className="py-2 pr-4 text-right">{fmtRate(p.engagementRate)}</td>
              <td className="py-2 text-right">
                {p.source === "manual" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void remove(p)}
                    disabled={removing === p.id}
                  >
                    Remove
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
