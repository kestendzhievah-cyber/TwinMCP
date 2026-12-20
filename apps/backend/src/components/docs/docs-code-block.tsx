"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/locales";

// Code block for the docs (same family as marketing/code-snippet.tsx: mono on
// the quiet light-blue fill, a rounded frame, a rounded copy button), with the
// copy feedback in the page's language.

const COPY = {
  en: {
    copy: "Copy code",
    copied: "Copied to clipboard",
    failed: "Could not copy. Select the text and copy manually.",
  },
  fr: {
    copy: "Copier le code",
    copied: "Copié dans le presse-papiers",
    failed: "Copie impossible. Sélectionnez le texte et copiez-le à la main.",
  },
} as const satisfies Record<Locale, Record<string, string>>;

interface DocsCodeBlockProps {
  code: string;
  language: string;
  locale?: Locale;
  className?: string;
}

export function DocsCodeBlock({ code, language, locale = "en", className }: DocsCodeBlockProps) {
  const t = COPY[locale];
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success(t.copied);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error(t.failed);
    }
  }

  return (
    <div className={cn("relative rounded-lg bg-foreground", className)}>
      <span className="pointer-events-none absolute left-5 top-3.5 z-10 font-mono text-sm text-background/60">
        {language}
      </span>
      <pre className="scroll-fade-x overflow-x-auto px-5 pb-5 pt-12 text-sm leading-relaxed">
        <code className="!bg-transparent !p-0 font-mono !text-background">{code}</code>
      </pre>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={t.copy}
        title={t.copy}
        className={cn(
          "absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-md border border-background/20 text-background/70 transition-colors hover:border-background/40 hover:text-background active:bg-background/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-foreground",
          copied && "border-background/40 text-background"
        )}
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      </button>
    </div>
  );
}
