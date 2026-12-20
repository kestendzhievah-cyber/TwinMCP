"use client";

import { useEffect, useState, useRef } from "react";
import { AlertCircle, ArrowRight, Check, Loader2, Server } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { walletFacts } from "@/components/pricing/wallet-copy";
import { cn } from "@/lib/utils";

// The small box's MCP allowance, from the plan rules (lib/plan-features.ts).
const W = walletFacts("en");

const PROVISIONING_TIMEOUT_MS = 30_000;
const POLL_INTERVAL_MS = 1_500;

// "stuck" = still provisioning past the timeout (slow, not broken);
// "failed" = the server reported status "error" and will not come up on its own.
type Phase = "form" | "provisioning" | "ready" | "stuck" | "failed";

interface ExistingServer {
  id: string;
  name: string;
  slug: string;
  endpointUrl: string | null;
  status?: string;
}

interface StepServerProps {
  existingServer: ExistingServer | null;
  onReady: (server: { id: string; name: string; slug: string; endpointUrl: string | null }) => void;
  onBack: () => void;
}

/** The phase a polled server status moves the screen to (null = keep polling). */
export function phaseForStatus(status: string): "ready" | "failed" | null {
  if (status === "running") return "ready";
  if (status === "error") return "failed";
  return null;
}

/** The first phase: a server left in "error" opens on the retry screen. */
export function initialPhase(existingServer: Pick<ExistingServer, "status"> | null): Phase {
  if (!existingServer) return "form";
  return existingServer.status === "error" ? "failed" : "ready";
}

function useElapsedTime(startTime: number | null) {
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (startTime === null) {
      setElapsed(0);
      return;
    }
    const update = () => setElapsed(Date.now() - startTime);
    update();
    intervalRef.current = setInterval(update, 500);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [startTime]);

  return elapsed;
}

export function StepServer({ existingServer, onReady, onBack }: StepServerProps) {
  const [name, setName] = useState(existingServer?.name ?? "my-mcp");
  const [phase, setPhase] = useState<Phase>(() => initialPhase(existingServer));
  const [error, setError] = useState("");
  const [retrying, setRetrying] = useState(false);
  const [serverId, setServerId] = useState<string | null>(existingServer?.id ?? null);
  const [serverSlug, setServerSlug] = useState<string | null>(existingServer?.slug ?? null);
  const [startTime, setStartTime] = useState<number | null>(null);
  // Called unconditionally (rules of hooks): calling it only inside the
  // provisioning branch changed the hook count when the form submitted, and
  // React threw "Rendered more hooks than during the previous render".
  const elapsed = useElapsedTime(startTime);

  // Polling for provisioning status.
  useEffect(() => {
    if (phase !== "provisioning" || !serverId) return;

    const start = Date.now();
    let cancelled = false;

    async function poll() {
      try {
        const res = await fetch(`/api/v2/servers/${serverId}/health`);
        if (!res.ok) throw new Error("health failed");
        const data = (await res.json()) as { status: string; endpointUrl: string | null };
        if (cancelled) return;

        const next = phaseForStatus(data.status);
        if (next === "ready") {
          setPhase("ready");
          onReady({ id: serverId!, name, slug: serverSlug ?? "", endpointUrl: data.endpointUrl });
          return;
        }
        if (next === "failed") {
          // A failed provision never recovers by itself: stop polling and
          // offer a retry instead of a progress screen that spins forever.
          setPhase("failed");
          return;
        }

        if (Date.now() - start > PROVISIONING_TIMEOUT_MS) {
          // Still provisioning after 30s — Upstash Box can be slow, allow user to proceed.
          setPhase("stuck");
          return;
        }

        setTimeout(poll, POLL_INTERVAL_MS);
      } catch (err) {
        if (cancelled) return;
        console.error("[onboarding poll]", err);
        if (Date.now() - start > PROVISIONING_TIMEOUT_MS) {
          setPhase("stuck");
          return;
        }
        setTimeout(poll, POLL_INTERVAL_MS);
      }
    }

    void poll();
    return () => {
      cancelled = true;
    };
  }, [phase, serverId, serverSlug, name, onReady]);

  async function handleCreate() {
    setError("");
    setPhase("provisioning");
    setStartTime(Date.now());
    try {
      const res = await fetch("/api/v2/servers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        setError(data.message ?? "Failed to create server");
        setPhase("form");
        return;
      }
      const data = (await res.json()) as { id: string; slug: string };
      setServerId(data.id);
      setServerSlug(data.slug);
    } catch (err) {
      console.error("[onboarding create server]", err);
      setError("Network error — check your connection and retry.");
      setPhase("form");
    }
  }

  // Retry a failed server: POST /start re-provisions a server in "error".
  // Polling starts only once the request succeeds, so it cannot read the old
  // "error" status before the server is back to "provisioning".
  async function handleRetry() {
    if (!serverId) return;
    setError("");
    setRetrying(true);
    try {
      const res = await fetch(`/api/v2/servers/${serverId}/start`, { method: "POST" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        setError(data.message ?? "The retry failed. Try again in a moment.");
        return;
      }
      setStartTime(Date.now());
      setPhase("provisioning");
    } catch (err) {
      console.error("[onboarding retry server]", err);
      setError("Network error — check your connection and retry.");
    } finally {
      setRetrying(false);
    }
  }

  if (phase === "failed") {
    return (
      <div className="space-y-8">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Your server didn&apos;t start.
          </h2>
          <p className="mt-2 text-base text-muted-foreground">
            Provisioning failed on our side, so{" "}
            <span className="font-mono text-foreground">{name}</span> has no runtime yet. Try again;
            if it keeps failing, contact support.
          </p>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
          <span
            aria-hidden
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-card text-destructive shadow-sm"
          >
            <AlertCircle className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1 truncate font-mono text-sm text-foreground">{name}</span>
          <Badge variant="destructive">error</Badge>
        </div>

        {error && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        )}

        <div className="flex items-center justify-between border-t border-border pt-6">
          <Button variant="ghost" onClick={onBack} disabled={retrying}>
            Back
          </Button>
          <Button size="lg" onClick={handleRetry} disabled={retrying || !serverId}>
            {retrying ? <Loader2 aria-hidden className="animate-spin" /> : null}
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (phase === "ready" && existingServer) {
    return (
      <div className="space-y-8">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            You already have a server.
          </h2>
          <p className="mt-2 text-base text-muted-foreground">
            We&apos;ll continue the rest of the onboarding with{" "}
            <span className="font-mono text-foreground">{existingServer.name}</span>.
          </p>
        </div>
        {/* The server as one row: icon, mono name, status badge. */}
        <div className="flex items-center gap-4 rounded-xl border border-border bg-surface-alt p-4">
          <span
            aria-hidden
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-card text-brand shadow-sm"
          >
            <Server className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1 truncate font-mono text-sm text-foreground">
            {existingServer.name}
          </span>
          {existingServer.status === "provisioning" ? (
            <Badge variant="warning">provisioning</Badge>
          ) : (
            <Badge variant="success">running</Badge>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-border pt-6">
          <Button variant="ghost" onClick={onBack}>
            Back
          </Button>
          <Button size="lg" onClick={() => onReady(existingServer)}>
            Continue
            <ArrowRight aria-hidden />
          </Button>
        </div>
      </div>
    );
  }

  if (phase === "provisioning" || phase === "stuck") {
    const progress = Math.min((elapsed / PROVISIONING_TIMEOUT_MS) * 100, 95);
    const steps = [
      { label: "Allocating micro-VM", done: elapsed > 2000 },
      { label: "Installing TwinMCP Docs MCP", done: elapsed > 8000 },
      { label: "Assigning endpoint", done: elapsed > 15000 },
      // This screen only renders before the server is ready.
      { label: "Health checks passing", done: false },
    ];

    return (
      <div className="space-y-8">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {phase === "stuck" ? "Still provisioning…" : "Spinning up your runtime…"}
          </h2>
          <p className="mt-2 text-base text-muted-foreground">
            {phase === "stuck"
              ? "Upstash Box is taking longer than usual. You can move on — your server will keep provisioning in the background."
              : "This usually takes 15-30 seconds. You’ll see each step complete below."}
          </p>
        </div>

        {/* Animated progress steps */}
        <div className="space-y-3" role="status" aria-live="polite">
          {steps.map((step, i) => (
            <div
              key={step.label}
              className={cn(
                "flex items-center gap-3 rounded-xl border bg-card p-4 transition-all",
                step.done
                  ? "border-success/30 bg-success/5"
                  : i === steps.findIndex((s) => !s.done)
                    ? "border-brand/30 bg-brand/5 animate-pulse"
                    : "border-border"
              )}
            >
              <div
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-medium",
                  step.done
                    ? "bg-success text-success-foreground"
                    : i === steps.findIndex((s) => !s.done)
                      ? "bg-brand text-brand-foreground animate-spin"
                      : "bg-secondary text-muted-foreground"
                )}
              >
                {step.done ? (
                  <Check className="h-4 w-4" aria-hidden />
                ) : i === steps.findIndex((s) => !s.done) ? (
                  <Loader2 className="h-4 w-4" aria-hidden />
                ) : (
                  <span aria-hidden>{i + 1}</span>
                )}
              </div>
              <span
                className={cn(
                  "font-medium",
                  step.done ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {step.label}
              </span>
              {step.done && (
                <span className="ml-auto text-xs text-success font-mono tabular-nums">✓ Done</span>
              )}
            </div>
          ))}

          {/* Overall progress bar */}
          <div className="mt-4 h-2 w-full rounded-full bg-secondary overflow-hidden">
            <div
              className="h-full rounded-full bg-brand transition-all duration-500"
              style={{ width: `${progress}%` }}
              role="progressbar"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Provisioning progress"
            />
          </div>

          <p className="text-center text-xs text-muted-foreground font-mono tabular-nums">
            {phase === "stuck"
              ? "Taking longer than expected…"
              : `~${Math.max(0, Math.ceil((PROVISIONING_TIMEOUT_MS - elapsed) / 1000))}s remaining`}
          </p>
        </div>

        {error && (
          <p className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        )}

        {serverId && (
          <div className="flex justify-end border-t border-border pt-6">
            <Button
              size="lg"
              className="h-auto min-h-12 whitespace-normal py-2 text-center"
              variant={phase === "stuck" ? "default" : "ghost"}
              onClick={() =>
                onReady({ id: serverId, name, slug: serverSlug ?? "", endpointUrl: null })
              }
            >
              {phase === "stuck" ? "Continue anyway" : "Continue in the background"}
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Name your first server.
        </h2>
        <p className="mt-2 text-base text-muted-foreground">
          One free server. You can rename it later. Provisioning takes about 15 seconds; each MCP
          you add then installs in about a minute.
        </p>
      </div>

      {/* The box size: small, the size every new server starts on. Shown as
          the selected option; larger boxes come with a funded account. */}
      <div>
        <p className="mb-2 text-sm font-medium">Box size</p>
        <div className="flex items-center gap-3 rounded-xl border border-brand bg-brand/5 p-4 ring-1 ring-brand">
          <span
            aria-hidden
            className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-brand-foreground"
          >
            <Check className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Small</p>
            <p className="text-xs text-muted-foreground tabular-nums">
              Runs up to {W.smallMcps} MCPs at once. Medium and large boxes are available on a
              funded account.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="server-name">Server name</Label>
        <Input
          id="server-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="my-mcp"
          maxLength={80}
          autoFocus
        />
        <p className="text-xs text-muted-foreground">
          Used to derive a slug like <code className="font-mono">my-mcp</code>.
        </p>
      </div>

      {error && (
        <p className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      <div className="flex items-center justify-between border-t border-border pt-6">
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button size="lg" onClick={handleCreate} disabled={!name.trim()}>
          Create server
          <ArrowRight aria-hidden />
        </Button>
      </div>
    </div>
  );
}
