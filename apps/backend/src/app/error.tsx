"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/marketing/logo";

const LINK =
  "rounded-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

// Root segment error boundary: catches server/client render errors in the
// marketing, docs, blog, servers, use-cases, auth and onboarding trees and shows
// a branded fallback (dashboard has its own). Root-layout errors still fall
// through to global-error.tsx.
export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
        <Link
          href="/"
          aria-label="TwinMCP, home"
          className="inline-flex min-h-10 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Logo mark tagline={false} />
        </Link>
      </header>
      <main id="main-content" className="flex flex-1 items-center">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <AlertCircle className="h-8 w-8 text-destructive" aria-hidden />
          <h1 className="mt-6 max-w-[16ch] text-5xl leading-[1.02] text-foreground [overflow-wrap:break-word] md:text-6xl">
            Something went wrong
          </h1>
          <p className="mt-6 max-w-[52ch] text-lg text-muted-foreground md:text-xl">
            An unexpected error occurred. You can retry, or head back home; if it keeps happening,
            contact support.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button size="xl" className="w-full sm:w-auto" onClick={reset}>
              Try again
            </Button>
            <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
              <Link href="/">Go home</Link>
            </Button>
          </div>
        </div>
      </main>
      <footer className="border-t border-border">
        <ul className="mx-auto flex w-full max-w-6xl flex-wrap gap-x-6 gap-y-1 px-4 py-5 text-sm sm:px-6">
          <li>
            <Link href="/" className={LINK}>
              twinmcp.fr
            </Link>
          </li>
          <li>
            <a href="mailto:hello@twinmcp.fr" className={LINK}>
              hello@twinmcp.fr
            </a>
          </li>
        </ul>
      </footer>
    </div>
  );
}
