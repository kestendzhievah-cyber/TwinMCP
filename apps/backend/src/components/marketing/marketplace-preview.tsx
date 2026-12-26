import Link from "next/link";
import type { Route } from "next";
import { BrandLogo, hasBrandLogo } from "@/components/brand/brand-logo";
import type { Locale } from "@/lib/i18n/locales";
import { CATEGORY_ORDER, SERVERS, categoryLabel, getServerBySlug } from "@/lib/servers/catalog";
import { CATALOG_ROUNDED } from "@/lib/servers/catalog-size";
import { CatalogSearch, type CatalogRow } from "./catalog-search";

// A wall of well-known catalogue MCPs, each tile a link to the MCP's page. Read
// from the public catalogue (lib/servers/catalog.ts, built from the seed:
// retired and internal slugs are already out), so a slug that leaves the
// catalogue, or has no mark, drops from the wall. No database read on the home
// page. The first PHONE_TILES are the ones a phone shows.
export const WALL = [
  "notion",
  "stripe",
  "postgres",
  "figma",
  "linear",
  "hubspot",
  "supabase",
  "airtable",
  "sentry",
  "gitlab",
  "mongodb",
  "gmail",
  "odoo",
  "discord",
  "vercel",
  "cloudflare",
  "google-drive",
  "google-sheets",
  "redis",
  "mysql",
  "snowflake",
  "elasticsearch",
  "grafana",
  "datadog",
  "posthog",
  "kubernetes",
  "asana",
  "trello",
  "todoist",
  "clickup",
  "calendly",
  "zendesk",
  "intercom",
  "telegram",
  "webflow",
  "xero",
  "deepl",
  "perplexity",
  "brave-search",
  "neon",
  "netlify",
  "angular",
  "minio",
] as const;

const TILES = 40;
const PHONE_TILES = 20;

const COPY = {
  en: {
    title: `${CATALOG_ROUNDED}+ MCPs, ready to run`,
    description:
      "Databases, shops, project tools, docs, search. Look yours up, then add it to your server in a click.",
    more: (n: number) => `Browse all ${n} MCPs`,
    wall: "Some of the MCPs in the catalogue",
    base: "/servers",
    search: {
      label: "Search the catalogue",
      placeholder: "Search: Notion, Shopify, Postgres…",
      none: "Not in the catalogue yet.",
      noneHint: "After your first top-up, you can host any npm or PyPI MCP.",
      count: "{n} results",
    },
  },
  fr: {
    title: `Plus de ${CATALOG_ROUNDED} MCP prêts à l’emploi`,
    description:
      "Bases de données, boutiques, outils projet, docs, recherche. Cherchez le vôtre, puis ajoutez-le à votre serveur en un clic.",
    more: (n: number) => `Voir les ${n} MCP`,
    wall: "Quelques MCP du catalogue",
    base: "/fr/serveurs",
    search: {
      label: "Rechercher dans le catalogue",
      placeholder: "Notion, Shopify, Postgres…",
      none: "Pas encore au catalogue.",
      noneHint: "Après votre première recharge, vous pouvez héberger tout MCP npm ou PyPI.",
      count: "{n} résultats",
    },
  },
} as const;

/** The published MCPs the wall shows, in order. */
export function wallServers() {
  return WALL.map((slug) => getServerBySlug(slug))
    .filter((s): s is NonNullable<typeof s> => s !== undefined && hasBrandLogo(s.slug))
    .slice(0, TILES);
}

// The one navy band of the page (the ink of the code panels): white tiles on
// it, so every mark keeps its own colours, and no rose button (contrast). In
// dark mode the ink token turns light, so the band takes the strong surface.
export function MarketplacePreview({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  const rows: CatalogRow[] = SERVERS.map((s) => [
    s.slug,
    s.name,
    CATEGORY_ORDER.indexOf(s.categoryKey),
  ]);

  return (
    <section
      id="marketplace"
      aria-labelledby="marketplace-title"
      className="scroll-mt-20 bg-foreground py-20 text-background dark:bg-surface-band dark:text-foreground md:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-x-10">
          <div className="lg:col-span-6">
            <h2 id="marketplace-title" className="max-w-[14ch] text-4xl leading-[1.05] md:text-5xl">
              {t.title}
            </h2>
            <p className="mt-5 max-w-[44ch] text-lg leading-relaxed text-background/80 dark:text-muted-foreground">
              {t.description}
            </p>
          </div>
          <div className="flex flex-col gap-5 lg:col-span-6 lg:pt-2">
            <CatalogSearch
              rows={rows}
              categories={CATEGORY_ORDER.map((key) => categoryLabel(key, locale))}
              base={t.base}
              copy={t.search}
            />
            <Link
              href={t.base as Route}
              data-cta-location="marketplace_catalog"
              className="self-start rounded-sm text-base font-medium underline underline-offset-4 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background focus-visible:ring-offset-2 focus-visible:ring-offset-foreground dark:focus-visible:ring-ring"
            >
              {t.more(SERVERS.length)}
            </Link>
          </div>
        </div>

        <ul
          aria-label={t.wall}
          className="mt-12 grid grid-cols-5 gap-2.5 sm:grid-cols-8 sm:gap-3 lg:grid-cols-10"
        >
          {wallServers().map((s, i) => (
            <li key={s.slug} className={i >= PHONE_TILES ? "max-sm:hidden" : undefined}>
              <Link
                href={`${t.base}/${s.slug}` as Route}
                prefetch={false}
                title={s.name}
                aria-label={s.name}
                data-cta-location="marketplace_wall"
                className="grid aspect-square place-items-center rounded-xl bg-card text-foreground transition-transform duration-200 ease-out hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background focus-visible:ring-offset-2 focus-visible:ring-offset-foreground motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:focus-visible:ring-ring"
              >
                <BrandLogo slug={s.slug} size={32} decorative className="h-7 w-7 md:h-8 md:w-8" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
