import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/marketing/logo";

export const metadata = {
  title: "Page not found, TwinMCP",
  robots: { index: false, follow: true },
};

const LINK =
  "rounded-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

// Global 404: the branded fallback for any unmatched route. No card: the
// logo on top, the head and its two ways out on the page itself, and the
// address line on a hairline at the bottom.
export default function NotFound() {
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
          <h1 className="max-w-[16ch] text-5xl leading-[1.02] text-foreground [overflow-wrap:break-word] md:text-6xl">
            This page doesn’t exist
          </h1>
          <p className="mt-6 max-w-[48ch] text-lg text-muted-foreground md:text-xl">
            The page you’re looking for may have moved or never existed.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="xl" className="w-full sm:w-auto">
              <Link href="/">Back home</Link>
            </Button>
            <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
              <Link href="/docs">Read the docs</Link>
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
