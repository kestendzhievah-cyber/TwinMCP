import type { Route } from "next";
import Link from "next/link";
import type { Locale } from "@/lib/i18n/locales";
import { MATRIX_CLIENTS, IDE_LABELS } from "@/lib/mcp/client-config";
import type { ServerEntry } from "@/lib/servers/catalog";
import {
  clientPath,
  hasFrClientGuides,
  serverPath,
  serversIndexPath,
  type ClientPageData,
} from "@/lib/seo/server-pages";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbListSchema, howToSchema } from "@/lib/seo/schema";
import { CodeSnippet } from "@/components/marketing/code-snippet";
import { BrandLogo, hasBrandLogo } from "@/components/brand/brand-logo";
import { StickyMobileCta } from "@/components/marketing/sticky-mobile-cta";
import { PageHero } from "@/components/marketing/page-hero";
import { Button } from "@/components/ui/button";
import { COPY } from "./copy";
import { Breadcrumbs, CatalogSection, HostCta, ServerMark } from "./parts";

// A row of the closing link lists: the whole row is the target.
const ROW_LINK =
  "flex min-h-12 items-center rounded-sm py-3 underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
const INDEX_LINK = `${ROW_LINK} text-foreground hover:text-brand`;

// Links in running text: brand blue, underlined at rest.
const LINK =
  "font-medium text-brand underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand";

export function ClientPageView({
  data,
  related,
}: {
  data: ClientPageData;
  /** Same-category MCPs; only those with a guide in this locale are linked. */
  related: ServerEntry[];
}) {
  const locale: Locale = data.locale;
  const t = COPY[locale];
  const server = data.server;
  const label = data.clientLabel;
  const linkable = related.filter((r) => locale === "en" || hasFrClientGuides(r.slug));

  const crumbs = [
    { name: t.home, href: t.homeHref },
    { name: t.catalogue, href: serversIndexPath(locale) },
    { name: server.name, href: server.path },
    { name: label, href: data.path },
  ];

  return (
    <>
      <JsonLd
        data={[
          breadcrumbListSchema(crumbs.map((c) => ({ name: c.name, url: c.href }))),
          howToSchema({
            name: data.h1,
            description: data.metaDescription,
            steps: data.steps.map((s) => ({ name: s.name, text: s.text })),
          }),
        ]}
      />

      <article>
        {/* Hero: the guide's promise and the action on seven columns; the
            real snippet for this client, as the dashboard generates it, on five. */}
        <PageHero
          breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
          title={data.h1}
          lead={server.description}
          asideWidth="wide"
          actions={
            <Button asChild size="xl" className="w-full sm:w-auto">
              <Link href={server.signUpHref as Route} data-cta-location="client_guide_hero">
                {t.ctaPrimary}
              </Link>
            </Button>
          }
          aside={
            <section aria-labelledby="client-snippet-title" className="min-w-0">
              <div className="flex items-center gap-3">
                <span aria-hidden className="flex items-center gap-2">
                  <ServerMark slug={server.slug} category={server.categoryKey} bare />
                  {hasBrandLogo(data.client) && (
                    <>
                      <span className="text-muted-foreground">+</span>
                      <BrandLogo slug={data.client} size={22} decorative />
                    </>
                  )}
                </span>
                <h2 id="client-snippet-title" className="text-xl leading-snug text-foreground">
                  {data.snippet.command ? t.commandTitle(label) : t.configTitle(label)}
                </h2>
              </div>
              <CodeSnippet
                code={data.snippet.code}
                language={data.snippet.language}
                filename={data.snippet.filename}
                locale={locale}
                tone="ink"
                className="mt-4"
                codeClassName="scroll-fade-x"
              />
              <p className="mt-3 break-words text-sm text-muted-foreground">
                {t.connectLead(server.mcpUrl)}
              </p>
            </section>
          }
        />

        {/* What is specific to this client, then to this MCP's config and host mode. */}
        <CatalogSection title={t.aboutClientTitle(label, server.name)}>
          <ul className="border-t border-input text-base leading-7">
            {data.notes.map((n) => (
              <li key={n} className="border-b border-input py-4">
                <span className="block max-w-[64ch] break-words text-foreground">{n}</span>
              </li>
            ))}
          </ul>
        </CatalogSection>

        <CatalogSection title={t.clientStepsTitle} tone="alt">
          <ol className="border-t border-input">
            {data.steps.map((s, i) => (
              <li
                key={s.name}
                className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-5 border-b border-input py-6 md:grid-cols-[4rem_minmax(0,1fr)]"
              >
                <span
                  aria-hidden
                  className="font-display text-5xl leading-[0.85] text-foreground tabular-nums"
                >
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-xl leading-snug text-foreground">{s.name}</span>
                  <span className="mt-2 block max-w-[60ch] break-words text-base leading-7 text-muted-foreground">
                    {s.text}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </CatalogSection>

        <CatalogSection title={t.troubleshootingTitle} id="troubleshooting">
          <dl className="border-t border-input">
            {data.troubleshooting.map((item) => (
              <div key={item.title} className="border-b border-input py-5">
                <dt className="text-base font-medium">
                  <Link
                    href={item.href as Route}
                    className="rounded-sm text-foreground underline-offset-4 transition-colors hover:text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    {item.title}
                  </Link>
                </dt>
                <dd className="mt-2 max-w-[64ch] break-words text-base text-muted-foreground">
                  {item.text}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-sm">
            <Link href={`${server.docsHref}#troubleshooting` as Route} className={LINK}>
              {t.troubleshootingMore}
            </Link>
          </p>
        </CatalogSection>

        <section className="w-full border-t border-border bg-surface-alt py-16 md:py-20">
          <div className="mx-auto grid max-w-6xl gap-14 px-4 sm:px-6 md:grid-cols-2 md:gap-10">
            <div className="min-w-0">
              <h2 className="border-b border-foreground/80 pb-3 text-2xl text-foreground">
                {t.otherClients(server.name)}
              </h2>
              <ul className="text-base">
                <li className="border-b border-input">
                  <Link
                    href={serverPath(server.slug, locale) as Route}
                    className={`${ROW_LINK} font-medium text-brand`}
                  >
                    {t.fullGuide(server.name)}
                  </Link>
                </li>
                {MATRIX_CLIENTS.filter((c) => c !== data.client).map((c) => (
                  <li key={c} className="border-b border-input">
                    <Link href={clientPath(server.slug, c, locale) as Route} className={INDEX_LINK}>
                      {IDE_LABELS[c]}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            {linkable.length > 0 && (
              <div className="min-w-0">
                <h2 className="border-b border-foreground/80 pb-3 text-2xl text-foreground">
                  {t.sameClient(label)}
                </h2>
                <ul className="text-base">
                  {linkable.map((r) => (
                    <li key={r.slug} className="border-b border-input">
                      <Link
                        href={clientPath(r.slug, data.client, locale) as Route}
                        className={INDEX_LINK}
                      >
                        {r.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      </article>

      <HostCta
        name={server.name}
        locale={locale}
        signUpHref={server.signUpHref}
        pricingHref={server.pricingHref}
      />

      <StickyMobileCta locale={locale} />
    </>
  );
}
