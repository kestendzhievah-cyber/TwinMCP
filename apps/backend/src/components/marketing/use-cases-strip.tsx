import Link from "next/link";
import type { Route } from "next";
import { BarChart3, Globe, Package, Search, type LucideIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/locales";
import { SOLUTIONS_INDEX_PATHS, solutionForBundle, solutionPath } from "@/lib/solutions/data";

// What can run on TwinMCP, phrased as capabilities, never as customer claims.
// Each card links to the matching solution page (lib/solutions/data.ts, keyed
// by the MCP_BUNDLES id of lib/mcp-bundles.ts) or, when there is no page for
// it, to the catalogue / docs. The "Agent Toolkit" bundle is deliberately not
// featured: it contains `shell`, which waits for a first top-up.

type Card = { icon: LucideIcon; title: string; body: string; href: string; cta: string };

function href(bundleId: string, locale: Locale): string {
  const solution = solutionForBundle(bundleId);
  return solution ? solutionPath(solution, locale) : SOLUTIONS_INDEX_PATHS[locale];
}

function cards(locale: Locale): Card[] {
  if (locale === "fr") {
    return [
      {
        icon: Search,
        title: "Recherche",
        body: "Fetch, DuckDuckGo, Wikipedia et arXiv dans un seul serveur.",
        href: href("recherche", "fr"),
        cta: "Voir la solution",
      },
      {
        icon: BarChart3,
        title: "Données et graphiques",
        body: "Interrogez SQLite ou DuckDB et tracez le résultat depuis votre éditeur.",
        href: href("data", "fr"),
        cta: "Voir la solution",
      },
      {
        icon: Globe,
        title: "Web et médias",
        body: "Lisez pages, vidéos et documents comme contexte propre.",
        href: "/fr/serveurs",
        cta: "Voir le catalogue",
      },
      {
        icon: Package,
        title: "Votre propre serveur",
        body: "Publiez votre MCP npm ou PyPI après votre première recharge.",
        href: "/fr/docs",
        cta: "Lire la doc",
      },
    ];
  }
  return [
    {
      icon: Search,
      title: "Research",
      body: "Fetch, DuckDuckGo, Wikipedia and arXiv in one server.",
      href: href("recherche", "en"),
      cta: "See the solution",
    },
    {
      icon: BarChart3,
      title: "Data & charts",
      body: "Query SQLite or DuckDB and chart the result from your editor.",
      href: href("data", "en"),
      cta: "See the solution",
    },
    {
      icon: Globe,
      title: "Web & media",
      body: "Read pages, videos and documents as clean context.",
      href: "/servers",
      cta: "Browse the catalogue",
    },
    {
      icon: Package,
      title: "Your own server",
      body: "Publish your npm or PyPI MCP after your first top-up.",
      href: "/docs",
      cta: "Read the docs",
    },
  ];
}

const COPY: Record<Locale, { eyebrow: string; title: string }> = {
  en: { eyebrow: "Use cases", title: "What teams run on TwinMCP" },
  fr: { eyebrow: "Cas d’usage", title: "Ce que vous pouvez héberger" },
};

// Four capabilities across the container on the white surface, each under a
// top hairline: a small inline icon with the title, one line, the link.
export function UseCasesStrip({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  return (
    <section
      id="use-cases"
      aria-labelledby="use-cases-title"
      className="scroll-mt-20 border-y border-border bg-card py-24 md:py-32"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2
          id="use-cases-title"
          className="max-w-[18ch] text-4xl leading-[1.05] text-foreground md:text-5xl"
        >
          {t.title}
        </h2>
        <ul className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {cards(locale).map(({ icon: Icon, title, body, href: to, cta }) => (
            <li key={title} className="flex min-w-0 flex-col gap-3 border-t border-input pt-6">
              <h3 className="flex items-center gap-2.5 text-2xl leading-snug text-foreground">
                <Icon aria-hidden className="h-5 w-5 shrink-0 text-brand" />
                {title}
              </h3>
              <p className="flex-1 text-base leading-relaxed text-muted-foreground">{body}</p>
              <Link
                href={to as Route}
                aria-label={`${cta}: ${title}`}
                className="self-start rounded-sm text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              >
                {cta}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
