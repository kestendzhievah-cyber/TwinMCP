import Link from "next/link";
import type { Route } from "next";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Section } from "@/components/marketing/section";
import { PageHero, ClosingBand } from "@/components/marketing/page-hero";
import { eurAmount, walletFacts } from "@/components/pricing/wallet-copy";
import { SECURITY_PATHS } from "@/components/marketing/security-content";
import { SERVERS_PATHS, type Locale } from "@/lib/i18n/locales";
import {
  MANAGED_OFFER as O,
  MANAGED_PAYMENT_LINKS,
  MANAGED_FEATURED_MCPS,
  partnerCommissionEur,
} from "@/lib/sales/managed-offer";

// The managed offer page (EN /managed, FR /fr/offre-geree). Every number comes
// from lib/sales/managed-offer.ts (the offer) or components/pricing/wallet-copy.ts
// (the public usage prices). It promises only what the admin client console
// does today: servers and MCPs set up on the client's account, a monthly
// credit, keys the client can revoke. No SLA and no certification, as on the
// security page.

const DEMO = { en: "/demo", fr: "/fr/demo" } as const satisfies Record<Locale, string>;
const PRICING_PATHS = { en: "/plans", fr: "/fr/tarifs" } as const satisfies Record<Locale, string>;
const CONTACT = "hello@twinmcp.fr";
const LINK = "font-medium text-brand underline underline-offset-4 hover:decoration-2";

type Mcp = (typeof MANAGED_FEATURED_MCPS)[number];

// What the AI can reach through each featured MCP, in plain words.
const MCP_COPY: Record<Mcp, { name: string; en: string; fr: string }> = {
  odoo: {
    name: "Odoo",
    en: "Customers, quotes, sales, stock and invoices, asked in plain language.",
    fr: "Clients, devis, ventes, stock et factures, interrogés en langage courant.",
  },
  hubspot: {
    name: "HubSpot",
    en: "Contacts, companies and deals in your CRM.",
    fr: "Contacts, entreprises et transactions de votre CRM.",
  },
  notion: {
    name: "Notion",
    en: "The pages and databases of your wiki.",
    fr: "Les pages et les bases de votre wiki.",
  },
  slack: {
    name: "Slack",
    en: "Channels and messages.",
    fr: "Canaux et messages.",
  },
  shopify: {
    name: "Shopify",
    en: "Orders, products and customers of your shop.",
    fr: "Commandes, produits et clients de votre boutique.",
  },
  airtable: {
    name: "Airtable",
    en: "Your bases and tables.",
    fr: "Vos bases et vos tables.",
  },
  brevo: {
    name: "Brevo",
    en: "Contacts and email campaigns.",
    fr: "Contacts et campagnes e-mail.",
  },
  stripe: {
    name: "Stripe",
    en: "Payments, subscriptions and invoices.",
    fr: "Paiements, abonnements et factures.",
  },
  "google-analytics": {
    name: "Google Analytics",
    en: "Traffic and conversions of your website.",
    fr: "Le trafic et les conversions de votre site.",
  },
};

function copy(locale: Locale) {
  const fr = locale === "fr";
  const W = walletFacts(locale);
  const eur = (n: number) => eurAmount(n, locale);
  const monthly = eur(O.monthlyEur);
  const setup = eur(O.setupEur);
  const credit = eur(O.includedCreditEur);
  const months = O.commitmentMonths;
  if (fr) {
    return {
      title: "Vos outils branchés sur Claude, installés et suivis pour vous",
      lead: `TwinMCP Géré installe, règle et maintient jusqu’à ${O.maxConnectors} connecteurs pour votre entreprise : Odoo, HubSpot, Notion et d’autres. Votre équipe colle une seule adresse dans Claude Desktop, Claude Code, Cursor ou VS Code, et l’IA travaille sur vos vraies données.`,
      demoCta: `Réserver une démo de ${O.demoMinutes} minutes`,
      buyCta: "S’abonner en ligne",
      terms: `${monthly} HT par mois. Mise en place offerte avec un engagement de ${months} mois, ou ${setup} HT sans engagement.`,
      priceUnit: "HT par mois, pour votre entreprise",
      included: [
        `Jusqu’à ${O.maxConnectors} connecteurs installés, réglés et mis à jour par nous`,
        `${credit} de crédit d’usage inclus chaque mois`,
        "Une adresse unique pour toute l’équipe, une clé par personne",
        `Support par e-mail sous ${O.supportBusinessDays} jour ouvré`,
      ],
      stepsTitle: "Comment ça se passe",
      steps: [
        {
          name: "Un appel pour cadrer",
          body: `En ${O.demoMinutes} minutes, on choisit les outils à brancher et ce que l’IA a le droit de lire ou de modifier. Vous voyez une démo sur un compte d’essai.`,
        },
        {
          name: "L’installation",
          body: "Nous créons votre serveur sur votre compte TwinMCP, réglons chaque connecteur avec vos accès, puis testons de vrais appels. Vos accès sont chiffrés et vous pouvez les révoquer à tout moment.",
        },
        {
          name: "La mise en service",
          body: "Chaque personne reçoit sa clé et la configuration prête à coller pour son outil. Nous vérifions avec vous la première question posée à l’IA.",
        },
        {
          name: "Le suivi",
          body: `Nous mettons les connecteurs à jour, surveillons votre serveur et répondons par e-mail sous ${O.supportBusinessDays} jour ouvré. Besoin d’un autre outil ? Nous l’échangeons contre un des ${O.maxConnectors}.`,
        },
      ],
      includedTitle: "Ce qui est inclus",
      includedLead:
        "Tout ce que vous auriez à faire vous-même avec le libre-service, fait pour vous.",
      head: ["Élément", "Avec TwinMCP Géré"],
      rows: [
        ["Connecteurs", `Jusqu’à ${O.maxConnectors}, installés, réglés et mis à jour par nous.`],
        [
          "Crédit d’usage",
          `${credit} inclus chaque mois, au tarif public : appels d’outils à ${W.per1000Calls} les 1 000, calcul à ${W.cpuHour.small} par heure de CPU actif.`,
        ],
        ["Accès", "Une adresse unique et une clé par personne, révocable à tout moment."],
        ["Support", `Par e-mail, réponse sous ${O.supportBusinessDays} jour ouvré.`],
        [
          "Mise en place",
          `Offerte avec un engagement de ${months} mois, sinon ${setup} HT, une fois.`,
        ],
      ],
      toolsTitle: "Les outils que nous branchons",
      toolsLead:
        "Les plus demandés par les PME. Un autre outil du catalogue ? Dites-le-nous pendant l’appel.",
      catalogue: "Voir tout le catalogue",
      partnersTitle: "Pour les intégrateurs et les agences",
      partnersLead:
        "Vous installez Odoo, HubSpot ou Notion chez vos clients ? Proposez-leur l’IA branchée sur leurs données, sans héberger quoi que ce soit.",
      partners: [
        {
          name: `${O.partnerCommissionPct} % chaque mois`,
          body: `Pour chaque client apporté, ${O.partnerCommissionPct} % de l’abonnement, soit ${eur(partnerCommissionEur())} par client et par mois, tant que le client reste.`,
        },
        {
          name: "Ou en marque blanche",
          body: `Un prix revendeur de ${eur(O.resellerMonthlyEur)} HT par mois et par client : vous facturez votre client au prix que vous fixez.`,
        },
        {
          name: "Vous gardez la relation",
          body: "Le client reste le vôtre. TwinMCP héberge, maintient et répond aux questions techniques.",
        },
        {
          name: "Une démo prête",
          body: "Un compte d’essai pour montrer à vos clients l’IA qui interroge leur outil, en rendez-vous.",
        },
      ],
      partnersCta: "Devenir partenaire",
      partnersSubject: "Partenariat TwinMCP",
      termsTitle: "Les conditions",
      termsList: [
        "Prix hors taxes, facturés chaque mois par carte via Stripe. La TVA est calculée au paiement ; une entreprise de l’UE qui donne son numéro de TVA est en autoliquidation.",
        `Mise en place offerte contre un engagement de ${months} mois, puis résiliation possible chaque mois, par simple e-mail. Sans engagement, la mise en place coûte ${setup} HT, une fois.`,
        "Le crédit d’usage inclus est versé chaque mois et ne se reporte pas. Au-delà, l’usage est pris sur votre solde prépayé, au tarif public.",
        "TwinMCP ne propose ni SLA de disponibilité ni certification de sécurité.",
      ],
      pricingLink: "Le tarif public",
      securityLink: "Sécurité et RGPD",
      noCommitment: `Sans engagement (${setup} HT de mise en place)`,
      closingTitle: `Une démo sur vos propres outils, en ${O.demoMinutes} minutes`,
      closingBody: `Nous vous montrons l’IA branchée sur un compte d’essai, puis nous chiffrons votre installation. Ou écrivez-nous à ${CONTACT}.`,
    };
  }
  return {
    title: "Your business tools connected to Claude, set up and run for you",
    lead: `TwinMCP Managed sets up, configures and maintains up to ${O.maxConnectors} connectors for your company: Odoo, HubSpot, Notion and more. Your team pastes one address into Claude Desktop, Claude Code, Cursor or VS Code, and the AI works on your real data.`,
    demoCta: `Book a ${O.demoMinutes}-minute demo`,
    buyCta: "Subscribe online",
    terms: `${monthly} a month excl. VAT. Setup included with a ${months}-month commitment, or ${setup} excl. VAT without commitment.`,
    priceUnit: "a month excl. VAT, for your company",
    included: [
      `Up to ${O.maxConnectors} connectors installed, configured and updated by us`,
      `${credit} of usage credit included every month`,
      "One address for the whole team, one key per person",
      `Email support within ${O.supportBusinessDays} business day`,
    ],
    stepsTitle: "How it works",
    steps: [
      {
        name: "A call to scope it",
        body: `In ${O.demoMinutes} minutes we pick the tools to connect and what the AI may read or change. You see a demo on a test account.`,
      },
      {
        name: "Setup",
        body: "We create your server on your TwinMCP account, configure each connector with your credentials, then test real calls. Your credentials are encrypted and you can revoke them at any time.",
      },
      {
        name: "Go-live",
        body: "Each person gets their key and a ready-to-paste config for their tool. We check the first question asked to the AI with you.",
      },
      {
        name: "Ongoing care",
        body: `We update the connectors, watch your server and answer by email within ${O.supportBusinessDays} business day. Need another tool? We swap it for one of the ${O.maxConnectors}.`,
      },
    ],
    includedTitle: "What is included",
    includedLead: "Everything you would do yourself on the self-serve plan, done for you.",
    head: ["Item", "With TwinMCP Managed"],
    rows: [
      ["Connectors", `Up to ${O.maxConnectors}, installed, configured and updated by us.`],
      [
        "Usage credit",
        `${credit} included every month, at public prices: tool calls at ${W.per1000Calls} per 1,000, compute at ${W.cpuHour.small} per active CPU-hour.`,
      ],
      ["Access", "One address and one key per person, revocable at any time."],
      ["Support", `By email, answered within ${O.supportBusinessDays} business day.`],
      ["Setup", `Included with a ${months}-month commitment, otherwise ${setup} excl. VAT, once.`],
    ],
    toolsTitle: "The tools we connect",
    toolsLead:
      "The ones small companies ask for most. Another tool from the catalogue? Tell us on the call.",
    catalogue: "See the whole catalogue",
    partnersTitle: "For integrators and agencies",
    partnersLead:
      "You set up Odoo, HubSpot or Notion for your clients? Offer them AI connected to their data, without hosting anything.",
    partners: [
      {
        name: `${O.partnerCommissionPct}% every month`,
        body: `For each client you bring, ${O.partnerCommissionPct}% of the subscription, that is ${eur(partnerCommissionEur())} per client per month, for as long as the client stays.`,
      },
      {
        name: "Or white label",
        body: `A reseller price of ${eur(O.resellerMonthlyEur)} excl. VAT per client per month: you bill your client the price you set.`,
      },
      {
        name: "You keep the relationship",
        body: "The client stays yours. TwinMCP hosts, maintains and answers the technical questions.",
      },
      {
        name: "A ready demo",
        body: "A test account to show your clients the AI querying their tool, in a meeting.",
      },
    ],
    partnersCta: "Become a partner",
    partnersSubject: "TwinMCP partnership",
    termsTitle: "Terms",
    termsList: [
      "Prices exclude VAT and are billed monthly by card through Stripe. VAT is calculated at checkout; an EU company that gives its VAT number is reverse-charged.",
      `Setup is included with a ${months}-month commitment, after which you can cancel any month by email. Without commitment, setup costs ${setup} excl. VAT, once.`,
      "The included usage credit is granted every month and does not carry over. Beyond it, usage is taken from your prepaid balance at public prices.",
      "TwinMCP offers no uptime SLA and holds no security certification.",
    ],
    pricingLink: "Public prices",
    securityLink: "Security and GDPR",
    noCommitment: `Without commitment (${setup} setup excl. VAT)`,
    closingTitle: `A demo on your own tools, in ${O.demoMinutes} minutes`,
    closingBody: `We show you the AI connected to a test account, then quote your setup. Or write to us at ${CONTACT}.`,
  };
}

export function ManagedContent({ locale = "en" }: { locale?: Locale }) {
  const t = copy(locale);
  const demoHref = `${DEMO[locale]}?topic=setup#request` as Route;
  const actions = (where: string) => (
    <>
      <Button asChild size="xl" className="w-full sm:w-auto">
        <Link href={demoHref} data-cta-location={`managed_${where}_demo`}>
          {t.demoCta}
        </Link>
      </Button>
      <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
        <a href={MANAGED_PAYMENT_LINKS.committed} data-cta-location={`managed_${where}_buy`}>
          {t.buyCta}
        </a>
      </Button>
    </>
  );

  return (
    <>
      {/* Hero: the promise on seven columns, the price and what it buys
          beside it, so the number is never far from the terms. */}
      <PageHero
        title={t.title}
        lead={t.lead}
        actions={actions("hero")}
        after={<p className="max-w-[56ch] text-sm text-muted-foreground">{t.terms}</p>}
        aside={
          <div className="border-t border-foreground/80 pt-5">
            <p className="font-display text-6xl leading-none text-foreground tabular-nums">
              {eurAmount(O.monthlyEur, locale)}
            </p>
            <p className="mt-3 text-base text-muted-foreground">{t.priceUnit}</p>
            <ul className="mt-6 border-t border-input">
              {t.included.map((line) => (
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

      <Section split bordered tone="alt" title={t.includedTitle} description={t.includedLead}>
        <Table containerClassName="rounded-none border-0 border-t border-foreground/80 bg-transparent">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="py-4 pl-0">{t.head[0]}</TableHead>
              <TableHead className="py-4">{t.head[1]}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {t.rows.map(([k, v]) => (
              <TableRow key={k} className="hover:bg-transparent">
                <TableCell className="py-4 pl-0 align-top text-base font-medium text-foreground">
                  {k}
                </TableCell>
                <TableCell className="py-4 align-top text-base text-muted-foreground">
                  {v}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>

      <Section split title={t.toolsTitle} description={t.toolsLead}>
        <ul className="grid border-t border-input sm:grid-cols-2 sm:gap-x-10">
          {MANAGED_FEATURED_MCPS.map((slug) => (
            <li key={slug} className="border-b border-input py-4">
              <h3 className="text-lg leading-snug text-foreground">{MCP_COPY[slug].name}</h3>
              <p className="mt-1 text-base leading-relaxed text-muted-foreground">
                {MCP_COPY[slug][locale]}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-base">
          <Link href={SERVERS_PATHS[locale] as Route} className={LINK}>
            {t.catalogue}
          </Link>
        </p>
      </Section>

      <Section
        split
        bordered
        tone="alt"
        id="partners"
        title={t.partnersTitle}
        description={t.partnersLead}
      >
        <ul className="border-t border-input">
          {t.partners.map((p) => (
            <li
              key={p.name}
              className="grid gap-y-2 border-b border-input py-5 md:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] md:gap-x-6"
            >
              <h3 className="text-xl leading-snug text-foreground">{p.name}</h3>
              <p className="text-base leading-relaxed text-muted-foreground">{p.body}</p>
            </li>
          ))}
        </ul>
        <Button asChild size="lg" variant="outline" className="mt-8">
          <a
            href={`mailto:${CONTACT}?subject=${encodeURIComponent(t.partnersSubject)}`}
            data-cta-location="managed_partners"
          >
            {t.partnersCta}
          </a>
        </Button>
      </Section>

      <Section split bordered id="terms" title={t.termsTitle}>
        <ul className="border-t border-input">
          {t.termsList.map((line) => (
            <li
              key={line}
              className="border-b border-input py-4 text-base leading-relaxed text-foreground"
            >
              {line}
            </li>
          ))}
        </ul>
        <p className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-base">
          <Link href={PRICING_PATHS[locale] as Route} className={LINK}>
            {t.pricingLink}
          </Link>
          <Link href={SECURITY_PATHS[locale] as Route} className={LINK}>
            {t.securityLink}
          </Link>
          <a href={MANAGED_PAYMENT_LINKS.noCommitment} className={LINK}>
            {t.noCommitment}
          </a>
        </p>
      </Section>

      <ClosingBand title={t.closingTitle} body={t.closingBody} actions={actions("final")} />
    </>
  );
}
