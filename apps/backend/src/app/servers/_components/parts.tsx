import type { Route } from "next";
import Link from "next/link";
import {
  BookOpen,
  Code2,
  Database,
  Globe,
  ListChecks,
  Palette,
  Puzzle,
  Sparkles,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { Locale } from "@/lib/i18n/locales";
import type { CategoryKey } from "@/lib/servers/catalog";
import type { ClientSnippetView } from "@/lib/seo/server-pages";
import { BrandLogo, hasBrandLogo } from "@/components/brand/brand-logo";
import { CodeSnippet } from "@/components/marketing/code-snippet";
import { ClosingBand } from "@/components/marketing/page-hero";
import { TrustSignals } from "@/components/pricing/trust-signals";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { COPY } from "./copy";

export interface Crumb {
  name: string;
  href: string;
}

/** Breadcrumb line; the last crumb is the current page. */
export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={c.href} className="flex min-w-0 items-center gap-x-2">
              {i > 0 && <span aria-hidden>/</span>}
              {last ? (
                <span aria-current="page" className="line-clamp-1 font-medium text-foreground">
                  {c.name}
                </span>
              ) : (
                <Link href={c.href as Route} className="transition-colors hover:text-foreground">
                  {c.name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** The lucide fallback of a catalogue MCP without a brand mark, by category. */
const CATEGORY_ICONS: Record<CategoryKey, LucideIcon> = {
  web: Globe,
  data: Database,
  dev: Code2,
  productivity: ListChecks,
  ai: Sparkles,
  creative: Palette,
  utility: Wrench,
  docs: BookOpen,
  other: Puzzle,
};

/**
 * A catalogue MCP's mark: its brand logo when it has one (components/brand),
 * otherwise its category's lucide icon in brand blue. `bare` draws it alone,
 * for rows; otherwise it sits on a white tile. Logos are never tinted.
 */
export function ServerMark({
  slug,
  category,
  size = "md",
  bare = false,
  className,
}: {
  slug: string;
  category: CategoryKey;
  size?: "md" | "lg";
  bare?: boolean;
  className?: string;
}) {
  const Icon = CATEGORY_ICONS[category] ?? Puzzle;
  const lg = size === "lg";
  if (bare) {
    return (
      <span
        aria-hidden
        className={cn("inline-grid shrink-0 place-items-center self-start", className)}
      >
        {hasBrandLogo(slug) ? (
          <BrandLogo slug={slug} size={lg ? 40 : 22} decorative />
        ) : (
          <Icon className={cn("text-brand", lg ? "h-9 w-9" : "h-5 w-5")} strokeWidth={1.75} />
        )}
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center border border-border bg-card text-foreground",
        lg ? "h-16 w-16 rounded-2xl" : "h-11 w-11 rounded-xl",
        className
      )}
    >
      {hasBrandLogo(slug) ? (
        <BrandLogo slug={slug} size={lg ? 36 : 24} decorative />
      ) : (
        <Icon className={cn("text-brand", lg ? "h-7 w-7" : "h-5 w-5")} />
      )}
    </span>
  );
}

/** One tab per MCP client (its mark + name), each a copyable snippet plus a link to its guide. */
export function SnippetTabs({
  snippets,
  locale,
  guideHref,
}: {
  snippets: ClientSnippetView[];
  locale: Locale;
  /** Link to the per-client guide, or null when it does not exist in this locale. */
  guideHref: (client: ClientSnippetView["client"]) => string | null;
}) {
  const t = COPY[locale];
  return (
    <Tabs defaultValue={snippets[0]?.client} className="min-w-0">
      <TabsList
        aria-label={t.tabsLabel}
        className="scroll-fade-x h-auto max-w-full flex-nowrap justify-start gap-1 overflow-x-auto"
      >
        {snippets.map((s) => (
          <TabsTrigger key={s.client} value={s.client} className="shrink-0 gap-2">
            {hasBrandLogo(s.client) && <BrandLogo slug={s.client} size={16} decorative />}
            {s.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {snippets.map((s) => {
        const href = guideHref(s.client);
        return (
          <TabsContent key={s.client} value={s.client} className="mt-4 min-w-0">
            <CodeSnippet
              code={s.code}
              language={s.language}
              filename={s.filename}
              locale={locale}
              tone="ink"
              codeClassName="scroll-fade-x"
            />
            {href && (
              <p className="mt-3 text-sm">
                <Link
                  href={href as Route}
                  className="font-medium text-brand underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand"
                >
                  {t.clientGuide(s.label)}
                </Link>
              </p>
            )}
          </TabsContent>
        );
      })}
    </Tabs>
  );
}

/**
 * The closing call to action: the site's closing band (full width, flush with
 * the footer), one primary and one outline button, then the offer's terms.
 * Render it last in the page, outside any container.
 */
export function HostCta({
  name,
  title,
  lead,
  locale,
  signUpHref,
  pricingHref,
}: {
  /** A sentence said before the offer (the catalogue's "not in the list"). */
  lead?: React.ReactNode;
  name: string;
  /** Overrides the default "Host <name> on TwinMCP". */
  title?: string;
  locale: Locale;
  signUpHref: string;
  pricingHref: string;
}) {
  const t = COPY[locale];
  return (
    <ClosingBand
      title={title ?? t.ctaTitle(name)}
      body={
        lead ? (
          <>
            {lead} {t.ctaText}
          </>
        ) : (
          t.ctaText
        )
      }
      actions={
        <>
          <Button asChild size="xl" className="w-full sm:w-auto">
            <Link href={signUpHref as Route}>{t.ctaPrimary}</Link>
          </Button>
          <Button asChild variant="outline" size="xl" className="w-full sm:w-auto">
            <Link href={pricingHref as Route}>{t.ctaSecondary}</Link>
          </Button>
        </>
      }
      after={
        <TrustSignals
          locale={locale}
          align="start"
          className="grid grid-cols-1 justify-start gap-x-8 gap-y-2 sm:grid-cols-[repeat(2,max-content)]"
        />
      }
    />
  );
}

/** A ruled list of facts, one per row, set at display size (hero asides). */
export function FactRows({ facts, className }: { facts: string[]; className?: string }) {
  return (
    <ul className={cn("border-t border-foreground/80", className)}>
      {facts.map((f) => (
        <li
          key={f}
          className="border-b border-input py-3.5 font-display text-2xl tracking-tight text-foreground tabular-nums"
        >
          {f.charAt(0).toUpperCase() + f.slice(1)}
        </li>
      ))}
    </ul>
  );
}

/** Section heading of the catalogue pages. */
export function SectionTitle({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <h2
      id={id}
      className="mb-6 scroll-mt-24 font-display text-3xl leading-tight tracking-tight text-foreground md:text-4xl"
    >
      {children}
    </h2>
  );
}

/**
 * One section of a catalogue page: the head on four of twelve columns
 * (sticky from lg), the body on eight, under a hairline.
 */
export function CatalogSection({
  title,
  id,
  lead,
  tone,
  children,
}: {
  title: React.ReactNode;
  id?: string;
  lead?: React.ReactNode;
  tone?: "alt";
  children: React.ReactNode;
}) {
  // A long head takes the full row, its body then starts on column five.
  const wide = typeof title === "string" && title.length > 34;
  return (
    <section
      id={id}
      className={cn(
        "w-full scroll-mt-20 border-t border-border py-16 md:py-20",
        tone === "alt" && "bg-surface-alt"
      )}
    >
      <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-x-10">
        <div className={cn("min-w-0", wide ? "lg:col-span-12" : "lg:col-span-4")}>
          <div className={cn(!wide && "lg:sticky lg:top-28")}>
            <h2
              className={cn(
                "font-display text-4xl leading-[1.05] tracking-tight text-foreground [overflow-wrap:break-word] md:text-5xl",
                wide ? "max-w-[24ch]" : "max-w-[13ch]"
              )}
            >
              {title}
            </h2>
            {lead && (
              <p className="mt-4 max-w-[40ch] break-words text-base text-muted-foreground">
                {lead}
              </p>
            )}
          </div>
        </div>
        <div className={cn("min-w-0 lg:col-span-8", wide && "lg:col-start-5")}>{children}</div>
      </div>
    </section>
  );
}
