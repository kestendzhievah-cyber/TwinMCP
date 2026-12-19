import type { Route } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import type { Locale } from "@/lib/i18n/locales";
import { localizedDescription, type ServerEntry } from "@/lib/servers/catalog";
import {
  clientPath,
  clientSnippets,
  hasFrClientGuides,
  serverPath,
  serversIndexPath,
  type ServerPageData,
} from "@/lib/seo/server-pages";
import { getPostsBySlugs } from "@/lib/blog/posts";
import { PROMO_EXCLUDED_MCP_SLUGS } from "@/lib/wallet/eligibility";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbListSchema, faqPageSchema, howToSchema } from "@/lib/seo/schema";
import { BrandLogo, hasBrandLogo } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/marketing/page-hero";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StickyMobileCta } from "@/components/marketing/sticky-mobile-cta";
import { COPY } from "./copy";
import { Breadcrumbs, CatalogSection, FactRows, HostCta, ServerMark, SnippetTabs } from "./parts";

// Links in running text: brand blue, underlined at rest.
const LINK =
  "font-medium text-brand underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand";

// A related MCP: one ruled row, its mark beside its name and line.
const RELATED_ROW =
  "group grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-3 rounded-sm py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function ServerPageView({
  data,
  related,
}: {
  data: ServerPageData;
  related: ServerEntry[];
}) {
  const locale: Locale = data.locale;
  const t = COPY[locale];
  const snippets = clientSnippets(data.slug, locale);
  const guides = locale === "en" || hasFrClientGuides(data.slug);
  const posts = locale === "en" ? getPostsBySlugs(data.relatedBlogSlugs) : [];
  const locked = PROMO_EXCLUDED_MCP_SLUGS.includes(data.slug);

  const crumbs = [
    { name: t.home, href: t.homeHref },
    { name: t.catalogue, href: serversIndexPath(locale) },
    { name: data.name, href: data.path },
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
          faqPageSchema(data.faq),
        ]}
      />

      <article lang={locale}>
        {/* Hero: what the server does and the action on seven columns; its
            mark and the facts of how it runs on five. */}
        <PageHero
          breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
          title={data.h1}
          lead={data.description}
          actions={
            <>
              <Button asChild size="xl" className="w-full sm:w-auto">
                <Link href={data.signUpHref as Route} data-cta-location="server_hero">
                  {t.ctaPrimary}
                </Link>
              </Button>
              <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
                <Link href={data.pricingHref as Route}>{t.ctaSecondary}</Link>
              </Button>
            </>
          }
          aside={
            <div>
              <ServerMark slug={data.slug} category={data.categoryKey} size="lg" bare />
              <FactRows facts={data.facts} className="mt-6" />
              {locked && (
                <div className="mt-5 flex gap-3 text-sm leading-relaxed text-muted-foreground">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-foreground" aria-hidden />
                  <p>
                    <span className="font-medium text-foreground">{t.unlocks}. </span>
                    {t.unlocksText}
                  </p>
                </div>
              )}
              {data.hostMode === "local" && (
                <div className="mt-5 border-l-2 border-info pl-4 text-sm leading-relaxed">
                  <p className="font-medium text-foreground">{t.localTitle}</p>
                  <p className="mt-1 text-muted-foreground">{t.localText(data.name)}</p>
                </div>
              )}
            </div>
          }
        />

        {/* What it does: the seed description, then the exact package and command. */}
        <CatalogSection title={t.whatItDoes}>
          <p className="max-w-[62ch] text-lg leading-8 text-foreground">{data.description}</p>
          <dl className="mt-8 border-t border-input text-base">
            {data.launch.packageName && (
              <div className="grid gap-1 border-b border-input py-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6">
                <dt className="text-sm font-medium text-muted-foreground sm:pt-0.5">
                  {t.packageLabel}
                </dt>
                <dd className="min-w-0">
                  <code className="break-all font-mono text-sm text-foreground">
                    {data.launch.packageName}
                    {data.launch.pinnedVersion ? `@${data.launch.pinnedVersion}` : ""}
                  </code>
                  {data.repoUrl && (
                    <>
                      {" "}
                      <a
                        href={data.repoUrl}
                        rel="noopener noreferrer"
                        target="_blank"
                        className={`text-sm ${LINK}`}
                      >
                        {t.upstream}
                      </a>
                    </>
                  )}
                  <p className="mt-1 text-sm text-muted-foreground">
                    {data.launch.pinnedVersion
                      ? t.pinnedNote(data.launch.pinnedVersion)
                      : t.latestNote}
                  </p>
                </dd>
              </div>
            )}
            <div className="grid gap-1 border-b border-input py-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6">
              <dt className="text-sm font-medium text-muted-foreground sm:pt-0.5">
                {t.commandLabel}
              </dt>
              <dd className="min-w-0">
                <code className="break-all font-mono text-sm text-foreground">
                  {data.launch.command}
                </code>
              </dd>
            </div>
          </dl>
        </CatalogSection>

        {/* Keys and settings: the real config schema, with where to get each value. */}
        <CatalogSection
          title={t.keysTitle}
          tone="alt"
          lead={data.fields.length === 0 ? undefined : t.keysLead}
        >
          {data.fields.length === 0 ? (
            <p className="max-w-[60ch] text-lg text-muted-foreground">{t.noKeysText}</p>
          ) : (
            <Table containerClassName="rounded-none border-0 border-t border-foreground/80 bg-transparent">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[38%] pl-0">{t.colField}</TableHead>
                  <TableHead>{t.colWhere}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.fields.map((f) => (
                  <TableRow key={f.key} className="hover:bg-transparent">
                    <TableCell className="py-4 pl-0 align-top">
                      <code className="break-words font-mono text-sm text-foreground">
                        {f.key.split("_").map((part, i) => (
                          <span key={i}>
                            {i > 0 && (
                              <>
                                _<wbr />
                              </>
                            )}
                            {part}
                          </span>
                        ))}
                      </code>
                      <div className="mt-1.5 flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                        <span className={f.required ? "text-foreground" : undefined}>
                          {f.required ? t.required : t.optional}
                        </span>
                        {f.secret && <span>{t.secret}</span>}
                      </div>
                    </TableCell>
                    <TableCell className="py-4 align-top text-base text-muted-foreground">
                      {f.description}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CatalogSection>

        {/* Three steps on TwinMCP (also the HowTo structured data). */}
        <CatalogSection title={t.stepsTitle}>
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

        {/* Connect snippets for every client, from the Connect panel's generator. */}
        <CatalogSection title={t.connectTitle} tone="alt" lead={t.connectLead(data.mcpUrl)}>
          <SnippetTabs
            snippets={snippets}
            locale={locale}
            guideHref={(c) => (guides ? clientPath(data.slug, c, locale) : null)}
          />
          <p className="mt-6 max-w-[68ch] break-words text-sm text-muted-foreground">
            {t.serverUrlNote(data.serverUrl)}
          </p>
        </CatalogSection>

        {guides && (
          <CatalogSection title={t.clientsTitle(data.name)}>
            <ul className="grid gap-x-10 border-t border-input sm:grid-cols-2">
              {snippets.map((s) => (
                <li key={s.client} className="min-w-0 border-b border-input">
                  <Link
                    href={clientPath(data.slug, s.client, locale) as Route}
                    className="group flex min-h-12 items-center gap-3 rounded-sm py-3 text-base font-medium text-foreground transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    {hasBrandLogo(s.client) ? (
                      <BrandLogo slug={s.client} size={18} decorative />
                    ) : (
                      <span aria-hidden className="h-[18px] w-[18px] shrink-0" />
                    )}
                    <span className="truncate underline-offset-4 group-hover:underline">
                      {s.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </CatalogSection>
        )}

        {/* Every answer stays open: they carry the prices and limits a visitor
            compares, and they match the FAQPage structured data word for word. */}
        <CatalogSection title={t.faqTitle} id="server-faq">
          <dl className="border-t border-input">
            {data.faq.map((item) => (
              <div key={item.q} className="border-b border-input py-5">
                <dt className="text-lg font-medium leading-snug text-foreground">{item.q}</dt>
                <dd className="mt-2 max-w-[64ch] break-words text-base leading-7 text-muted-foreground">
                  {item.a}
                </dd>
              </div>
            ))}
          </dl>
        </CatalogSection>

        {(posts.length > 0 || related.length > 0) && (
          <section className="w-full border-t border-border bg-surface-alt py-16 md:py-20">
            <div className="mx-auto grid max-w-6xl gap-14 px-4 sm:px-6 md:grid-cols-2 md:gap-10">
              {related.length > 0 && (
                <div className="min-w-0">
                  <h2 className="border-b border-foreground/80 pb-3 text-2xl text-foreground">
                    {t.relatedTitle}
                  </h2>
                  <ul>
                    {related.map((r) => (
                      <li key={r.slug} className="min-w-0 border-b border-input">
                        <Link href={serverPath(r.slug, locale) as Route} className={RELATED_ROW}>
                          <ServerMark
                            slug={r.slug}
                            category={r.categoryKey}
                            bare
                            className="mt-0.5"
                          />
                          <div className="min-w-0">
                            <h3 className="text-base font-medium text-foreground underline-offset-4 group-hover:text-brand group-hover:underline">
                              {r.name}
                            </h3>
                            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                              {localizedDescription(r, locale)}
                            </p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {posts.length > 0 && (
                <div className="min-w-0">
                  <h2 className="border-b border-foreground/80 pb-3 text-2xl text-foreground">
                    {t.readingTitle}
                  </h2>
                  <ul>
                    {posts.map((p) => (
                      <li key={p.slug} className="min-w-0 border-b border-input">
                        <Link
                          href={`/blog/${p.slug}` as Route}
                          className="group block rounded-sm py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        >
                          <h3 className="text-base font-medium leading-snug text-foreground underline-offset-4 group-hover:text-brand group-hover:underline">
                            {p.title}
                          </h3>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}
      </article>

      <HostCta
        name={data.name}
        locale={locale}
        signUpHref={data.signUpHref}
        pricingHref={data.pricingHref}
      />

      <StickyMobileCta locale={locale} />
    </>
  );
}
