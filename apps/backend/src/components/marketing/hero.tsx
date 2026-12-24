import Link from "next/link";
import type { Route } from "next";
import { ArrowRight, Play, Monitor, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/locales";
import { FREE_MCP_LIMIT } from "@/components/pricing/pricing-data";
import { walletFacts } from "@/components/pricing/wallet-copy";
import { HeroConfigCard } from "./hero-config-card";
import { OfferBadge, OfferTerms, offerCopy } from "./offer-badge";
import { CATALOG_ROUNDED } from "@/lib/servers/catalog-size";

// The offer, in both languages. The hero and the closing block read the same
// table so the promise, the CTA and the terms never drift apart. The €10 shows
// four times above the fold (badge, H1, CTA, terms line) and every figure comes
// from the wallet facts (components/pricing/wallet-copy.ts): at zero, calls
// stop; nothing is billed beyond the balance.
const EN = walletFacts("en");
const FR = walletFacts("fr");

const COPY = {
  en: {
    titleLead: "Host any MCP server.",
    titleBefore: "Start with ",
    titleAccent: `${EN.signupCredit} free`,
    titleAfter: ".",
    lead: `${CATALOG_ROUNDED}+ ready-to-run MCPs, stdio included, each in its own isolated sandbox behind one URL. Paste it into Cursor, Claude, VS Code or any MCP client, and you’re live in about 2 minutes.`,
    secondary: `Browse ${CATALOG_ROUNDED}+ MCPs`,
    catalogue: "/servers",
    finalTitle: "Your first hosted MCP server, live in about 2 minutes.",
    finalBody: `Every new account gets ${EN.signupCredit} of free credit, valid ${EN.signupDays} days, no card: ${EN.creditServers} server with up to ${FREE_MCP_LIMIT} MCPs plus TwinMCP Docs.`,
    finalSecondary: "See pricing",
    pricing: "/plans",
    guidedLead: "Rather have it set up for you? ",
    guided: "Guided setup",
    guidedSetup: "/demo",
    // Hero v2 additions
    demoTitle: "See it in action",
    demoAriaLabel: "Watch TwinMCP dashboard demo",
    trustStats: [
      { value: `${CATALOG_ROUNDED}+`, label: "MCPs ready" },
      { value: "~2 min", label: "To live server" },
      { value: "0", label: "Dockerfiles to manage" },
      { value: "€0", label: "To start" },
    ],
  },
  fr: {
    titleLead: "Hébergez n’importe quel serveur MCP.",
    titleBefore: "",
    titleAccent: `${FR.signupCredit} offerts`,
    titleAfter: " pour démarrer.",
    lead: `Plus de ${CATALOG_ROUNDED} MCP prêts à l’emploi, stdio compris, chacun dans son propre sandbox isolé derrière une seule URL. Collez-la dans Cursor, Claude, VS Code ou tout client MCP : c’est en ligne en 2 minutes environ.`,
    secondary: `Voir les ${CATALOG_ROUNDED}+ MCP`,
    catalogue: "/fr/serveurs",
    finalTitle: "Votre premier serveur MCP hébergé, en ligne en 2 minutes environ.",
    finalBody: `Chaque nouveau compte reçoit ${FR.signupCredit} de crédit offert, valable ${FR.signupDays} jours, sans carte : ${FR.creditServers} serveur avec jusqu’à ${FREE_MCP_LIMIT} MCP plus TwinMCP Docs.`,
    finalSecondary: "Voir les tarifs",
    pricing: "/fr/tarifs",
    guidedLead: "Vous préférez qu’on l’installe pour vous ? ",
    guided: "Installation accompagnée",
    guidedSetup: "/fr/demo",
    // Hero v2 additions
    demoTitle: "Voir en action",
    demoAriaLabel: "Regarder la démo du tableau de bord TwinMCP",
    trustStats: [
      { value: `${CATALOG_ROUNDED}+`, label: "MCP prêts" },
      { value: "~2 min", label: "Serveur en ligne" },
      { value: "0", label: "Dockerfile à gérer" },
      { value: "0 €", label: "Pour commencer" },
    ],
  },
} as const;

// Copy column (badge, H1, lead, CTAs, terms) on the left from lg, the config
// card on the right; below lg everything stacks, centred, with the card after
// the CTA block so badge → terms stay above the fold at 390×844 and 1440×900.
//
// `#hero-cta` is what the sticky mobile CTA watches. CTA clicks are reported by
// the marketing header’s delegated listener (any element with
// `data-cta-location`), so this stays a server component.
export function Hero({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  const o = offerCopy(locale);
  return (
    <section className="bg-background relative overflow-hidden">
      {/* Subtle animated background - using brand tokens only */}
      <div className="absolute inset-0 -z-10 bg-primary/5" aria-hidden="true" />

      <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-14 pt-10 sm:px-6 md:pb-20 md:pt-16 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="flex min-w-0 flex-col items-center text-center lg:col-span-7 lg:items-start lg:text-left">
          <OfferBadge locale={locale} />

          <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            {t.titleLead}
            <br />
            {t.titleBefore}
            <span className="text-primary">{t.titleAccent}</span>
            {t.titleAfter}
          </h1>

          <p className="mt-5 max-w-xl text-lg text-muted-foreground md:text-xl">{t.lead}</p>

          {/* Primary CTA - single, prominent */}
          <div className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button asChild size="xl" className="w-full sm:w-auto group relative overflow-hidden">
              <Link
                id="hero-cta"
                href={o.signUpHref as Route}
                data-cta-location="hero_primary"
                className="flex items-center gap-2"
              >
                {o.cta}
                <ArrowRight
                  aria-hidden
                  className="group-hover:translate-x-1 transition-transform"
                />
                {/* Inside the Link: asChild (Radix Slot) takes exactly one child. */}
                <span
                  className="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-hidden="true"
                />
              </Link>
            </Button>

            {/* Secondary CTA - ghost style, less prominent */}
            <Button asChild size="xl" variant="ghost" className="w-full sm:w-auto">
              <Link
                href={t.catalogue as Route}
                data-cta-location="hero_secondary"
                className="flex items-center gap-2"
              >
                <Monitor className="h-4 w-4" aria-hidden />
                {t.secondary}
              </Link>
            </Button>
          </div>

          {/* Demo video placeholder - animated screenshot */}
          <div className="mt-8 relative" data-sticky-cta-hide>
            <button
              type="button"
              className="group relative w-full max-w-2xl aspect-video rounded-2xl border border-border bg-surface-alt overflow-hidden transition-all hover:border-brand/50 hover:shadow-lg hover:shadow-brand/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              aria-label={t.demoAriaLabel}
              data-cta-location="hero_demo"
            >
              {/* Animated background placeholder simulating dashboard */}
              <div className="absolute inset-0 bg-primary/10 animate-pulse" aria-hidden="true" />

              {/* Play button overlay */}
              <div className="absolute inset-0 flex items-center justify-center z-10">
                <div className="group relative flex h-16 w-16 items-center justify-center rounded-full bg-background/80 backdrop-blur-sm border border-border/50 text-primary transition-all hover:scale-110 hover:bg-primary hover:text-primary-foreground">
                  <Play className="h-8 w-8 ml-1" aria-hidden />
                  {/* Ripple effect */}
                  <span
                    className="absolute inset-0 rounded-full bg-primary/30 animate-ping opacity-0 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Caption */}
              <div className="absolute bottom-4 left-4 right-4 z-10">
                <p className="text-center text-sm font-medium text-foreground/90 bg-background/80 backdrop-blur-sm px-3 py-1.5 rounded-full inline-block mx-auto">
                  {t.demoTitle}
                </p>
              </div>
            </button>
          </div>

          {/* Trust stats bar */}
          <div
            className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-4 text-center lg:justify-start"
            role="list"
            aria-label="Key metrics"
          >
            {t.trustStats.map((stat, i) => (
              <div key={stat.label} className="flex flex-col items-center gap-1" role="listitem">
                <span className="font-display text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {stat.value}
                </span>
                <span className="text-xs text-muted-foreground">{stat.label}</span>
                {i < t.trustStats.length - 1 && (
                  <span className="h-4 w-px bg-border mx-2 hidden sm:block" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>

          <OfferTerms locale={locale} className="mt-5 lg:justify-start" />
        </div>

        {/* Right side: HeroConfigCard with enhanced visual */}
        <div className="min-w-0 lg:col-span-5 relative">
          <div className="relative rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
            {/* Subtle top accent bar */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-primary" aria-hidden="true" />
            <HeroConfigCard locale={locale} />
          </div>

          {/* Floating trust badges */}
          <div
            className="absolute -bottom-6 -right-6 flex flex-col gap-2 sm:flex-row lg:bottom-6 lg:right-6 pointer-events-none"
            aria-hidden="true"
          >
            <div className="flex items-center gap-2 rounded-xl bg-background/80 backdrop-blur-sm border border-border/50 px-4 py-2 shadow-lg">
              <CheckCircle2 className="h-5 w-5 text-success" />
              <span className="text-sm font-medium text-foreground">SOC2 ready</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-background/80 backdrop-blur-sm border border-border/50 px-4 py-2 shadow-lg">
              <CheckCircle2 className="h-5 w-5 text-success" />
              <span className="text-sm font-medium text-foreground">GDPR compliant</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// The closing block restates the offer and the terms on the surface-band (no
// navy panel: a rose button on navy fails contrast). Its section is marked
// `data-sticky-cta-hide`, so the sticky mobile bar steps aside while it shows.
export function FinalCta({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  const o = offerCopy(locale);
  return (
    <section data-sticky-cta-hide className="bg-background py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-col items-center rounded-3xl bg-surface-band p-8 text-center md:p-14">
          <OfferBadge locale={locale} tone="solid" />
          <h2 className="mt-5 max-w-2xl font-display text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            {t.finalTitle}
          </h2>
          <p className="mt-4 max-w-2xl text-base text-muted-foreground md:text-lg">{t.finalBody}</p>
          <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
            <Button asChild size="xl" className="w-full sm:w-auto">
              <Link href={o.signUpHref as Route} data-cta-location="final">
                {o.cta}
                <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
              <Link href={t.pricing as Route} data-cta-location="final_secondary">
                {t.finalSecondary}
              </Link>
            </Button>
          </div>
          {/* Quiet third way in for teams that want it done for them (/demo · /fr/demo). */}
          <p className="mt-5 text-sm text-muted-foreground">
            {t.guidedLead}
            <Link
              href={t.guidedSetup as Route}
              data-cta-location="final_guided_setup"
              className="font-medium text-brand underline underline-offset-4 hover:no-underline"
            >
              {t.guided}
            </Link>
          </p>
          <OfferTerms locale={locale} className="mt-5" />
        </div>
      </div>
    </section>
  );
}
