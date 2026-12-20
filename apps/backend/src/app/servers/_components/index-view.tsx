import type { Route } from "next";
import Link from "next/link";
import type { Locale } from "@/lib/i18n/locales";
import { MATRIX_CLIENTS } from "@/lib/mcp/client-config";
import {
  SERVERS,
  categoryLabel,
  getServersByCategory,
  localizedDescription,
  type ServerEntry,
} from "@/lib/servers/catalog";
import { serverPath, serversIndexPath } from "@/lib/seo/server-pages";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbListSchema, itemListSchema } from "@/lib/seo/schema";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PROMO_EXCLUDED_MCP_SLUGS } from "@/lib/wallet/eligibility";
import { COPY } from "./copy";
import { PageHero } from "@/components/marketing/page-hero";
import { StickyMobileCta } from "@/components/marketing/sticky-mobile-cta";
import { Breadcrumbs, FactRows, HostCta, ServerMark } from "./parts";

const SIGN_UP: Record<Locale, string> = {
  en: "/sign-up",
  fr: "/fr/inscription",
};
const PRICING: Record<Locale, string> = { en: "/plans", fr: "/fr/tarifs" };

/** The one-word requirement of a row, from the real config schema. */
function requirement(s: ServerEntry, locale: Locale): { label: string } {
  const t = COPY[locale];
  if (s.hostMode === "local") return { label: t.local };
  const props = Object.values(s.seed.configSchema.properties);
  if (props.some((p) => p.required && p.secret)) return { label: t.needsKey };
  if (props.some((p) => p.required)) return { label: t.needsSetting };
  return { label: t.noKey };
}

export function ServersIndexView({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const groups = getServersByCategory();
  const crumbs = [
    { name: t.home, href: t.homeHref },
    { name: t.catalogue, href: serversIndexPath(locale) },
  ];

  return (
    <>
      <JsonLd
        data={[
          breadcrumbListSchema(crumbs.map((c) => ({ name: c.name, url: c.href }))),
          itemListSchema(SERVERS.map((s) => ({ name: s.name, url: serverPath(s.slug, locale) }))),
        ]}
      />

      <PageHero
        breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
        title={t.indexTitle}
        lead={t.indexLead}
        actions={
          <Button asChild size="xl" className="w-full sm:w-auto">
            <Link href={SIGN_UP[locale] as Route} data-cta-location="catalogue_hero">
              {t.ctaPrimary}
            </Link>
          </Button>
        }
        aside={
          <FactRows facts={t.countFacts(SERVERS.length, groups.length, MATRIX_CLIENTS.length)} />
        }
      />

      {/* The categories as a contents line, then one section each: the head
          and its count held on the left, the servers as ruled rows. */}
      <nav aria-label={t.jumpTo} className="border-b border-border">
        <ul className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-1 px-4 py-4 sm:px-6">
          {groups.map((g) => (
            <li key={g.key}>
              <a
                href={`#cat-${g.key}`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-sm text-sm font-medium text-foreground transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {categoryLabel(g.key, locale)}
                <span className="tabular-nums text-muted-foreground">{g.servers.length}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {groups.map((g, gi) => (
        <section
          key={g.key}
          aria-labelledby={`cat-${g.key}`}
          className={cn(
            "w-full py-14 md:py-20",
            gi > 0 && "border-t border-border",
            gi % 2 === 1 && "bg-surface-alt"
          )}
        >
          <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-x-10">
            <div className="min-w-0 lg:col-span-4">
              <div className="lg:sticky lg:top-28">
                <h2
                  id={`cat-${g.key}`}
                  className="max-w-[12ch] scroll-mt-24 font-display text-4xl leading-[1.05] tracking-tight text-foreground md:text-5xl"
                >
                  {categoryLabel(g.key, locale)}
                </h2>
                <p className="mt-3 text-base tabular-nums text-muted-foreground">
                  {t.serverCount(g.servers.length)}
                </p>
              </div>
            </div>
            <ul className="grid min-w-0 gap-x-10 border-t border-input sm:grid-cols-2 lg:col-span-8">
              {g.servers.map((s) => {
                const req = requirement(s, locale);
                const locked = PROMO_EXCLUDED_MCP_SLUGS.includes(s.slug);
                return (
                  <li key={s.slug} className="min-w-0 border-b border-input">
                    <Link
                      href={serverPath(s.slug, locale) as Route}
                      className="group grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-3 rounded-sm py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      <ServerMark slug={s.slug} category={s.categoryKey} bare className="mt-0.5" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                          <h3 className="text-base font-medium text-foreground underline-offset-4 group-hover:text-brand group-hover:underline">
                            {s.name}
                          </h3>
                          <span className="text-sm text-muted-foreground">{req.label}</span>
                          {locked && (
                            <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                              <Lock className="h-3 w-3" aria-hidden />
                              {t.unlocks}
                            </span>
                          )}
                        </div>
                        <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                          {localizedDescription(s, locale)}
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ))}

      <HostCta
        name="MCP"
        title={t.indexCtaTitle}
        lead={t.ownText}
        locale={locale}
        signUpHref={SIGN_UP[locale]}
        pricingHref={PRICING[locale]}
      />
      <StickyMobileCta locale={locale} />
    </>
  );
}
