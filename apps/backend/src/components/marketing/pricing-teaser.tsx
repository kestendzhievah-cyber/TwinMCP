import Link from "next/link";
import type { Route } from "next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Locale } from "@/lib/i18n/locales";
import { CostEstimator } from "@/components/pricing/cost-estimator";
import {
  FUNDED_UNLOCKS,
  PRICE_TABLE,
  count,
  eurAmount,
  walletFacts,
} from "@/components/pricing/wallet-copy";
import { OfferTerms, offerCopy } from "./offer-badge";

// The price list and a compact estimator, side by side. Prices come from
// lib/wallet/pricing.ts through wallet-copy.ts; the estimator reuses
// estimateMonthly(), so this block holds no pricing formula of its own.
// No subscription: one prepaid balance, before and after its first top-up.
const EN = walletFacts("en");
const FR = walletFacts("fr");

function sentence(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const COPY = {
  en: {
    eyebrow: "Pricing",
    title: "Pay only for what you use",
    listLabel: "Price list",
    rows: [
      { label: "Tool calls", value: `${EN.per1000Calls} per ${count(1000, "en")}` },
      {
        label: "Compute",
        value: `${EN.cpuHour.small} per active CPU-hour (small server)`,
      },
    ],
    larger: `${sentence(EN.largerSizes)}.`,
    topups: `Top up from ${EN.minTopup} (${EN.presets.join(", ")}), up to ${EN.maxTopup}. No subscription.`,
    unlocks: FUNDED_UNLOCKS.en,
    footnote: `At ${eurAmount(0, "en")}, tool calls stop and servers pause; metered compute may run up to ${EN.overdraft} below zero first. Nothing is charged to a card unless you turn on auto-recharge.`,
    funded: "Start, then top up",
    full: "See full pricing",
    pricing: "/plans",
  },
  fr: {
    eyebrow: "Tarifs",
    title: "Payez uniquement ce que vous utilisez",
    listLabel: "Grille tarifaire",
    rows: [
      { label: "Appels d’outils", value: `${FR.per1000Calls} les ${count(1000, "fr")}` },
      {
        label: "Calcul",
        value: `${FR.cpuHour.small} par heure de CPU actif (petit serveur)`,
      },
    ],
    larger: `${sentence(FR.largerSizes)}.`,
    topups: `Recharge dès ${FR.minTopup} (${PRICE_TABLE.topupPresetsEur.map((v) => count(v, "fr")).join(", ")} €), jusqu’à ${FR.maxTopup}. Sans abonnement.`,
    unlocks: FUNDED_UNLOCKS.fr,
    footnote: `À ${eurAmount(0, "fr")}, les appels s’arrêtent et les serveurs se mettent en pause ; le calcul mesuré peut descendre jusqu’à ${FR.overdraft} sous zéro avant. Rien n’est prélevé sur une carte sauf si vous activez la recharge automatique.`,
    funded: "Commencer, puis recharger",
    full: "Voir les tarifs",
    pricing: "/fr/tarifs",
  },
} as const;

// Price list on the left as hairline rows, the estimator on the right in the
// one card of the section (it is a working control), its action under it.
export function PricingTeaser({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  const o = offerCopy(locale);
  return (
    <section
      id="pricing"
      aria-labelledby="pricing-title"
      className="scroll-mt-20 bg-background py-24 md:py-32"
    >
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-x-10">
        <div className="flex min-w-0 flex-col lg:col-span-5">
          <h2
            id="pricing-title"
            className="max-w-[14ch] text-4xl leading-[1.05] text-foreground md:text-5xl"
          >
            {t.title}
          </h2>
          <h3 className="sr-only">{t.listLabel}</h3>
          <dl className="mt-10 border-t border-input">
            {t.rows.map((r) => (
              <div
                key={r.label}
                className="flex flex-col gap-1 border-b border-input py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              >
                <dt className="text-base text-muted-foreground">{r.label}</dt>
                <dd className="text-base font-medium tabular-nums text-foreground sm:text-right">
                  {r.value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-muted-foreground">{t.larger}</p>
          <p className="mt-6 text-base tabular-nums text-foreground">{t.topups}</p>
          <p className="mt-2 text-base text-foreground">{t.unlocks}</p>
          <p className="mt-6 text-sm leading-relaxed text-muted-foreground">{t.footnote}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Button asChild variant="outline" size="lg">
              <Link href={o.signUpHref as Route} data-cta-location="pricing_funded">
                {t.funded}
              </Link>
            </Button>
            <Link
              href={t.pricing as Route}
              className="rounded-sm text-base font-medium text-brand underline underline-offset-4 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              {t.full}
            </Link>
          </div>
        </div>

        {/* The estimator, then the one primary action of the block. */}
        <Card
          data-sticky-cta-hide
          className="flex min-w-0 flex-col gap-8 self-start p-6 sm:p-8 lg:col-span-7"
        >
          <CostEstimator table={PRICE_TABLE} locale={locale} variant="compact" />
          <div className="border-t border-border pt-6">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href={o.signUpHref as Route} data-cta-location="pricing_credit">
                {o.cta}
              </Link>
            </Button>
            {/* The offer is never stated without its terms (docs/DESIGN.md). */}
            <OfferTerms locale={locale} className="mt-4 justify-start gap-x-4 text-sm" />
          </div>
        </Card>
      </div>
    </section>
  );
}
