"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AccountSummary, SnapshotRow, SocialPostFormat } from "@/lib/social/types";
import { FORMAT_LABEL, api, fmtDay, fmtFull, parisToday } from "../social-shared";
import { Section } from "./section";

const FIELD_LABEL = "text-sm font-medium text-foreground";

const FORMATS: Record<"instagram" | "tiktok", SocialPostFormat[]> = {
  instagram: ["reel", "carousel", "post", "story"],
  tiktok: ["video", "carousel"],
};

/**
 * Hand entry: a day's follower count, and a post with its stats. The main
 * way to fill an account that is not on Metricool (the page's one rose
 * button then), a backup for one that is.
 */
export function ManualEntry({
  account,
  snapshots,
  primary,
  onSaved,
}: {
  account: AccountSummary;
  snapshots: SnapshotRow[];
  primary: boolean;
  onSaved: () => Promise<void>;
}) {
  const base = `/api/v2/admin/social/${encodeURIComponent(account.id)}`;
  return (
    <Section
      title="Enter by hand"
      id="enter-by-hand"
      note={
        account.source === "metricool"
          ? "Metricool fills this account every morning. Use this only to add what it does not have, such as days before it was connected; a sync overwrites the days it knows."
          : "Read the numbers on the profile, once a week is enough for the curves. Entering a day again replaces it; entering a post link again updates its stats."
      }
    >
      <div className="grid gap-10 lg:grid-cols-2">
        <SnapshotForm base={base} primary={primary} onSaved={onSaved} />
        <PostForm base={base} platform={account.platform} onSaved={onSaved} />
      </div>
      {snapshots.length > 0 && (
        <RecentSnapshots base={base} snapshots={snapshots} onSaved={onSaved} />
      )}
    </Section>
  );
}

function SnapshotForm({
  base,
  primary,
  onSaved,
}: {
  base: string;
  primary: boolean;
  onSaved: () => Promise<void>;
}) {
  const [day, setDay] = useState(parisToday);
  const [followers, setFollowers] = useState("");
  const [postsTotal, setPostsTotal] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api(`${base}/snapshots`, {
        method: "POST",
        body: JSON.stringify({ day, followers, postsTotal }),
      });
      toast.success(`Followers of ${fmtDay(day)} saved`);
      setFollowers("");
      setPostsTotal("");
      await onSaved();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" aria-labelledby="snapshot-form-head">
      <h3 id="snapshot-form-head" className="font-sans text-sm font-medium text-foreground">
        Followers on a day
      </h3>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label className={FIELD_LABEL} htmlFor="snap-day">
            Day
          </Label>
          <Input
            id="snap-day"
            type="date"
            value={day}
            max={parisToday()}
            onChange={(e) => setDay(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label className={FIELD_LABEL} htmlFor="snap-followers">
            Followers
          </Label>
          <Input
            id="snap-followers"
            inputMode="numeric"
            value={followers}
            onChange={(e) => setFollowers(e.target.value)}
            placeholder="1250"
            required
          />
        </div>
        <div className="space-y-2">
          <Label className={FIELD_LABEL} htmlFor="snap-posts">
            Posts on the profile
          </Label>
          <Input
            id="snap-posts"
            inputMode="numeric"
            value={postsTotal}
            onChange={(e) => setPostsTotal(e.target.value)}
            placeholder="Optional"
          />
        </div>
      </div>
      <Button
        type="submit"
        variant={primary ? "default" : "outline"}
        disabled={saving || !followers.trim()}
      >
        {saving ? "Saving…" : "Save followers"}
      </Button>
    </form>
  );
}

function PostForm({
  base,
  platform,
  onSaved,
}: {
  base: string;
  platform: "instagram" | "tiktok";
  onSaved: () => Promise<void>;
}) {
  const empty = {
    url: "",
    publishedOn: parisToday(),
    views: "",
    likes: "",
    comments: "",
    shares: "",
    saves: "",
    caption: "",
  };
  const [f, setF] = useState(empty);
  const [format, setFormat] = useState<SocialPostFormat>(FORMATS[platform][0]);
  const [saving, setSaving] = useState(false);
  const set =
    (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setF((cur) => ({ ...cur, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api(`${base}/posts`, { method: "POST", body: JSON.stringify({ ...f, format }) });
      toast.success("Post saved");
      setF(empty);
      await onSaved();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const stats: [keyof typeof empty, string][] = [
    ["views", "Views"],
    ["likes", "Likes"],
    ["comments", "Comments"],
    ["shares", "Shares"],
    ["saves", "Saves"],
  ];

  return (
    <form onSubmit={submit} className="space-y-4" aria-labelledby="post-form-head">
      <h3 id="post-form-head" className="font-sans text-sm font-medium text-foreground">
        A post and its numbers
      </h3>
      <div className="grid gap-4 sm:grid-cols-[1fr_10rem_9rem]">
        <div className="space-y-2">
          <Label className={FIELD_LABEL} htmlFor="post-url">
            Link
          </Label>
          <Input
            id="post-url"
            type="url"
            value={f.url}
            onChange={set("url")}
            placeholder="https://"
          />
        </div>
        <div className="space-y-2">
          <Label className={FIELD_LABEL} htmlFor="post-day">
            Published
          </Label>
          <Input
            id="post-day"
            type="date"
            value={f.publishedOn}
            max={parisToday()}
            onChange={set("publishedOn")}
            required
          />
        </div>
        <div className="space-y-2">
          <Label className={FIELD_LABEL} htmlFor="post-format">
            Format
          </Label>
          <Select value={format} onValueChange={(v) => setFormat(v as SocialPostFormat)}>
            <SelectTrigger id="post-format">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FORMATS[platform].map((x) => (
                <SelectItem key={x} value={x}>
                  {FORMAT_LABEL[x]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {stats.map(([k, label]) => (
          <div key={k} className="space-y-2">
            <Label className={FIELD_LABEL} htmlFor={`post-${k}`}>
              {label}
            </Label>
            <Input id={`post-${k}`} inputMode="numeric" value={f[k]} onChange={set(k)} />
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <Label className={FIELD_LABEL} htmlFor="post-caption">
          Caption
        </Label>
        <Textarea
          id="post-caption"
          rows={2}
          value={f.caption}
          onChange={set("caption")}
          placeholder="Its first line is enough"
        />
      </div>
      <Button type="submit" variant="outline" disabled={saving}>
        {saving ? "Saving…" : "Save post"}
      </Button>
    </form>
  );
}

function RecentSnapshots({
  base,
  snapshots,
  onSaved,
}: {
  base: string;
  snapshots: SnapshotRow[];
  onSaved: () => Promise<void>;
}) {
  const [removing, setRemoving] = useState<string | null>(null);
  async function remove(day: string) {
    setRemoving(day);
    try {
      await api(`${base}/snapshots?day=${encodeURIComponent(day)}`, { method: "DELETE" });
      toast.success(`${fmtDay(day)} removed`);
      await onSaved();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setRemoving(null);
    }
  }
  return (
    <details className="mt-8 text-sm">
      <summary className="w-fit cursor-pointer text-muted-foreground underline-offset-4 hover:underline">
        Latest {snapshots.length} snapshots
      </summary>
      <table className="mt-2 w-full max-w-xl text-left tabular-nums">
        <thead>
          <tr className="border-y border-input text-muted-foreground">
            <th scope="col" className="py-2 pr-4 font-medium">
              Day
            </th>
            <th scope="col" className="py-2 pr-4 text-right font-medium">
              Followers
            </th>
            <th scope="col" className="py-2 pr-4 text-right font-medium">
              Posts
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              From
            </th>
            <th scope="col" className="py-2 font-medium">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {snapshots.map((s) => (
            <tr key={s.day} className="border-b border-border">
              <td className="py-2 pr-4">{fmtDay(s.day, true)}</td>
              <td className="py-2 pr-4 text-right">{fmtFull(s.followers)}</td>
              <td className="py-2 pr-4 text-right">
                {s.postsTotal === null ? "—" : fmtFull(s.postsTotal)}
              </td>
              <td className="py-2 pr-4 text-muted-foreground">
                {s.source === "metricool" ? "Metricool" : "By hand"}
              </td>
              <td className="py-2 text-right">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void remove(s.day)}
                  disabled={removing === s.day}
                >
                  Remove
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
