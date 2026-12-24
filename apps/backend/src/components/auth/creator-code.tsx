"use client";

import { useEffect, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AUTH_QUIET_ACTION } from "@/components/auth/auth-ui";
import { parseRef } from "@/lib/affiliates/program";
import type { Locale } from "@/lib/i18n/locales";

const COPY = {
  en: {
    open: "I have a creator code",
    label: "Creator code (optional)",
    ok: "Code recognised. The creator earns a commission on your payments; your price does not change.",
    unknown: "We do not know this code. You can still create your account.",
  },
  fr: {
    open: "J’ai un code créateur",
    label: "Code créateur (facultatif)",
    ok: "Code reconnu. Le créateur touche une commission sur vos paiements ; votre prix ne change pas.",
    unknown: "Ce code n’existe pas. Vous pouvez quand même créer votre compte.",
  },
} as const;

type Check = "idle" | "ok" | "unknown";

/**
 * The code of the affiliate who sent the visitor: filled in from ?ref=, or typed
 * by someone who heard it in a video or came back later without the link. That
 * is what keeps a referral without a cookie. It never blocks the sign-up.
 */
export function CreatorCode({
  locale,
  value,
  onChange,
}: {
  locale: Locale;
  value: string;
  onChange: (value: string) => void;
}) {
  const t = COPY[locale];
  const id = useId();
  const [open, setOpen] = useState(false);
  const [check, setCheck] = useState<Check>("idle");

  useEffect(() => {
    setCheck("idle");
    if (!value.trim()) return;
    if (!parseRef(value)) {
      // Too short while typing: say so only once the visitor pauses.
      const timer = setTimeout(() => setCheck("unknown"), 800);
      return () => clearTimeout(timer);
    }
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/affiliates/check?code=${encodeURIComponent(value.trim())}`, {
          signal: abort.signal,
        });
        if (!res.ok) return;
        const { valid } = (await res.json()) as { valid: boolean };
        setCheck(valid ? "ok" : "unknown");
      } catch {
        // Offline or cancelled: the server checks the code again after sign-up.
      }
    }, 400);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [value]);

  if (!open && !value) {
    return (
      <button type="button" className={AUTH_QUIET_ACTION} onClick={() => setOpen(true)}>
        {t.open}
      </button>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{t.label}</Label>
      <Input
        id={id}
        value={value}
        maxLength={32}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        aria-describedby={`${id}-state`}
        onChange={(e) => {
          setOpen(true);
          onChange(e.target.value);
        }}
      />
      <p
        id={`${id}-state`}
        aria-live="polite"
        className="text-xs text-muted-foreground empty:hidden"
      >
        {check === "ok" ? t.ok : check === "unknown" ? t.unknown : ""}
      </p>
    </div>
  );
}
