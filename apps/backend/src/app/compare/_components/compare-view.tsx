import Link from "next/link";
import type { Route } from "next";
import { Check, ExternalLink, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/marketing/section";
import { Faq } from "@/components/marketing/faq";
import { ClosingBand, PageHero } from "@/components/marketing/page-hero";
import { cn } from "@/lib/utils";
import {
  CATALOGUE_COUNT,
  CHECKED_ON,
  COMPARISONS,
  comparePath,
  formatCheckedOn,
  sourceNumber,
  type Comparison,
  type CompareRow,
} from "@/lib/compare/data";
import type { Locale } from "@/lib/i18n/locales";
import { walletFacts } from "@/components/pricing/wallet-copy";

const EN = walletFacts("en");
const FR = walletFacts("fr");

// The /compare hub and its pages (EN /compare, FR /fr/comparer). Rendering
// only: every fact, source and path comes from lib/compare/data.ts. The page
// files add metadata and JSON-LD.

const COPY = {
  en: {
    home: "Home",
    hub: "Compare",
    hubEyebrow: "Compare",
    hubTitle: "TwinMCP, compared honestly",
    hubLead:
      "Three ways to give your AI client MCP tools, set against TwinMCP. Each page says what the other option does better, links its sources, and dates them.",
    hubFacts: ["Sourced facts", "No ratings", "Checked"],
    cardsEyebrow: "Comparisons",
    cardsTitle: "Pick the comparison that matches your question",
    read: "Read the comparison",
    isTitle: "What TwinMCP is, and is not",
    isEyebrow: "In plain terms",
    isHeading: "TwinMCP is",
    isNotHeading: "TwinMCP is not",
    is: [
      "A host for MCP servers: each server you create runs in its own isolated micro-VM.",
      `A catalogue of ${CATALOGUE_COUNT} MCP servers, plus your own npm or PyPI packages once your account is funded, stdio included.`,
      "One URL per MCP or per server, with API keys you can limit to the MCP proxy.",
      "Pay as you go from a prepaid balance: tool calls and compute are charged, there is no subscription, and calls stop at zero.",
    ],
    isNot: [
      "A SaaS integration platform with managed OAuth for your end users.",
      "Certified, or backed by an SLA.",
      "A place to choose the region your servers run in.",
      "An open registry of every MCP server published.",
    ],
    side: "Side by side",
    sideTitle: (them: string) => `${them} and TwinMCP, criterion by criterion`,
    sideNote: "Numbers in brackets point to the sources at the bottom of the page.",
    criterion: "Criterion",
    chooseEyebrow: "The honest answer",
    chooseTitle: "Which one should you choose?",
    chooseUs: "Choose TwinMCP if…",
    faqEyebrow: "FAQ",
    faqTitle: "Questions people ask",
    faqDescription: "Something missing or out of date? Write to hello@twinmcp.fr.",
    sourcesEyebrow: "Sources",
    sourcesTitle: "Where the facts come from",
    checked: (date: string) => `checked ${date}`,
    sourcesNote:
      "Third-party facts are quoted or paraphrased from the pages below, as they read on the date shown. TwinMCP facts come from its own plans and code. If a source has changed, the source wins: tell us at hello@twinmcp.fr and we will correct this page.",
    relatedTitle: "Further reading",
    otherTitle: "Other comparisons",
    finalTitle: "Try it on a real server",
    finalLead:
      "You start on free credit, with no card. If you would rather be walked through it, book a guided setup.",
    start: `Claim my ${EN.signupCredit} credit`,
    demo: "Guided setup",
    signUp: "/sign-up?plan=free",
    demoHref: "/demo",
    homeHref: "/",
  },
  fr: {
    home: "Accueil",
    hub: "Comparer",
    hubEyebrow: "Comparer",
    hubTitle: "TwinMCP, comparé honnêtement",
    hubLead:
      "Trois façons de donner des outils MCP à votre client IA, mises face à TwinMCP. Chaque page dit ce que l’autre option fait mieux, cite ses sources et les date.",
    hubFacts: ["Faits sourcés", "Aucune note", "Vérifié le"],
    cardsEyebrow: "Comparatifs",
    cardsTitle: "Choisissez le comparatif qui répond à votre question",
    read: "Lire le comparatif",
    isTitle: "Ce que TwinMCP est, et n’est pas",
    isEyebrow: "Sans détour",
    isHeading: "TwinMCP est",
    isNotHeading: "TwinMCP n’est pas",
    is: [
      "Un hébergeur de serveurs MCP : chaque serveur que vous créez tourne dans sa propre micro-VM isolée.",
      `Un catalogue de ${CATALOGUE_COUNT} serveurs MCP, plus vos propres paquets npm ou PyPI une fois votre compte rechargé, stdio compris.`,
      "Une URL par MCP ou par serveur, avec des clés API limitables au proxy MCP.",
      "Un paiement à l’usage sur un solde prépayé : appels d’outils et calcul sont facturés, sans abonnement, et les appels s’arrêtent à zéro.",
    ],
    isNot: [
      "Une plateforme d’intégration SaaS avec OAuth géré pour vos utilisateurs finaux.",
      "Certifié, ni adossé à un SLA.",
      "Un service où choisir la région de vos serveurs.",
      "Un registre ouvert de tous les serveurs MCP publiés.",
    ],
    side: "Côte à côte",
    sideTitle: (them: string) => `${them} et TwinMCP, critère par critère`,
    sideNote: "Les numéros entre crochets renvoient aux sources en bas de page.",
    criterion: "Critère",
    chooseEyebrow: "La réponse honnête",
    chooseTitle: "Lequel choisir ?",
    chooseUs: "Choisissez TwinMCP si…",
    faqEyebrow: "FAQ",
    faqTitle: "Les questions qu’on nous pose",
    faqDescription: "Une question manque ou une info a vieilli ? Écrivez à hello@twinmcp.fr.",
    sourcesEyebrow: "Sources",
    sourcesTitle: "D’où viennent les faits",
    checked: (date: string) => `vérifié le ${date}`,
    sourcesNote:
      "Les faits sur les tiers sont cités ou résumés à partir des pages ci-dessous, telles qu’elles se lisaient à la date indiquée. Les faits sur TwinMCP viennent de ses offres et de son code. Si une source a changé, la source fait foi : signalez-le à hello@twinmcp.fr et nous corrigerons cette page.",
    relatedTitle: "Pour aller plus loin",
    otherTitle: "Les autres comparatifs",
    finalTitle: "Essayez sur un vrai serveur",
    finalLead:
      "Vous démarrez avec du crédit offert, sans carte bancaire. Si vous préférez être guidé, réservez une installation accompagnée.",
    start: `Récupérer mes ${FR.signupCredit} offerts`,
    demo: "Installation accompagnée",
    signUp: "/fr/inscription?plan=free",
    demoHref: "/fr/demo",
    homeHref: "/fr",
  },
} as const;

function sourceAnchor(id: string): string {
  return `source-${id}`;
}

// ─── Shared pieces ─────────────────────────────────────────────────────────────

function Breadcrumbs({ locale, current }: { locale: Locale; current?: string }) {
  const t = COPY[locale];
  return (
    <nav
      aria-label={locale === "fr" ? "Fil d’Ariane" : "Breadcrumb"}
      className="text-sm text-muted-foreground"
    >
      <ol className="flex flex-wrap items-center gap-2">
        <li>
          <Link href={t.homeHref as Route} className="hover:text-foreground">
            {t.home}
          </Link>
        </li>
        <li aria-hidden>/</li>
        {current ? (
          <>
            <li>
              <Link href={comparePath(locale) as Route} className="hover:text-foreground">
                {t.hub}
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="font-medium text-foreground">
              {current}
            </li>
          </>
        ) : (
          <li aria-current="page" className="font-medium text-foreground">
            {t.hub}
          </li>
        )}
      </ol>
    </nav>
  );
}

function HeroActions({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  return (
    <>
      <Button asChild size="xl" className="w-full sm:w-auto">
        <Link href={t.signUp as Route} data-cta-location="compare_hero">
          {t.start}
        </Link>
      </Button>
      <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
        <Link href={t.demoHref as Route} data-cta-location="compare_hero_demo">
          {t.demo}
        </Link>
      </Button>
    </>
  );
}

// How a page was made (sources, date, no ratings), one fact per ruled row.
function FactRows({ facts }: { facts: string[] }) {
  return (
    <ul className="border-t border-foreground/80">
      {facts.map((f) => (
        <li
          key={f}
          className="border-b border-input py-4 font-display text-2xl tracking-tight text-foreground tabular-nums"
        >
          {f}
        </li>
      ))}
    </ul>
  );
}

function FinalCta({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  return (
    <ClosingBand
      title={t.finalTitle}
      body={t.finalLead}
      actions={
        <>
          <Button asChild size="xl" className="w-full sm:w-auto">
            <Link href={t.signUp as Route} data-cta-location="compare_final">
              {t.start}
            </Link>
          </Button>
          <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
            <Link href={t.demoHref as Route} data-cta-location="compare_final_demo">
              {t.demo}
            </Link>
          </Button>
        </>
      }
    />
  );
}

// The comparisons as an index: each one under a hairline, the other option's
// name set as a head, what the page settles under it, then the link.
function ComparisonCards({ locale, exclude }: { locale: Locale; exclude?: string }) {
  const t = COPY[locale];
  const list = COMPARISONS.filter((c) => c.slug !== exclude);
  return (
    <ul className={cn("grid gap-x-10", exclude ? "sm:grid-cols-2" : "md:grid-cols-3")}>
      {list.map((c) => (
        <li key={c.slug} className="border-t border-input">
          <Link
            href={comparePath(locale, c) as Route}
            className="group flex h-full flex-col rounded-sm py-6"
          >
            <span className="font-display text-3xl leading-tight tracking-tight text-foreground group-hover:text-brand">
              {c.them[locale]}
            </span>
            <span className="mt-1 text-sm text-muted-foreground">{c.eyebrow[locale]}</span>
            <span className="mt-4 flex-1 text-base leading-relaxed text-muted-foreground">
              {c.summary[locale]}
            </span>
            <span className="mt-5 text-sm font-medium text-brand underline-offset-4 group-hover:underline">
              {t.read}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// ─── Hub ───────────────────────────────────────────────────────────────────────

export function CompareHub({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const checked = formatCheckedOn(CHECKED_ON, locale);
  const facts = [t.hubFacts[0], t.hubFacts[1], `${t.hubFacts[2]} ${checked}`];
  return (
    <>
      <PageHero
        breadcrumbs={<Breadcrumbs locale={locale} />}
        title={t.hubTitle}
        lead={t.hubLead}
        actions={<HeroActions locale={locale} />}
        aside={<FactRows facts={facts} />}
      />

      <Section title={t.cardsTitle}>
        <ComparisonCards locale={locale} />
      </Section>

      <Section split bordered tone="alt" title={t.isTitle}>
        <div className="grid gap-12 md:grid-cols-2 md:gap-10">
          <div className="min-w-0">
            <h3 className="border-b border-foreground/80 pb-3 text-2xl text-foreground">
              {t.isHeading}
            </h3>
            <ul className="text-base leading-relaxed text-muted-foreground">
              {t.is.map((line) => (
                <li key={line} className="flex gap-3 border-b border-input py-4">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-success" aria-hidden />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0">
            <h3 className="border-b border-foreground/80 pb-3 text-2xl text-foreground">
              {t.isNotHeading}
            </h3>
            <ul className="text-base leading-relaxed text-muted-foreground">
              {t.isNot.map((line) => (
                <li key={line} className="flex gap-3 border-b border-input py-4">
                  <Minus className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <FinalCta locale={locale} />
    </>
  );
}

// ─── One comparison ────────────────────────────────────────────────────────────

function SourceMarks({ comparison, row }: { comparison: Comparison; row: CompareRow }) {
  if (row.sources.length === 0) return null;
  return (
    <>
      {row.sources.map((id) => {
        const num = sourceNumber(comparison, id);
        if (!num) return null;
        return (
          <a
            key={id}
            href={`#${sourceAnchor(id)}`}
            className="ml-1 rounded-sm align-super text-xs font-medium tabular-nums text-brand no-underline hover:underline"
          >
            [{num}]
          </a>
        );
      })}
    </>
  );
}

// The ledger: a real table from md up, ruled, no box; under md every row
// stacks into a block (criterion, then each option with its own small label)
// so nothing scrolls sideways at 375 px.
function Ledger({ locale, comparison }: { locale: Locale; comparison: Comparison }) {
  const t = COPY[locale];
  const them = comparison.them[locale];
  return (
    <table className="block w-full border-t border-foreground/80 text-left text-base tabular-nums md:table">
      <caption className="sr-only">{t.sideTitle(them)}</caption>
      <thead className="hidden md:table-header-group">
        <tr className="border-b border-input">
          <th scope="col" className="h-12 w-1/5 pr-6 text-sm font-medium text-muted-foreground">
            {t.criterion}
          </th>
          <th scope="col" className="h-12 w-2/5 pr-6 text-sm font-medium text-muted-foreground">
            {them}
          </th>
          <th scope="col" className="h-12 w-2/5 text-sm font-medium text-foreground">
            TwinMCP
          </th>
        </tr>
      </thead>
      <tbody className="block md:table-row-group">
        {comparison.rows.map((row) => (
          <tr key={row.id} className="block border-b border-input py-6 md:table-row md:py-0">
            <th
              scope="row"
              className="block text-base font-medium text-foreground md:table-cell md:py-6 md:pr-6 md:align-top"
            >
              {row.criterion[locale]}
            </th>
            <td className="mt-3 block leading-relaxed text-muted-foreground md:mt-0 md:table-cell md:py-6 md:pr-6 md:align-top">
              <span className="block text-sm font-medium text-muted-foreground md:hidden">
                {them}
              </span>
              {row.them[locale]}
              <SourceMarks comparison={comparison} row={row} />
            </td>
            <td className="mt-3 block leading-relaxed text-foreground md:mt-0 md:table-cell md:py-6 md:align-top">
              <span className="block text-sm font-medium text-foreground md:hidden">TwinMCP</span>
              {row.twinmcp[locale]}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function CompareDetail({ locale, comparison }: { locale: Locale; comparison: Comparison }) {
  const t = COPY[locale];
  const them = comparison.them[locale];
  const checked = formatCheckedOn(CHECKED_ON, locale);
  const notice = comparison.notice?.[locale];
  const facts =
    locale === "fr"
      ? [
          `${comparison.sources.length} source${comparison.sources.length > 1 ? "s" : ""}`,
          `Vérifié le ${checked}`,
          "Aucune note",
        ]
      : [
          `${comparison.sources.length} source${comparison.sources.length > 1 ? "s" : ""}`,
          `Checked ${checked}`,
          "No ratings",
        ];

  return (
    <>
      {/* Hero: the question and the actions on seven columns; how the page
          was made (sources, date, no ratings) on five. */}
      <PageHero
        breadcrumbs={<Breadcrumbs locale={locale} current={them} />}
        title={comparison.headline[locale]}
        lead={comparison.lead[locale]}
        actions={<HeroActions locale={locale} />}
        aside={<FactRows facts={facts} />}
      />

      <Section id="side-by-side" title={t.sideTitle(them)} description={t.sideNote}>
        {notice && (
          <div className="mb-10 flex max-w-4xl flex-col gap-2 border-l-2 border-info pl-4 text-base text-foreground sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <span>{notice.text}</span>
            {notice.link && (
              <Link
                href={notice.link.href as Route}
                className="inline-flex min-h-10 shrink-0 items-center font-medium text-brand underline-offset-4 hover:underline"
              >
                {notice.link.label}
              </Link>
            )}
          </div>
        )}
        <Ledger locale={locale} comparison={comparison} />
      </Section>

      <Section bordered tone="alt" title={t.chooseTitle}>
        <div className="grid gap-12 md:grid-cols-2 md:gap-10">
          <div className="min-w-0">
            <h3 className="border-b border-input pb-3 text-2xl text-foreground">
              {comparison.chooseThemTitle[locale]}
            </h3>
            <ul className="text-base leading-relaxed text-muted-foreground">
              {comparison.chooseThem[locale].map((line) => (
                <li key={line} className="border-b border-input py-4">
                  {line}
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0">
            <h3 className="border-b-2 border-foreground pb-3 text-2xl text-foreground">
              {t.chooseUs}
            </h3>
            <ul className="text-base leading-relaxed text-foreground">
              {comparison.chooseTwinmcp[locale].map((line) => (
                <li key={line} className="border-b border-input py-4">
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <div className="border-t border-border">
        <Faq
          locale={locale}
          id="faq"
          variant="list"
          items={comparison.faq[locale]}
          eyebrow={t.faqEyebrow}
          title={t.faqTitle}
          description={t.faqDescription}
        />
      </div>

      <Section split bordered id="sources" title={t.sourcesTitle} description={t.sourcesNote}>
        <ol className="border-t border-input">
          {comparison.sources.map((s, i) => (
            <li
              key={s.id}
              id={sourceAnchor(s.id)}
              className="grid scroll-mt-24 grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 border-b border-input py-4 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto] sm:items-baseline sm:gap-x-6"
            >
              <span className="text-sm font-medium tabular-nums text-foreground">[{i + 1}]</span>
              <span className="min-w-0">
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-sm font-medium text-brand underline underline-offset-4 hover:decoration-2"
                >
                  {s.label}
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
                </a>
                <span className="mt-1 block break-all font-mono text-xs text-muted-foreground">
                  {s.url}
                </span>
              </span>
              <span className="col-start-2 mt-1 text-sm tabular-nums text-muted-foreground sm:col-start-auto sm:mt-0">
                {t.checked(formatCheckedOn(s.checkedOn, locale))}
              </span>
            </li>
          ))}
        </ol>

        <h3 className="mt-12 font-sans text-base font-medium text-foreground">{t.relatedTitle}</h3>
        <ul className="mt-2">
          {comparison.related[locale].map((l) => (
            <li key={l.href}>
              <Link
                href={l.href as Route}
                className="inline-flex min-h-10 items-center font-medium text-brand underline-offset-4 hover:underline"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section split bordered tone="alt" title={t.otherTitle}>
        <ComparisonCards locale={locale} exclude={comparison.slug} />
      </Section>

      <FinalCta locale={locale} />
    </>
  );
}
