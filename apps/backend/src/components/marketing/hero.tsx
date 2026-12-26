import Link from "next/link";
import type { Route } from "next";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/locales";
import { FREE_MCP_LIMIT } from "@/components/pricing/pricing-data";
import { walletFacts } from "@/components/pricing/wallet-copy";
import { HeroScene } from "./hero-scene";
import { OfferTerms, offerCopy } from "./offer-badge";
import { CATALOG_ROUNDED } from "@/lib/servers/catalog-size";

// The offer, in both languages. The hero and the closing block read the same
// table so the promise, the CTA and the terms never drift apart. The H1 says
// what the visitor gets (their tools, usable by their AI) and what we do (host
// the MCP servers); the credit is in the CTA, the terms line and the header.
// Every figure comes from the wallet facts (components/pricing/wallet-copy.ts): at zero, calls
// stop; nothing is billed beyond the balance.
const EN = walletFacts("en");
const FR = walletFacts("fr");

const COPY = {
  en: {
    titleLead: "Plug your tools into your AI.",
    titleAfter: "We host the MCP servers.",
    lead: `Pick from ${CATALOG_ROUNDED}+ ready-to-run MCPs, paste one URL into Cursor, Claude, VS Code or any MCP client, and your AI can use them. Live in about 2\u00a0minutes, with no server to manage.`,
    secondary: `Browse ${CATALOG_ROUNDED}+ MCPs`,
    catalogue: "/servers",
    finalTitle: "Your first hosted MCP server, live in about 2\u00a0minutes.",
    finalBody: `Every new account gets ${EN.signupCredit} of free credit, valid ${EN.signupDays} days, no card: ${EN.creditServers} server with up to ${FREE_MCP_LIMIT} MCPs plus TwinMCP Docs.`,
    finalSecondary: "See pricing",
    pricing: "/plans",
    guidedLead: "Rather have it set up for you? ",
    guided: "Guided setup",
    guidedSetup: "/demo",
  },
  fr: {
    titleLead: "Branchez vos outils à votre IA.",
    titleAfter: "Nous hébergeons les serveurs MCP.",
    lead: `Choisissez parmi plus de ${CATALOG_ROUNDED} MCP prêts à l’emploi, collez une URL dans Cursor, Claude, VS Code ou tout client MCP, et votre IA s’en sert. En ligne en 2\u00a0minutes environ, sans serveur à gérer.`,
    secondary: `Voir les ${CATALOG_ROUNDED}+ MCP`,
    catalogue: "/fr/serveurs",
    finalTitle: "Votre premier serveur MCP hébergé, en ligne en 2\u00a0minutes environ.",
    finalBody: `Chaque nouveau compte reçoit ${FR.signupCredit} de crédit offert, valable ${FR.signupDays} jours, sans carte : ${FR.creditServers} serveur avec jusqu’à ${FREE_MCP_LIMIT} MCP plus TwinMCP Docs.`,
    finalSecondary: "Voir les tarifs",
    pricing: "/fr/tarifs",
    guidedLead: "Vous préférez qu’on l’installe pour vous ? ",
    guided: "Installation accompagnée",
    guidedSetup: "/fr/demo",
  },
} as const;

// Settled hero (Hallmark redesign): the head, the lead, the two actions and
// the terms on six columns, an AI client using a hosted MCP on the other six,
// centred in one screen. The head is one colour and one weight; the offer lives
// in the primary action and in the terms line under it.
//
// `#hero-cta` is what the sticky mobile CTA watches. CTA clicks are reported by
// the marketing header’s delegated listener (any element with
// `data-cta-location`), so this stays a server component.
export function Hero({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  const o = offerCopy(locale);
  return (
    <section className="bg-background">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-10 sm:px-6 md:pb-20 md:pt-14 lg:min-h-[44rem] lg:grid-cols-12 lg:items-center lg:gap-x-10 lg:py-16">
        <div className="flex min-w-0 flex-col lg:col-span-6">
          <h1 className="text-[2.75rem] leading-[1.03] text-foreground sm:text-6xl lg:text-[3.5rem] xl:text-[3.75rem]">
            {t.titleLead} {t.titleAfter}
          </h1>

          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-muted-foreground">
            {t.lead}
          </p>

          <div className="mt-9 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button asChild size="xl" className="w-full sm:w-auto">
              <Link id="hero-cta" href={o.signUpHref as Route} data-cta-location="hero_primary">
                {o.cta}
              </Link>
            </Button>
            <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
              <Link href={t.catalogue as Route} data-cta-location="hero_secondary">
                {t.secondary}
              </Link>
            </Button>
          </div>

          <OfferTerms
            locale={locale}
            className="mt-6 grid grid-cols-1 justify-start gap-x-8 gap-y-2 sm:grid-cols-[repeat(2,max-content)]"
          />
        </div>

        <div className="min-w-0 lg:col-span-6">
          <HeroScene locale={locale} />
        </div>
      </div>
    </section>
  );
}

// The close restates the offer and the terms on the surface band (no navy
// panel: a rose button on navy fails contrast): the statement large on the
// left, the actions and the terms on the right. Its section is marked
// `data-sticky-cta-hide`, so the sticky mobile bar steps aside while it shows.
export function FinalCta({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  const o = offerCopy(locale);
  return (
    <section
      data-sticky-cta-hide
      data-final-cta
      className="border-t border-border bg-surface-band py-20 md:py-28"
    >
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-x-10">
        <div className="min-w-0 lg:col-span-7">
          <h2 className="max-w-[18ch] text-4xl leading-[1.05] text-foreground md:text-5xl">
            {t.finalTitle}
          </h2>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">{t.finalBody}</p>
        </div>
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
          <div className="flex w-full flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
            <Button asChild size="xl" className="w-full sm:w-auto">
              <Link href={o.signUpHref as Route} data-cta-location="final">
                {o.cta}
              </Link>
            </Button>
            <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
              <Link href={t.pricing as Route} data-cta-location="final_secondary">
                {t.finalSecondary}
              </Link>
            </Button>
          </div>
          <OfferTerms
            locale={locale}
            className="grid grid-cols-1 justify-start gap-x-8 gap-y-2 sm:grid-cols-[repeat(2,max-content)]"
          />
          {/* Quiet third way in for teams that want it done for them (/demo · /fr/demo). */}
          <p className="text-sm text-muted-foreground">
            {t.guidedLead}
            <Link
              href={t.guidedSetup as Route}
              data-cta-location="final_guided_setup"
              className="font-medium text-brand underline underline-offset-4 hover:no-underline"
            >
              {t.guided}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
