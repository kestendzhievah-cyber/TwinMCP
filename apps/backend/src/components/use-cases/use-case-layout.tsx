import Link from "next/link";
import { Check } from "lucide-react";
import type { Route } from "next";
import { Button } from "@/components/ui/button";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbListSchema, faqPageSchema } from "@/lib/seo/schema";
import type { UseCase } from "@/lib/use-cases/registry";
import { getServersBySlugs } from "@/lib/servers/catalog";
import { getPostsBySlugs } from "@/lib/blog/posts";
import { OfferTerms, offerCopy } from "@/components/marketing/offer-badge";
import { Section } from "@/components/marketing/section";
import { Faq } from "@/components/marketing/faq";
import { ClosingBand, PageHero } from "@/components/marketing/page-hero";

export interface BenefitBlock {
  title: string;
  body: string;
}

export interface HowItWorksStep {
  title: string;
  body: string;
}

export interface UseCaseFaqItem {
  q: string;
  a: string;
}

interface UseCaseLayoutProps {
  useCase: UseCase;
  benefits: BenefitBlock[];
  steps: HowItWorksStep[];
  faq: UseCaseFaqItem[];
  extraSchemas?: object[];
  children?: React.ReactNode; // optional extra middle section
}

/** The page's own middle section: the same split head as the others. */
export function UseCaseSection({
  title,
  description,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Section split bordered title={title} description={description}>
      {children}
    </Section>
  );
}

const TERMS = "grid grid-cols-1 justify-start gap-x-8 gap-y-2 sm:grid-cols-[repeat(2,max-content)]";

export function UseCaseLayout({
  useCase,
  benefits,
  steps,
  faq,
  extraSchemas = [],
  children,
}: UseCaseLayoutProps) {
  const relatedServers = getServersBySlugs(useCase.relatedServerSlugs);
  const relatedPosts = getPostsBySlugs(useCase.relatedBlogSlugs);
  const offer = offerCopy("en");
  return (
    <>
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", url: "/" },
            { name: "Use cases", url: "/use-cases" },
            { name: useCase.title, url: `/use-cases/${useCase.slug}` },
          ]),
          faqPageSchema(faq),
          ...extraSchemas,
        ]}
      />

      <PageHero
        breadcrumbs={
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <li>
                <Link href="/" className="hover:text-foreground">
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href={"/use-cases" as Route} className="hover:text-foreground">
                  Use cases
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="font-medium text-foreground">
                {useCase.title}
              </li>
            </ol>
          </nav>
        }
        title={useCase.heroHeadline}
        lead={useCase.heroSubheadline}
        actions={
          <>
            <Button asChild size="xl" className="w-full sm:w-auto">
              <Link href={"/sign-up?plan=free" as Route}>{offer.cta}</Link>
            </Button>
            <Button asChild variant="outline" size="xl" className="w-full sm:w-auto">
              <Link href="/plans">See pricing</Link>
            </Button>
          </>
        }
        aside={
          <ul className="border-t border-foreground/80">
            {offer.terms.map((term) => (
              <li
                key={term}
                className="flex items-center gap-3 border-b border-input py-4 text-lg text-foreground"
              >
                <Check aria-hidden className="h-5 w-5 shrink-0 text-success" />
                {term}
              </li>
            ))}
          </ul>
        }
      />

      {/* Benefits: one ruled row each, the claim beside its proof. */}
      <Section split title={`Why teams use TwinMCP for ${useCase.title}`}>
        <ul className="border-t border-input">
          {benefits.map((b, i) => (
            <li
              key={i}
              className="grid gap-2 border-b border-input py-6 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-8"
            >
              <h3 className="text-xl leading-snug text-foreground">{b.title}</h3>
              <p className="text-base leading-relaxed text-muted-foreground">{b.body}</p>
            </li>
          ))}
        </ul>
      </Section>

      {/* How it works: the numbered ledger of the home page. */}
      <Section split bordered tone="alt" title="From signup to connected agent">
        <ol className="border-t border-input">
          {steps.map((s, i) => (
            <li
              key={i}
              className="grid min-w-0 grid-cols-[3rem_minmax(0,1fr)] gap-x-5 border-b border-input py-7 md:grid-cols-[4rem_minmax(0,1fr)]"
            >
              <span
                aria-hidden
                className="font-display text-5xl leading-[0.85] text-foreground tabular-nums"
              >
                {i + 1}
              </span>
              <div className="min-w-0">
                <h3 className="text-xl leading-snug text-foreground">{s.title}</h3>
                <p className="mt-2 max-w-[60ch] text-base leading-relaxed text-muted-foreground">
                  {s.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {/* Optional extra content from each page */}
      {children}

      <div className="border-t border-border">
        <Faq
          id="use-case-faq"
          variant="list"
          items={faq}
          title={`Common questions about ${useCase.title}`}
          wideHead={`Common questions about ${useCase.title}`.length > 34}
          description=""
        />
      </div>

      {/* Related MCP servers + reading (internal linking) */}
      {(relatedServers.length > 0 || relatedPosts.length > 0) && (
        <section className="w-full border-t border-border bg-surface-alt py-16 md:py-24">
          <div className="mx-auto grid max-w-6xl gap-14 px-4 sm:px-6 md:grid-cols-2 md:gap-10">
            {relatedServers.length > 0 && (
              <div className="min-w-0">
                <div className="flex items-baseline justify-between gap-4 border-b border-foreground/80 pb-3">
                  <h2 className="text-2xl text-foreground">Related MCP servers</h2>
                  <Link
                    href={"/servers" as Route}
                    className="inline-flex min-h-10 items-center text-sm font-medium text-brand underline-offset-4 hover:underline"
                  >
                    All servers
                  </Link>
                </div>
                <ul>
                  {relatedServers.map((s) => (
                    <li key={s.slug} className="border-b border-input">
                      <Link
                        href={`/servers/${s.slug}` as Route}
                        className="group block rounded-sm py-4 transition-colors hover:text-brand"
                      >
                        <span className="font-medium group-hover:underline">{s.name}</span>
                        <span className="mt-1 line-clamp-1 block text-sm text-muted-foreground">
                          {s.tagline}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {relatedPosts.length > 0 && (
              <div className="min-w-0">
                <div className="flex items-baseline justify-between gap-4 border-b border-foreground/80 pb-3">
                  <h2 className="text-2xl text-foreground">Related reading</h2>
                  <Link
                    href={"/blog" as Route}
                    className="inline-flex min-h-10 items-center text-sm font-medium text-brand underline-offset-4 hover:underline"
                  >
                    All posts
                  </Link>
                </div>
                <ul>
                  {relatedPosts.map((p) => (
                    <li key={p.slug} className="border-b border-input">
                      <Link
                        href={`/blog/${p.slug}` as Route}
                        className="group block rounded-sm py-4 transition-colors hover:text-brand"
                      >
                        <span className="font-medium leading-snug group-hover:underline">
                          {p.title}
                        </span>
                        <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">
                          {p.description}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      <ClosingBand
        title={`Ready to run ${useCase.title} on TwinMCP?`}
        actions={
          <>
            <Button asChild size="xl" className="w-full sm:w-auto">
              <Link href={"/sign-up?plan=free" as Route}>{offer.cta}</Link>
            </Button>
            <Button asChild variant="outline" size="xl" className="w-full sm:w-auto">
              <Link href={"/docs" as Route}>Read the docs</Link>
            </Button>
          </>
        }
        after={<OfferTerms className={TERMS} />}
      />
    </>
  );
}
