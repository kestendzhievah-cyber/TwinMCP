"use client";

import { useId, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PLATFORMS, bioLink, customCodeError } from "@/lib/affiliates/program";

async function post(url: string, body: object): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) return true;
    const data = (await res.json().catch(() => ({}))) as { message?: string };
    toast.error(data.message ?? "Something went wrong. Try again.");
  } catch {
    toast.error("Network error. Try again.");
  }
  return false;
}

export function JoinForm({ rulesHref }: { rulesHref: string }) {
  const router = useRouter();
  const id = useId();
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        if (await post("/api/v2/affiliates", { acceptTerms: accepted })) router.refresh();
        setBusy(false);
      }}
    >
      <div className="flex items-start gap-3">
        <input
          id={id}
          type="checkbox"
          required
          checked={accepted}
          onChange={(e) => setAccepted(e.target.checked)}
          className="mt-0.5 size-4 accent-brand"
        />
        <Label htmlFor={id} className="leading-relaxed">
          I accept the{" "}
          <Link
            href={rulesHref as Route}
            target="_blank"
            className="text-brand underline underline-offset-4"
          >
            programme rules
          </Link>
        </Label>
      </div>
      <Button type="submit" disabled={!accepted || busy}>
        {busy ? "Creating…" : "Get my link"}
      </Button>
    </form>
  );
}

function CopyRow({ label, url }: { label: string; url: string }) {
  const id = useId();
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          readOnly
          value={url.replace(/^https?:\/\//, "")}
          onFocus={(e) => e.target.select()}
        />
        <Button
          type="button"
          variant="outline"
          aria-label={`Copy: ${label}`}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              toast.success("Link copied");
            } catch {
              toast.error("Copy failed. Select the link and copy it.");
            }
          }}
        >
          Copy
        </Button>
      </div>
    </div>
  );
}

/** One link per platform, so the affiliate sees which one brings clients. */
export function BioLinks({ origin, code }: { origin: string; code: string }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {PLATFORMS.map((p) => (
          <CopyRow
            key={p.id}
            label={p.id === "site" ? "Website or newsletter" : p.label}
            url={bioLink(origin, code, p.id)}
          />
        ))}
        <CopyRow label="Anywhere else" url={bioLink(origin, code)} />
      </div>
      <p className="text-sm text-muted-foreground">
        In a video, say your code: <strong className="text-foreground">{code}</strong>. People can
        type it when they sign up, even without the link.
      </p>
    </div>
  );
}

export function ChooseCode() {
  const router = useRouter();
  const id = useId();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const problem = code ? customCodeError(code) : null;
  return (
    <form
      className="space-y-2 border-t border-border pt-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        if (await post("/api/v2/affiliates/code", { code })) {
          toast.success("Your code is ready");
          router.refresh();
        }
        setBusy(false);
      }}
    >
      <Label htmlFor={id}>Choose a code people can remember</Label>
      <div className="flex max-w-md gap-2">
        <Input
          id={id}
          value={code}
          placeholder="your-name"
          maxLength={20}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={`${id}-help`}
          onChange={(e) => setCode(e.target.value.trim().toLowerCase())}
        />
        <Button type="submit" variant="outline" disabled={busy || !code || problem !== null}>
          {busy ? "Saving…" : "Save"}
        </Button>
      </div>
      <p id={`${id}-help`} aria-live="polite" className="text-sm text-muted-foreground">
        {problem ?? "You can choose it once. Links you already shared keep working."}
      </p>
    </form>
  );
}

export function PayoutButton({
  amount,
  disabled,
  minimum,
}: {
  amount: string;
  disabled: boolean;
  minimum: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button
        disabled={disabled || busy}
        onClick={async () => {
          setBusy(true);
          if (await post("/api/v2/affiliates/payouts", {})) {
            toast.success("Payout requested");
            router.refresh();
          }
          setBusy(false);
        }}
      >
        {disabled ? "Request a payout" : `Request ${amount}`}
      </Button>
      {disabled && (
        <p className="text-sm text-muted-foreground">Payouts start at {minimum} available.</p>
      )}
    </div>
  );
}
