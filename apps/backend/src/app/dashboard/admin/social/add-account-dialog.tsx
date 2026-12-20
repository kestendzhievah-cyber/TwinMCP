"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import type {
  BrandOption,
  SocialAccountKind,
  SocialPlatform,
  SocialSource,
} from "@/lib/social/types";
import { KIND_LABEL, PLATFORM_LABEL, api } from "./social-shared";

const FIELD_LABEL = "text-sm font-medium text-foreground";

export function AddAccountDialog({ metricoolConfigured }: { metricoolConfigured: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [platform, setPlatform] = useState<SocialPlatform>("instagram");
  const [source, setSource] = useState<SocialSource>(metricoolConfigured ? "metricool" : "manual");
  const [brands, setBrands] = useState<BrandOption[] | null>(null);
  const [brandError, setBrandError] = useState("");
  const [blogId, setBlogId] = useState("");
  const [handle, setHandle] = useState("");
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<SocialAccountKind>("own");
  const [saving, setSaving] = useState(false);

  // Brands load once per opening, only when Metricool is the source.
  useEffect(() => {
    if (!open || source !== "metricool" || brands !== null) return;
    let live = true;
    api<{ brands: BrandOption[] }>("/api/v2/admin/social/metricool/brands")
      .then((r) => live && setBrands(r.brands))
      .catch((e: Error) => {
        if (!live) return;
        setBrands([]);
        setBrandError(e.message);
      });
    return () => {
      live = false;
    };
  }, [open, source, brands]);

  // Picking a brand (or switching platform) fills the handle Metricool knows.
  useEffect(() => {
    if (source !== "metricool") return;
    const b = brands?.find((x) => String(x.blogId) === blogId);
    const known = b?.[platform];
    if (known) setHandle(known);
  }, [blogId, platform, brands, source]);

  function reset() {
    setBlogId("");
    setHandle("");
    setLabel("");
    setKind("own");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const row = await api<{ id: string }>("/api/v2/admin/social", {
        method: "POST",
        body: JSON.stringify({
          platform,
          handle,
          label,
          kind,
          source,
          metricoolBlogId: source === "metricool" ? blogId : undefined,
        }),
      });
      if (source === "metricool") {
        // First pull right away, so the page opens on real numbers.
        await api("/api/v2/admin/social/sync", {
          method: "POST",
          body: JSON.stringify({ accountId: row.id }),
        }).catch((err: Error) => toast.error(`Added, but the first sync failed: ${err.message}`));
      }
      toast.success(`@${handle.replace(/^@/, "")} added`);
      setOpen(false);
      reset();
      router.push(`/dashboard/admin/social/${row.id}` as Route);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const brandsForPlatform = (brands ?? []).filter((b) => b[platform]);
  const canSubmit = handle.trim() !== "" && (source === "manual" || blogId !== "") && !saving;

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus />
        Add account
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form onSubmit={submit} className="space-y-5">
            <DialogHeader>
              <DialogTitle>Add an account</DialogTitle>
              <DialogDescription>
                One of ours, a competitor or an inspiration. A Metricool brand fills itself every
                morning; any other account is filled by hand from its page.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label className={FIELD_LABEL} htmlFor="social-platform">
                  Platform
                </Label>
                <Select value={platform} onValueChange={(v) => setPlatform(v as SocialPlatform)}>
                  <SelectTrigger id="social-platform">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(["instagram", "tiktok"] as const).map((p) => (
                      <SelectItem key={p} value={p}>
                        {PLATFORM_LABEL[p]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className={FIELD_LABEL} htmlFor="social-source">
                  Numbers from
                </Label>
                <Select
                  value={source}
                  onValueChange={(v) => setSource(v as SocialSource)}
                  disabled={!metricoolConfigured}
                >
                  <SelectTrigger id="social-source">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="metricool">Metricool</SelectItem>
                    <SelectItem value="manual">Entered by hand</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {source === "metricool" && (
              <div className="space-y-2">
                <Label className={FIELD_LABEL} htmlFor="social-brand">
                  Metricool brand
                </Label>
                {brands === null ? (
                  <p className="text-sm text-muted-foreground">Loading the brands…</p>
                ) : brandError ? (
                  <p role="alert" className="text-sm text-destructive">
                    {brandError}
                  </p>
                ) : brandsForPlatform.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No Metricool brand has a {PLATFORM_LABEL[platform]} account connected. Connect
                    it in Metricool first, or enter this account by hand.
                  </p>
                ) : (
                  <Select value={blogId} onValueChange={setBlogId}>
                    <SelectTrigger id="social-brand">
                      <SelectValue placeholder="Choose a brand" />
                    </SelectTrigger>
                    <SelectContent>
                      {brandsForPlatform.map((b) => (
                        <SelectItem key={b.blogId} value={String(b.blogId)}>
                          {b.label} (@{b[platform]})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label className={FIELD_LABEL} htmlFor="social-handle">
                  Username
                </Label>
                <Input
                  id="social-handle"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="twinmcp"
                  autoComplete="off"
                  spellCheck={false}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label className={FIELD_LABEL} htmlFor="social-label">
                  Label
                </Label>
                <Input
                  id="social-label"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="TwinMCP France"
                  maxLength={80}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className={FIELD_LABEL} htmlFor="social-kind">
                Whose account
              </Label>
              <Select value={kind} onValueChange={(v) => setKind(v as SocialAccountKind)}>
                <SelectTrigger id="social-kind" className="sm:w-56">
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

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!canSubmit}>
                {saving ? "Adding…" : "Add account"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
