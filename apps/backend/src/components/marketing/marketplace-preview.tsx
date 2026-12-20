import Link from "next/link";
import type { Route } from "next";
import { BrandLogo } from "@/components/brand/brand-logo";
import type { Locale } from "@/lib/i18n/locales";
import { SERVERS, categoryLabel, getServerBySlug } from "@/lib/servers/catalog";

// An index of well-known catalogue MCPs. Read from the public catalogue
// (lib/servers/catalog.ts, built from the seed: retired and internal slugs are
// already out), so a slug that leaves the catalogue drops from the grid and the
// "+N more" tile follows the real count (catalogue size − logos shown). No
// database read on the home page. Brave Search is the spare: it fills the grid
// if an earlier slug ever leaves the catalogue.
const FEATURED = [
  "notion",
  "linear",
  "stripe",
  "sentry",
  "postgres",
  "supabase",
  "mongodb",
  "redis",
  "figma",
  "gitlab",
  "hubspot",
  "brave-search",
] as const;

/** Index rows, the "+N more" link included: ten named rows fill two columns. */
const TILES = 13;

const COPY = {
  en: {
    eyebrow: "Catalogue",
    title: "70+ MCPs, ready to run",
    description:
      "Databases, docs, project tools, search and more. Add one to your server in a click.",
    more: (n: number) => `+${n} more`,
    moreLabel: (n: number) => `Browse the full catalogue (${n} more MCPs)`,
    base: "/servers",
  },
  fr: {
    eyebrow: "Catalogue",
    title: "Plus de 70 MCP prêts à l’emploi",
    description:
      "Bases de données, docs, outils projet, recherche… Ajoutez-en un à votre serveur en un clic.",
    more: (n: number) => `+${n} autres`,
    moreLabel: (n: number) => `Voir tout le catalogue (${n} autres MCP)`,
    base: "/fr/serveurs",
  },
} as const;

// The catalogue as an index: the head, its line and the link to the rest on
// the left, eleven well-known MCPs on the right in two columns of rows (logo,
// name, category), each row a link to the MCP's page.
export function MarketplacePreview({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  // TILES − 1 named rows plus the "+N more" link, which follows the real count.
  const shown = FEATURED.map((slug) => getServerBySlug(slug))
    .filter((s): s is NonNullable<typeof s> => s !== undefined)
    .slice(0, TILES - 1);
  const more = Math.max(0, SERVERS.length - shown.length);

  return (
    <section
      id="marketplace"
      aria-labelledby="marketplace-title"
      className="scroll-mt-20 bg-background py-24 md:py-32"
    >
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-x-10">
        <div className="flex flex-col gap-6 lg:col-span-4">
          <h2
            id="marketplace-title"
            className="max-w-[12ch] text-4xl leading-[1.05] text-foreground md:text-5xl"
          >
            {t.title}
          </h2>
          <p className="max-w-[34ch] text-lg leading-relaxed text-muted-foreground">
            {t.description}
          </p>
          <Link
            href={t.base as Route}
            data-cta-location="marketplace_catalog"
            aria-label={t.moreLabel(more)}
            className="self-start rounded-sm text-base font-medium text-brand underline underline-offset-4 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {t.more(more)}
          </Link>
        </div>

        <ul className="grid border-t border-border sm:grid-cols-2 sm:gap-x-10 lg:col-span-8">
          {shown.map((s) => (
            <li key={s.slug} className="border-b border-border">
              <Link
                href={`${t.base}/${s.slug}` as Route}
                className="group flex min-h-16 items-center gap-4 rounded-sm py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <BrandLogo slug={s.slug} size={24} decorative className="shrink-0" />
                <span className="min-w-0 flex-1 truncate text-base font-medium text-foreground group-hover:text-brand">
                  {s.name}
                </span>
                <span className="shrink-0 text-sm text-muted-foreground">
                  {categoryLabel(s.categoryKey, locale)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
