import Link from "next/link";
import type { Route } from "next";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/marketing/section";
import { PageHero, ClosingBand } from "@/components/marketing/page-hero";
import { eurAmount, walletFacts } from "@/components/pricing/wallet-copy";
import { MANAGED_OFFER, MANAGED_PATHS } from "@/lib/sales/managed-offer";
import { AFFILIATE as A, AFFILIATE_DASHBOARD } from "@/lib/affiliates/program";
import type { Locale } from "@/lib/i18n/locales";

// The affiliate programme page (EN /affiliates, FR /fr/affiliation). Every
// number comes from lib/affiliates/program.ts, which the money code uses too.

const CONTACT = "hello@twinmcp.fr";
const LINK = "font-medium text-brand underline underline-offset-4 hover:decoration-2";
const EXAMPLE_EUR = 100;

function copy(locale: Locale) {
  const eur = (n: number) => eurAmount(n, locale);
  const pct = A.commissionPct;
  const example = eur((EXAMPLE_EUR * pct) / 100);
  const signup = walletFacts(locale).signupCredit;
  if (locale === "fr") {
    return {
      title: `Recommandez TwinMCP, touchez ${pct} % en argent`,
      lead: `Partagez votre lien. Chaque fois qu’une personne inscrite grâce à vous recharge son compte, vous gagnez ${pct} % du montant hors taxes, versés par virement. Pas en crédit TwinMCP.`,
      cta: "Obtenir mon lien",
      free: "Gratuit et sans engagement. Il suffit d’un compte TwinMCP.",
      figure: "du montant HT de chaque recharge",
      facts: [
        "Sur toutes ses recharges, sans limite de durée",
        `${eur(EXAMPLE_EUR)} HT rechargés = ${example} pour vous`,
        `Versement par virement dès ${eur(A.minPayoutEur)}`,
      ],
      stepsTitle: "Comment ça marche",
      steps: [
        {
          name: "Récupérez votre lien",
          body: "Créez un compte ou connectez-vous, puis acceptez les règles du programme. Votre lien est prêt tout de suite.",
        },
        {
          name: "Partagez-le",
          body: `Dans un article, une vidéo, une newsletter ou auprès de vos clients. Les personnes qui s’inscrivent reçoivent l’offre habituelle : ${signup} de crédit d’essai.`,
        },
        {
          name: "Suivez vos gains",
          body: "Votre tableau de bord montre les inscriptions, les recharges et les commissions.",
        },
        {
          name: "Demandez votre versement",
          body: `Une commission est disponible après ${A.holdDays} jours. Dès ${eur(A.minPayoutEur)}, demandez le versement, puis envoyez-nous votre facture et votre RIB.`,
        },
      ],
      rulesTitle: "Les règles",
      rules: [
        `La commission est de ${pct} % du montant hors taxes des recharges payées. Le crédit d’essai offert n’en génère pas.`,
        `Une recharge remboursée ou contestée annule sa commission. C’est la raison du délai de ${A.holdDays} jours.`,
        "La personne doit créer un nouveau compte en passant par votre lien. Le lien ne dépose aucun cookie : si elle quitte le site et revient plus tard sans lui, l’inscription ne vous est pas attribuée.",
        "Vous ne pouvez pas vous parrainer vous-même, ni avec un second compte.",
        "Dites clairement que votre lien est rémunéré : la loi l’exige pour une recommandation commerciale.",
        "Interdits : le spam, les fausses promesses, les annonces sur le nom « TwinMCP » et se faire passer pour nous. En cas d’abus, les versements sont bloqués.",
        "Vous déclarez vos commissions et respectez vos obligations fiscales et sociales.",
        `Nous pouvons modifier ou arrêter le programme en vous prévenant par e-mail. Les commissions déjà gagnées restent dues.`,
      ],
      partner: `Vous êtes intégrateur ou agence ? Le programme partenaire de l’offre gérée verse ${MANAGED_OFFER.partnerCommissionPct} % de l’abonnement. Les deux programmes ne se cumulent pas.`,
      partnerLink: "Voir le programme partenaire",
      closingTitle: "Votre lien est prêt en une minute",
      closingBody: `Une question avant de commencer ? Écrivez-nous à ${CONTACT}.`,
    };
  }
  return {
    title: `Recommend TwinMCP, earn ${pct}% in cash`,
    lead: `Share your link. Every time someone who signed up through it tops up, you earn ${pct}% of the amount excl. VAT, paid by bank transfer. Not in TwinMCP credit.`,
    cta: "Get my link",
    free: "Free, no commitment. All you need is a TwinMCP account.",
    figure: "of every top-up, excl. VAT",
    facts: [
      "On all their top-ups, with no time limit",
      `${eur(EXAMPLE_EUR)} topped up excl. VAT = ${example} for you`,
      `Paid by bank transfer from ${eur(A.minPayoutEur)}`,
    ],
    stepsTitle: "How it works",
    steps: [
      {
        name: "Get your link",
        body: "Create an account or sign in, then accept the programme rules. Your link is ready straight away.",
      },
      {
        name: "Share it",
        body: `In an article, a video, a newsletter or with your clients. People who sign up get the usual offer: ${signup} of trial credit.`,
      },
      {
        name: "Follow your earnings",
        body: "Your dashboard shows sign-ups, top-ups and commissions.",
      },
      {
        name: "Request your payout",
        body: `A commission becomes available after ${A.holdDays} days. From ${eur(A.minPayoutEur)}, request a payout, then send us your invoice and bank details.`,
      },
    ],
    rulesTitle: "The rules",
    rules: [
      `The commission is ${pct}% of paid top-ups, excl. VAT. The free trial credit earns nothing.`,
      `A refunded or disputed top-up cancels its commission. That is why there is a ${A.holdDays}-day wait.`,
      "The person must create a new account through your link. The link sets no cookie: if they leave and come back later without it, the sign-up is not credited to you.",
      "You cannot refer yourself, including with a second account.",
      "Say clearly that your link is paid: the law requires it for a commercial recommendation.",
      "Not allowed: spam, false claims, ads on the name “TwinMCP”, and posing as us. Payouts are blocked in case of abuse.",
      "You declare your commissions and meet your own tax and social obligations.",
      "We may change or end the programme by emailing you first. Commissions already earned remain due.",
    ],
    partner: `Are you an integrator or an agency? The managed offer’s partner programme pays ${MANAGED_OFFER.partnerCommissionPct}% of the subscription. The two programmes cannot be combined.`,
    partnerLink: "See the partner programme",
    closingTitle: "Your link is ready in a minute",
    closingBody: `A question first? Write to us at ${CONTACT}.`,
  };
}

export function AffiliateContent({ locale = "en" }: { locale?: Locale }) {
  const t = copy(locale);
  const cta = (where: string) => (
    <Button asChild size="xl" className="w-full sm:w-auto">
      <Link href={AFFILIATE_DASHBOARD as Route} data-cta-location={`affiliates_${where}`}>
        {t.cta}
      </Link>
    </Button>
  );
  return (
    <>
      <PageHero
        title={t.title}
        lead={t.lead}
        actions={cta("hero")}
        after={<p className="max-w-[56ch] text-sm text-muted-foreground">{t.free}</p>}
        aside={
          <div className="border-t border-foreground/80 pt-5">
            <p className="font-display text-6xl leading-none text-foreground tabular-nums">
              {A.commissionPct}
              {locale === "fr" ? " %" : "%"}
            </p>
            <p className="mt-3 text-base text-muted-foreground">{t.figure}</p>
            <ul className="mt-6 border-t border-input">
              {t.facts.map((line) => (
                <li key={line} className="border-b border-input py-3 text-base text-foreground">
                  {line}
                </li>
              ))}
            </ul>
          </div>
        }
      />

      <Section split title={t.stepsTitle}>
        <ol className="border-t border-input">
          {t.steps.map((s, i) => (
            <li
              key={s.name}
              className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 gap-y-2 border-b border-input py-6 md:grid-cols-[3rem_minmax(0,13rem)_minmax(0,1fr)] md:gap-x-6"
            >
              <span
                className="row-span-2 font-display text-3xl leading-none text-foreground tabular-nums md:row-span-1"
                aria-hidden
              >
                {i + 1}
              </span>
              <h3 className="text-xl leading-snug text-foreground">{s.name}</h3>
              <p className="text-base leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section split bordered tone="alt" id="rules" title={t.rulesTitle}>
        <ul className="border-t border-input">
          {t.rules.map((line) => (
            <li
              key={line}
              className="border-b border-input py-4 text-base leading-relaxed text-foreground"
            >
              {line}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-base text-muted-foreground">
          {t.partner}{" "}
          <Link href={`${MANAGED_PATHS[locale]}#partners` as Route} className={LINK}>
            {t.partnerLink}
          </Link>
        </p>
      </Section>

      <ClosingBand title={t.closingTitle} body={t.closingBody} actions={cta("final")} />
    </>
  );
}
