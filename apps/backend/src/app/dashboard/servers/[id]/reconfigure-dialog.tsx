"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, useRef } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { SecretField } from "@/components/vault/secret-field";
import { parseSecretRef } from "@/lib/vault/refs";

interface SchemaField {
  type: "string" | "number" | "boolean";
  required?: boolean;
  description?: string;
  secret?: boolean;
}

interface FetchedConfig {
  mcpName: string;
  mcpDescription: string;
  configSchema: { properties: Record<string, SchemaField> };
  config: Record<string, string | number | boolean | null>;
}

export function ReconfigureDialog({
  open,
  onOpenChange,
  serverId,
  userServerId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serverId: string;
  userServerId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [data, setData] = useState<FetchedConfig | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});

  // Parents pass an inline onOpenChange: read it through a ref so a parent
  // re-render does not refetch and wipe what the user is typing.
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setData(null);
    fetch(`/api/v2/servers/${serverId}/mcps/${userServerId}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d: FetchedConfig) => {
        if (cancelled) return;
        setData(d);
        const initial: Record<string, string> = {};
        for (const [k, def] of Object.entries(d.configSchema.properties ?? {})) {
          if (def.secret) {
            // Never prefill a secret value; a vault reference ({{secret:NAME}},
            // not a secret itself) comes back as-is so the field opens on it.
            const v = d.config[k];
            initial[k] = parseSecretRef(v) ? String(v) : "";
          } else {
            const v = d.config[k];
            initial[k] = v === null || v === undefined ? "" : String(v);
          }
        }
        setValues(initial);
      })
      .catch((err) => {
        toast.error(`Failed to load config: ${err.message}`);
        onOpenChangeRef.current(false);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, serverId, userServerId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!data) return;
    setSubmitting(true);

    const fields = Object.entries(data.configSchema.properties ?? {});
    const patch: Record<string, string | number | boolean> = {};
    for (const [k, def] of fields) {
      const raw = values[k];
      if (raw === undefined || raw === "") continue; // skip → keep existing
      if (def.secret && raw === data.config[k]) continue; // same vault reference
      if (def.type === "number") patch[k] = Number(raw);
      else if (def.type === "boolean") patch[k] = raw === "true";
      else patch[k] = raw;
    }

    const res = await fetch(`/api/v2/servers/${serverId}/mcps/${userServerId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ config: patch }),
    });
    setSubmitting(false);
    if (res.ok) {
      toast.success("Configuration updated");
      onOpenChange(false);
      router.refresh();
    } else {
      const err = await res.json().catch(() => ({}));
      toast.error(err.message ?? "Failed to update");
    }
  }

  const fields = data ? Object.entries(data.configSchema.properties ?? {}) : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Configure {data?.mcpName ?? "MCP"}</DialogTitle>
          <DialogDescription>
            Update environment variables for this installation. Secret fields are kept unless you
            re-enter them.
          </DialogDescription>
        </DialogHeader>

        {loading || !data ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : fields.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-border px-6 py-8 text-center">
            <p className="text-sm text-muted-foreground">This MCP has no configuration options.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {fields.map(([key, def]) => {
              const isSecret = !!def.secret;
              const hasExisting = data.config[key] !== undefined && data.config[key] !== null;
              return (
                <div key={key} className="space-y-2">
                  {/* Config keys are code: mono. */}
                  <Label htmlFor={key} className="font-mono">
                    {key}
                    {def.required && <span className="ml-1 text-destructive">*</span>}
                    {isSecret && hasExisting && (
                      <span className="ml-2 font-sans text-xs font-normal text-muted-foreground">
                        (currently set — leave empty to keep)
                      </span>
                    )}
                  </Label>
                  {def.type === "boolean" ? (
                    <Select
                      value={values[key] ?? ""}
                      onValueChange={(v) => setValues((vs) => ({ ...vs, [key]: v }))}
                    >
                      <SelectTrigger id={key}>
                        <SelectValue placeholder={hasExisting ? "Keep current" : "Select…"} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="true">true</SelectItem>
                        <SelectItem value="false">false</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : isSecret ? (
                    <SecretField
                      id={key}
                      value={values[key] ?? ""}
                      onChange={(v) => setValues((vs) => ({ ...vs, [key]: v }))}
                      suggestedName={key}
                      keepExistingHint={hasExisting}
                      placeholder={hasExisting ? "••••••••" : (def.description ?? "")}
                    />
                  ) : (
                    <Input
                      id={key}
                      type={def.type === "number" ? "number" : "text"}
                      value={values[key] ?? ""}
                      onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                      placeholder={isSecret && hasExisting ? "••••••••" : (def.description ?? "")}
                    />
                  )}
                  {def.description && !isSecret && (
                    <p className="text-xs text-muted-foreground">{def.description}</p>
                  )}
                </div>
              );
            })}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
