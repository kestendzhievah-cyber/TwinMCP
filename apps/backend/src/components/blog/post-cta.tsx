import Link from "next/link";
import type { Route } from "next";
import { Button } from "@/components/ui/button";
import { ClosingBand } from "@/components/marketing/page-hero";
import { SIGNUP_OFFER, walletFacts } from "@/components/pricing/wallet-copy";
import type { Locale } from "@/lib/i18n/locales";

// End-of-article call to action shared by the EN and FR post layouts, set as
// the site's closing band (render it after the article, outside any container). Every
// figure comes from the wallet facts, so the offer never drifts from what the
// ledger grants. One rose button (the claim), one outline (pricing).
const COPY = {
  en: {
    title: "Ready to run an MCP server in 2 minutes?",
    terms: (days: number) => `${SIGNUP_OFFER.en}, valid ${days} days. No subscription.`,
    primary: (credit: string) => `Claim my ${credit} credit`,
    primaryHref: "/sign-up?plan=free",
    secondary: "See pricing",
    secondaryHref: "/plans",
  },
  fr: {
    title: "Prêt à lancer un serveur MCP en 2 minutes ?",
    terms: (days: number) => `${SIGNUP_OFFER.fr}, valable ${days} jours. Sans abonnement.`,
    primary: (credit: string) => `Récupérer mes ${credit} offerts`,
    primaryHref: "/fr/inscription?plan=free",
    secondary: "Voir les tarifs",
    secondaryHref: "/fr/tarifs",
  },
} as const;

export function PostCta({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  const facts = walletFacts(locale);
  return (
    <ClosingBand
      title={t.title}
      body={t.terms(facts.signupDays)}
      actions={
        <>
          <Button asChild size="xl" className="w-full sm:w-auto">
            <Link href={t.primaryHref as Route}>{t.primary(facts.signupCredit)}</Link>
          </Button>
          <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
            <Link href={t.secondaryHref as Route}>{t.secondary}</Link>
          </Button>
        </>
      }
    />
  );
}
