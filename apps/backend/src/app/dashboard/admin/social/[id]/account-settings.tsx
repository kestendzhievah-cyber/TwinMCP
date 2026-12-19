"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AccountSummary, SocialAccountKind } from "@/lib/social/types";
import { KIND_LABEL, PLATFORM_LABEL, api } from "../social-shared";
import { Section } from "./section";

const FIELD_LABEL = "text-sm font-medium text-foreground";

export function AccountSettings({
  account,
  onSaved,
}: {
  account: AccountSummary;
  onSaved: () => Promise<void>;
}) {
  const router = useRouter();
  const [label, setLabel] = useState(account.label);
  const [kind, setKind] = useState<SocialAccountKind>(account.kind);
  const [notes, setNotes] = useState(account.notes);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const base = `/api/v2/admin/social/${encodeURIComponent(account.id)}`;

  const dirty = label !== account.label || kind !== account.kind || notes !== account.notes;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api(base, { method: "PATCH", body: JSON.stringify({ label, kind, notes }) });
      toast.success("Saved");
      await onSaved();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    setDeleting(true);
    try {
      await api(base, { method: "DELETE" });
      toast.success(`@${account.handle} is no longer followed`);
      router.push("/dashboard/admin/social" as Route);
    } catch (err) {
      toast.error((err as Error).message);
      setDeleting(false);
    }
  }

  return (
    <Section title="Settings">
      <form onSubmit={save} className="max-w-3xl space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label className={FIELD_LABEL} htmlFor="set-label">
              Label
            </Label>
            <Input
              id="set-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={80}
            />
          </div>
          <div className="space-y-2">
            <Label className={FIELD_LABEL} htmlFor="set-kind">
              Whose account
            </Label>
            <Select value={kind} onValueChange={(v) => setKind(v as SocialAccountKind)}>
              <SelectTrigger id="set-kind">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["own", "competitor", "inspiration"] as const).map((k) => (
                  <SelectItem key={k} value={k}>
                    {KIND_LABEL[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-2">
          <Label className={FIELD_LABEL} htmlFor="set-notes">
            Notes
          </Label>
          <Textarea
            id="set-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What to watch on this account, what we learnt from it"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="outline" disabled={!dirty || saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="text-destructive"
            onClick={() => setConfirming(true)}
          >
            Stop following
          </Button>
        </div>
      </form>

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Stop following @{account.handle}?</DialogTitle>
            <DialogDescription>
              This deletes the {PLATFORM_LABEL[account.platform]} account from this page with its
              follower history and its posts. Metricool keeps its own data; the sign-up counts are
              not affected. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Keep it
            </Button>
            <Button variant="destructive" onClick={() => void remove()} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete with its history"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Section>
  );
}
