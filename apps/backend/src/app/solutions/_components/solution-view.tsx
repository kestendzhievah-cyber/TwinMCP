import Link from "next/link";
import type { Route } from "next";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/marketing/section";
import { PageHero } from "@/components/marketing/page-hero";
import { cn } from "@/lib/utils";
import { Faq } from "@/components/marketing/faq";
import { JsonLd } from "@/components/seo/json-ld";
import { FREE_MCP_LIMIT } from "@/components/pricing/pricing-data";
import {
  FUNDED_UNLOCKS,
  SIGNUP_OFFER,
  WALLET_SUMMARY,
  walletFacts,
} from "@/components/pricing/wallet-copy";
import { BrandLogo, hasBrandLogo } from "@/components/brand/brand-logo";
import { getServerBySlug } from "@/lib/servers/catalog";
import { breadcrumbListSchema, faqPageSchema, itemListSchema } from "@/lib/seo/schema";
import type { Locale } from "@/lib/i18n/locales";
import {
  SOLUTIONS,
  SOLUTIONS_INDEX_PATHS,
  guidedSetupHref,
  mcpsNeedingInput,
  signUpHref,
  solutionMcps,
  solutionPath,
  type Solution,
} from "@/lib/solutions/data";

// Segment pages (EN /solutions, FR /fr/solutions). The page files only add
// metadata; all copy lives in lib/solutions/data.ts (facts policy there) and
// the price facts below come from the wallet price list (lib/wallet/pricing.ts
// through components/pricing/wallet-copy.ts), never typed by hand. No SLA,
// region or certification claim.

const PRICING_HREF: Record<Locale, string> = { en: "/plans", fr: "/fr/tarifs" };

const EN = walletFacts("en");
const FR = walletFacts("fr");

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
const LINK = `rounded-sm font-medium text-brand underline-offset-4 hover:underline ${FOCUS}`;

const UI = {
  en: {
    home: "Home",
    solutions: "Solutions",
    indexEyebrow: "Solutions",
    indexTitle: "An MCP stack for each team",
    indexLead:
      "Starting packs of hosted MCP servers, each aimed at one kind of team. Install a pack yourself on your free credit, or have us set it up for you on your own account.",
    indexCta: "See the pack",
    mcpCount: (n: number) => `${n} MCP${n > 1 ? "s" : ""}`,
    noKey: "No API key to bring",
    toBring: (n: number) => `${n} setting${n > 1 ? "s" : ""} to provide`,
    fitsFree: "Fits on the free-credit server",
    requestSetup: "Request a guided setup",
    startFree: `Claim my ${EN.signupCredit} credit`,
    problemEyebrow: "The problem",
    problemTitle: "Why this pack",
    forWhom: "Who it is for",
    packEyebrow: "The pack",
    packTitle: "What is in it",
    packHead: ["MCP", "What it does"],
    youBring: "You provide",
    nothing: "Nothing",
    catalogLink: "Details",
    bringEyebrow: "Before you start",
    bringTitle: "What you bring",
    bringNone:
      "Nothing beyond your TwinMCP account: every MCP in this pack installs without an API key or setting.",
    bringSome:
      "Settings are typed in when you install the MCP from your dashboard. Secret values are encrypted at rest with AES-256-GCM.",
    promptsEyebrow: "In practice",
    promptsTitle: "What you can ask your assistant",
    promptsLead:
      "Example requests the tools of this pack can carry out. Your AI client decides which tool to call.",
    uses: "Uses",
    needsFiles: "Needs a repository or files already in your box",
    pathsEyebrow: "Two ways to set it up",
    pathsTitle: "Do it yourself, or have it set up for you",
    diy: {
      name: "Do it yourself",
      steps: [
        `Create your TwinMCP account: ${SIGNUP_OFFER.en}.`,
        "Create a server, then install each MCP of the pack from the catalogue in your dashboard.",
        "Copy the configuration from the server's Connect panel into your AI client, with your API key.",
      ],
      pro: "See prices",
    },
    guided: {
      name: "Guided setup",
      body: "We create the server and install this pack on your account, configure the MCPs that need settings, and connect your AI client with you. Every action we take is written to your audit log.",
      cta: "Request a guided setup",
    },
    priceLine: "Pay as you go; guided setup quoted after a short call.",
    planFacts: () => `${WALLET_SUMMARY.en} ${FUNDED_UNLOCKS.en}`,
    faqEyebrow: "FAQ",
    faqTitle: "Questions about this pack",
    otherEyebrow: "Other packs",
    otherTitle: "Other teams, other stacks",
  },
  fr: {
    home: "Accueil",
    solutions: "Solutions",
    indexEyebrow: "Solutions",
    indexTitle: "Une stack MCP pour chaque équipe",
    indexLead:
      "Des packs de départ de serveurs MCP hébergés, chacun pensé pour un type d’équipe. Installez un pack vous-même avec votre crédit offert, ou laissez-nous l’installer pour vous, sur votre propre compte.",
    indexCta: "Voir le pack",
    mcpCount: (n: number) => `${n} MCP`,
    noKey: "Aucune clé API à fournir",
    toBring: (n: number) => `${n} paramètre${n > 1 ? "s" : ""} à fournir`,
    fitsFree: "Tient sur le serveur du crédit offert",
    requestSetup: "Demander une installation",
    startFree: `Récupérer mes ${FR.signupCredit} offerts`,
    problemEyebrow: "Le problème",
    problemTitle: "Pourquoi ce pack",
    forWhom: "Pour qui",
    packEyebrow: "Le pack",
    packTitle: "Ce qu’il contient",
    packHead: ["MCP", "Ce qu’il fait"],
    youBring: "À fournir",
    nothing: "Rien",
    catalogLink: "Détails",
    bringEyebrow: "Avant de commencer",
    bringTitle: "Ce que vous apportez",
    bringNone:
      "Rien d’autre que votre compte TwinMCP : chaque MCP de ce pack s’installe sans clé API ni paramètre.",
    bringSome:
      "Les paramètres se saisissent à l’installation du MCP, depuis votre tableau de bord. Les valeurs secrètes sont chiffrées au repos en AES-256-GCM.",
    promptsEyebrow: "En pratique",
    promptsTitle: "Ce que vous pouvez demander à votre assistant",
    promptsLead:
      "Des exemples de demandes que les outils de ce pack savent traiter. C’est votre client IA qui choisit l’outil à appeler.",
    uses: "Utilise",
    needsFiles: "Nécessite un dépôt ou des fichiers déjà présents dans votre box",
    pathsEyebrow: "Deux façons de l’installer",
    pathsTitle: "Vous-même, ou avec nous",
    diy: {
      name: "Vous-même",
      steps: [
        `Créez votre compte TwinMCP : ${SIGNUP_OFFER.fr}.`,
        "Créez un serveur, puis installez chaque MCP du pack depuis le catalogue de votre tableau de bord.",
        "Copiez la configuration du panneau Connect du serveur dans votre client IA, avec votre clé API.",
      ],
      pro: "Voir les tarifs",
    },
    guided: {
      name: "Installation accompagnée",
      body: "Nous créons le serveur et installons ce pack sur votre compte, configurons les MCP qui demandent des paramètres et connectons votre client IA avec vous. Chacune de nos actions est inscrite dans votre journal d’audit.",
      cta: "Demander une installation",
    },
    priceLine: "Paiement à l’usage ; installation accompagnée chiffrée après un court appel.",
    planFacts: () => `${WALLET_SUMMARY.fr} ${FUNDED_UNLOCKS.fr}`,
    faqEyebrow: "FAQ",
    faqTitle: "Questions sur ce pack",
    otherEyebrow: "Autres packs",
    otherTitle: "D’autres équipes, d’autres stacks",
  },
} as const;

/** The pack facts ("3 MCPs", "No API key to bring"…), one per line. */
function packFacts(solution: Solution, locale: Locale): string[] {
  const t = UI[locale];
  const mcps = solutionMcps(solution);
  const needing = mcpsNeedingInput(solution);
  const facts: string[] = [t.mcpCount(mcps.length)];
  facts.push(needing.length === 0 ? t.noKey : t.toBring(needing.length));
  if (mcps.length <= FREE_MCP_LIMIT) facts.push(t.fitsFree);
  return facts;
}

/** "Label: value" with the French thin space before the colon. */
function colon(locale: Locale) {
  return locale === "fr" ? "\u202f: " : ": ";
}

/** The pack facts, one per line under a hairline. */
function FactList({ items, className }: { items: string[]; className?: string }) {
  return (
    <ul
      className={cn("flex flex-col gap-1.5 text-sm tabular-nums text-muted-foreground", className)}
    >
      {items.map((f) => (
        <li key={f}>{f}</li>
      ))}
    </ul>
  );
}

// ─── Index ───────────────────────────────────────────────────────────────────

export function SolutionsIndexView({ locale }: { locale: Locale }) {
  const t = UI[locale];
  const indexPath = SOLUTIONS_INDEX_PATHS[locale];
  return (
    <>
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: t.home, url: locale === "fr" ? "/fr" : "/" },
            { name: t.solutions, url: indexPath },
          ]),
          itemListSchema(
            SOLUTIONS.map((s) => ({ name: s[locale].title, url: solutionPath(s, locale) }))
          ),
        ]}
      />
      <PageHero title={t.indexTitle} lead={t.indexLead} />

      {/* The packs as an index: what it is and what is in it on seven columns,
          who it is for and what it asks of you on the last four. */}
      <section className="w-full py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ul className="border-t border-input">
            {SOLUTIONS.map((s) => {
              const c = s[locale];
              return (
                <li
                  key={s.bundleId}
                  className="grid gap-6 border-b border-input py-10 md:py-12 lg:grid-cols-12 lg:gap-x-10"
                >
                  <div className="min-w-0 lg:col-span-7">
                    <h2 className="max-w-[24ch] font-display text-3xl leading-tight tracking-tight">
                      <Link
                        href={solutionPath(s, locale) as Route}
                        className={`rounded-sm hover:text-brand ${FOCUS}`}
                      >
                        {c.title}
                      </Link>
                    </h2>
                    <p className="mt-4 max-w-[58ch] text-base leading-relaxed text-muted-foreground md:text-lg">
                      {c.lead}
                    </p>
                    <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
                      {solutionMcps(s).map((m) => (
                        <li key={m.slug} className="inline-flex items-center gap-2">
                          {hasBrandLogo(m.slug) ? (
                            <BrandLogo slug={m.slug} size={16} decorative />
                          ) : null}
                          <code className="font-mono text-sm text-foreground">{m.slug}</code>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex min-w-0 flex-col gap-4 lg:col-span-4 lg:col-start-9 lg:pt-1.5">
                    <p className="text-base font-medium text-foreground">{c.eyebrow}</p>
                    <FactList items={packFacts(s, locale)} />
                    <Link
                      href={solutionPath(s, locale) as Route}
                      className={`inline-flex min-h-10 w-fit items-center text-sm ${LINK}`}
                      data-cta-location={`solutions_index_${s.bundleId}`}
                    >
                      {t.indexCta}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-10 max-w-[68ch] text-sm tabular-nums text-muted-foreground">
            {t.priceLine} {t.planFacts()}
          </p>
        </div>
      </section>
    </>
  );
}

// ─── Detail ──────────────────────────────────────────────────────────────────

export function SolutionView({ solution, locale }: { solution: Solution; locale: Locale }) {
  const t = UI[locale];
  const c = solution[locale];
  const mcps = solutionMcps(solution);
  const needing = mcpsNeedingInput(solution);
  const path = solutionPath(solution, locale);
  const demoHref = guidedSetupHref(solution, locale);
  const others = SOLUTIONS.filter((s) => s.bundleId !== solution.bundleId);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: t.home, url: locale === "fr" ? "/fr" : "/" },
            { name: t.solutions, url: SOLUTIONS_INDEX_PATHS[locale] },
            { name: c.name, url: path },
          ]),
          faqPageSchema([...c.faq]),
        ]}
      />

      {/* Hero: the pack's promise and its one action on seven columns; the
          pack itself (who it is for, its MCPs, what it asks) on five. */}
      <PageHero
        title={c.title}
        lead={c.lead}
        actions={
          <>
            <Button asChild size="xl" className="w-full sm:w-auto">
              <Link
                href={signUpHref(locale, "free") as Route}
                data-cta-location={`solution_hero_${solution.bundleId}`}
              >
                {t.startFree}
              </Link>
            </Button>
            <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
              <Link
                href={demoHref as Route}
                data-cta-location={`solution_hero_guided_${solution.bundleId}`}
              >
                {t.requestSetup}
              </Link>
            </Button>
          </>
        }
        aside={
          <div className="border-t border-foreground/80 pt-4">
            <p className="text-base font-medium text-foreground">{c.eyebrow}</p>
            <ul className="mt-4 border-t border-input">
              {mcps.map((m) => (
                <li
                  key={m.slug}
                  className="flex min-w-0 items-center gap-3 border-b border-input py-3"
                >
                  {hasBrandLogo(m.slug) ? <BrandLogo slug={m.slug} size={20} decorative /> : null}
                  <span className="truncate text-base text-foreground">{m.name}</span>
                  <code className="ml-auto shrink-0 font-mono text-sm text-muted-foreground">
                    {m.slug}
                  </code>
                </li>
              ))}
            </ul>
            <FactList items={packFacts(solution, locale)} className="mt-4" />
          </div>
        }
      />

      <Section split title={t.problemTitle}>
        {c.problem.map((p) => (
          <p
            key={p}
            className="mt-5 max-w-[62ch] text-lg leading-relaxed text-muted-foreground first:mt-0"
          >
            {p}
          </p>
        ))}
        <div className="mt-10 max-w-[62ch] border-t border-input pt-6">
          <h3 className="font-sans text-base font-medium text-foreground">{t.forWhom}</h3>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">{c.audience}</p>
        </div>
      </Section>

      <Section split bordered tone="alt" title={t.packTitle}>
        <div
          aria-hidden
          className="hidden pb-3 text-sm font-medium text-muted-foreground sm:grid sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] sm:gap-8"
        >
          <span>{t.packHead[0]}</span>
          <span>{t.packHead[1]}</span>
        </div>
        <ul className="border-t border-input">
          {mcps.map((m) => {
            // Link to the catalogue page when one exists (EN content only).
            const detail = locale === "en" && getServerBySlug(m.slug);
            return (
              <li
                key={m.slug}
                className="grid gap-3 border-b border-input py-6 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] sm:gap-8"
              >
                <div className="min-w-0">
                  <span className="flex items-center gap-2">
                    {hasBrandLogo(m.slug) ? <BrandLogo slug={m.slug} size={18} decorative /> : null}
                    <strong className="text-base font-medium text-foreground">{m.name}</strong>
                  </span>
                  <code className="mt-1 block font-mono text-sm text-muted-foreground">
                    {m.slug}
                  </code>
                </div>
                <div className="min-w-0">
                  <p className="text-base leading-relaxed text-muted-foreground">
                    {m.description[locale]}
                  </p>
                  <p className="mt-3 text-sm">
                    <span className="text-muted-foreground">
                      {t.youBring}
                      {colon(locale)}
                    </span>
                    <span className={m.needs ? "text-foreground" : "text-muted-foreground"}>
                      {m.needs ? m.needs[locale] : t.nothing}
                    </span>
                  </p>
                  {detail && (
                    <Link
                      href={`/servers/${m.slug}` as Route}
                      className={`mt-1 inline-flex min-h-10 items-center text-sm ${LINK}`}
                    >
                      {t.catalogLink}
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section split bordered title={t.bringTitle}>
        {needing.length === 0 ? (
          <p className="max-w-[62ch] text-lg leading-relaxed text-muted-foreground">
            {t.bringNone}
          </p>
        ) : (
          <>
            <ul className="border-t border-input">
              {needing.map((m) => (
                <li key={m.slug} className="border-b border-input py-4">
                  <span className="block text-base font-medium text-foreground">{m.name}</span>
                  <span className="mt-1 block text-base text-muted-foreground">
                    {m.needs?.[locale]}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-5 max-w-[62ch] text-base text-muted-foreground">{t.bringSome}</p>
          </>
        )}
        {c.notes.length > 0 && (
          <ul className="mt-8 flex max-w-[62ch] flex-col gap-3">
            {c.notes.map((n) => (
              <li
                key={n}
                className="flex gap-3 border-t border-input pt-4 text-sm leading-relaxed text-muted-foreground"
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden />
                <span>{n}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section split bordered tone="alt" title={t.promptsTitle} description={t.promptsLead}>
        <ul className="border-t border-input">
          {c.prompts.map((p) => (
            <li key={p.text} className="border-b border-input py-6">
              <p className="max-w-[60ch] text-lg leading-relaxed text-foreground">
                <q>{p.text}</q>
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {t.uses}
                {colon(locale)}
                <code className="font-mono text-sm">{p.uses.join(", ")}</code>
              </p>
              {p.needsFiles && <p className="mt-1 text-sm text-muted-foreground">{t.needsFiles}</p>}
            </li>
          ))}
        </ul>
      </Section>

      <Section split bordered title={t.pathsTitle}>
        <div className="grid gap-12 md:grid-cols-2 md:gap-0 md:divide-x md:divide-input">
          <div className="flex min-w-0 flex-col md:pr-8">
            <h3 className="text-2xl leading-snug text-foreground">{t.diy.name}</h3>
            <ol className="mt-5 flex-1 border-t border-input">
              {t.diy.steps.map((step, i) => (
                <li
                  key={step}
                  className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-b border-input py-4 text-base text-muted-foreground"
                >
                  <span
                    aria-hidden
                    className="font-display text-2xl leading-none text-foreground tabular-nums"
                  >
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row md:flex-col lg:flex-row">
              <Button asChild size="lg">
                <Link
                  href={signUpHref(locale, "free") as Route}
                  data-cta-location={`solution_diy_free_${solution.bundleId}`}
                >
                  {t.startFree}
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link
                  href={PRICING_HREF[locale] as Route}
                  data-cta-location={`solution_diy_pricing_${solution.bundleId}`}
                >
                  {t.diy.pro}
                </Link>
              </Button>
            </div>
          </div>
          <div className="flex min-w-0 flex-col md:pl-8">
            <h3 className="text-2xl leading-snug text-foreground">{t.guided.name}</h3>
            <p className="mt-5 flex-1 border-t border-input pt-4 text-base leading-relaxed text-muted-foreground">
              {t.guided.body}
            </p>
            <div className="mt-6">
              <Button asChild size="lg" variant="outline">
                <Link
                  href={demoHref as Route}
                  data-cta-location={`solution_guided_${solution.bundleId}`}
                >
                  {t.guided.cta}
                </Link>
              </Button>
            </div>
          </div>
        </div>
        <div className="mt-12 border-t border-input pt-6">
          <p className="text-lg font-medium text-foreground">{t.priceLine}</p>
          <p className="mt-2 max-w-[68ch] text-sm tabular-nums text-muted-foreground">
            {t.planFacts()}
          </p>
        </div>
      </Section>

      <div className="border-t border-border">
        <Faq
          locale={locale}
          items={[...c.faq]}
          eyebrow={t.faqEyebrow}
          title={t.faqTitle}
          id="solution-faq"
          description=""
          variant="list"
        />
      </div>

      <Section split bordered tone="alt" title={t.otherTitle}>
        <ul className="grid gap-x-10 sm:grid-cols-2">
          {others.map((s) => (
            <li key={s.bundleId} className="border-t border-input">
              <Link
                href={solutionPath(s, locale) as Route}
                className={`group block rounded-sm py-5 ${FOCUS}`}
              >
                <span className="block font-display text-2xl leading-snug tracking-tight text-brand underline decoration-brand/30 underline-offset-[6px] group-hover:decoration-brand">
                  {s[locale].name}
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {s[locale].eyebrow}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
