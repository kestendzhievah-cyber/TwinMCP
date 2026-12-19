import Link from "next/link";
import type { Route } from "next";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/marketing/section";
import { Faq } from "@/components/marketing/faq";
import { PageHero } from "@/components/marketing/page-hero";
import { DemoRequestForm, type DemoPack } from "@/components/marketing/demo-request-form";
import { walletFacts } from "@/components/pricing/wallet-copy";
import { BrandLogo, hasBrandLogo } from "@/components/brand/brand-logo";
import { MCP_BUNDLES } from "@/lib/mcp-bundles";
import { PLAN_CAPABILITIES } from "@/lib/plan-features";
import { solutionForBundle } from "@/lib/solutions/data";
import type { Locale } from "@/lib/i18n/locales";
import type { DemoTopic } from "@/lib/sales/demo-request";

// The guided-setup page (EN /demo, FR /fr/demo; contract K3). The page files
// only add metadata, JSON-LD and server-side page tracking.
//
// Facts policy — every sentence maps to code:
//   - what an admin can set up for a client: the admin console
//     (app/api/v2/admin/clients/[id]/servers/**, one-click packs from
//     lib/mcp-bundles.ts); every admin action is logged on the CLIENT's audit
//     log (logAudit({ userId: clientId, … }) in those routes), shown for
//     PLAN_CAPABILITIES.pro.auditRetentionDays once funded (dashboard/audit-logs);
//   - API keys are created by the account owner only (no admin route mints
//     keys), shown once, stored as a SHA-256 hash (lib/auth.ts hashKey);
//   - MCP config secrets are AES-256-GCM encrypted (lib/crypto/config-encryption.ts);
//   - account facts: lib/plan-features.ts; prices: lib/wallet/pricing.ts via
//     components/pricing/wallet-copy.ts (prepaid wallet, no subscription).
// The setup fee has NO number on purpose: it is quoted after the call.
// No SLA, no response-time promise, no region choice, no team sharing.

const free = PLAN_CAPABILITIES.free;
const pro = PLAN_CAPABILITIES.pro;
const EN = walletFacts("en");
const FR = walletFacts("fr");

/** English names of the admin packs come from the solution pages
 *  (lib/solutions/data.ts), so a pack keeps one name across the funnel;
 *  lib/mcp-bundles.ts labels are French. */
function bundleLabel(id: string, label: string, locale: Locale): string {
  return locale === "fr" ? label : (solutionForBundle(id)?.en.name ?? label);
}

const SIGN_UP = { en: "/sign-up", fr: "/fr/inscription" } as const;
const SECURITY = { en: "/security", fr: "/fr/securite" } as const;

// ─── Copy ────────────────────────────────────────────────────────────────────

function copy(locale: Locale) {
  if (locale === "fr") {
    return {
      hero: {
        eyebrow: "Installation accompagnée",
        title: "Nous installons vos serveurs MCP pour vous.",
        lead: "Pour les équipes qui préfèrent ne pas tout câbler elles-mêmes : nous créons votre serveur TwinMCP, installons les MCP dont vous avez besoin et les connectons à votre client IA avec vous. Les mêmes serveurs hébergés qu’en libre-service, sur votre propre compte.",
        primary: "Demander une installation",
        secondary: `Démarrer seul avec ${FR.signupCredit} offerts`,
      },
      setup: {
        eyebrow: "Ce que nous installons",
        title: "Quatre choses, prêtes à servir",
        items: [
          {
            name: "Votre serveur",
            body: `Un serveur TwinMCP sur votre compte, dans sa propre Upstash Box isolée. Taille small avec le crédit offert ; small, medium ou large une fois le compte alimenté, selon ce qu’il fait tourner.`,
          },
          {
            name: "Un pack de MCP",
            body: "Nous partons d’un des packs ci-dessous et l’ajustons : n’importe quel MCP du catalogue et, une fois le compte alimenté, votre propre serveur stdio publié sur npm ou PyPI, qui reste privé à votre compte.",
          },
          {
            name: "Vos clés API",
            body: "Vous créez vos clés pendant la remise en main : une clé n’est affichée qu’une fois, à vous seul, et n’est stockée que sous forme d’empreinte. Nous vous montrons comment limiter une clé au seul proxy MCP d’un serveur.",
          },
          {
            name: "La connexion à votre client IA",
            body: "Cursor, Claude Desktop, Claude Code, VS Code, Windsurf, Cline ou Zed : nous collons avec vous la configuration générée par le tableau de bord, puis lançons un test de connexion.",
          },
        ],
        packsTitle: "Les packs de départ",
        packsNote:
          "Un MCP qui demande vos identifiants (token d’API, chaîne de connexion) est configuré quand vous les avez sous la main ; ils sont chiffrés au repos en AES-256-GCM.",
      },
      how: {
        eyebrow: "Déroulé",
        title: "Un appel, l’installation, la remise en main",
        steps: [
          {
            name: "L’appel",
            body: "Ce que votre client IA doit faire, les outils et les données dont il a besoin, qui l’utilisera. Vous créez ensuite votre compte TwinMCP (le crédit offert suffit pour commencer).",
          },
          {
            name: "L’installation",
            body: `Nous créons le serveur et installons les MCP sur votre compte depuis notre console d’administration. Chaque action est inscrite dans votre journal d’audit (visible ${pro.auditRetentionDays} jours une fois le compte alimenté).`,
          },
          {
            name: "La remise en main",
            body: "Ensemble, nous créons vos clés, connectons votre client IA et lançons un premier appel d’outil. Tout reste modifiable depuis votre tableau de bord.",
          },
        ],
      },
      cost: {
        eyebrow: "Prix",
        title: "Votre usage, prépayé + des frais d’installation uniques, chiffrés après l’appel",
        body: `Sans abonnement : votre compte paie à l’usage depuis un solde prépayé, rechargé à partir de ${FR.minTopup}. Les appels d’outils coûtent ${FR.per1000Calls} les 1 000 et le calcul ${FR.cpuHour.small} par heure de CPU actif sur un petit serveur. Un compte alimenté a droit à ${pro.servers} serveurs, toutes les tailles de box et ${pro.apiKeys} clés API. Les frais d’installation dépendent de ce qu’il y a à connecter : nous vous les indiquons après l’appel.`,
        figures: [
          { label: "Crédit à l’inscription", value: FR.signupCredit },
          { label: "Les 1 000 appels d’outils", value: FR.per1000Calls },
          { label: "L’heure de CPU actif, petit serveur", value: FR.cpuHour.small },
        ],
        freeNote: `Pour un seul serveur, le crédit offert peut suffire au départ : ${FR.signupCredit} à l’inscription, valables ${FR.signupDays} jours, ${free.servers} petit serveur, ${free.apiKeys} clés API.`,
      },
      form: {
        eyebrow: "Votre demande",
        title: "Parlez-nous de votre projet",
        security: "Avant d’écrire, la page sécurité détaille ce que nous protégeons et comment.",
        securityLink: "Sécurité & RGPD",
      },
      faq: {
        eyebrow: "FAQ",
        title: "Questions fréquentes sur l’installation accompagnée",
        description: "Une autre question ? Posez-la dans le formulaire ci-dessus.",
      },
    };
  }
  return {
    hero: {
      eyebrow: "Guided setup",
      title: "We set up your MCP servers for you.",
      lead: "For teams that would rather not wire it all themselves: we create your TwinMCP server, install the MCPs you need and connect them to your AI client with you. The same hosted servers as self-serve, on your own account.",
      primary: "Request a guided setup",
      secondary: `Start on your own with ${EN.signupCredit} free`,
    },
    setup: {
      eyebrow: "What we set up",
      title: "Four things, ready to use",
      items: [
        {
          name: "Your server",
          body: `A TwinMCP server on your account, in its own isolated Upstash Box. Small on the free credit; small, medium or large once your account is funded, sized for what it runs.`,
        },
        {
          name: "A pack of MCPs",
          body: "We start from one of the packs below and adjust it: any MCP from the catalogue and, once your account is funded, your own stdio server published on npm or PyPI, which stays private to your account.",
        },
        {
          name: "Your API keys",
          body: "You create your keys during the handover: a key is shown once, only to you, and stored only as a hash. We show you how to restrict a key to the MCP proxy of a single server.",
        },
        {
          name: "The connection in your AI client",
          body: "Cursor, Claude Desktop, Claude Code, VS Code, Windsurf, Cline or Zed: we paste the config the dashboard generates with you, then run a connection test.",
        },
      ],
      packsTitle: "Starting packs",
      packsNote:
        "An MCP that needs your credentials (an API token, a connection string) is configured once you have them at hand; they are encrypted at rest with AES-256-GCM.",
    },
    how: {
      eyebrow: "How it works",
      title: "A call, the setup, the handover",
      steps: [
        {
          name: "The call",
          body: "What your AI client should do, which tools and data it needs, who will use it. You then create your TwinMCP account (the free credit is enough to start).",
        },
        {
          name: "The setup",
          body: `We create the server and install the MCPs on your account from our admin console. Every action is written to your audit log (visible for ${pro.auditRetentionDays} days once your account is funded).`,
        },
        {
          name: "The handover",
          body: "Together we create your keys, connect your AI client and run a first tool call. Everything stays editable from your dashboard.",
        },
      ],
    },
    cost: {
      eyebrow: "Cost",
      title: "Prepaid usage + a one-time setup fee quoted after the call",
      body: `No subscription: your account pays as it goes from a prepaid balance, topped up from ${EN.minTopup}. Tool calls cost ${EN.per1000Calls} per 1,000 and compute ${EN.cpuHour.small} per active CPU-hour on a small server. A funded account gets ${pro.servers} servers, every box size and ${pro.apiKeys} API keys. The setup fee depends on what there is to connect: we quote it after the call.`,
      figures: [
        { label: "Sign-up credit", value: EN.signupCredit },
        { label: "Per 1,000 tool calls", value: EN.per1000Calls },
        { label: "Per active CPU-hour, small server", value: EN.cpuHour.small },
      ],
      freeNote: `For a single server, the free credit may be enough to start: ${EN.signupCredit} at sign-up, valid ${EN.signupDays} days, ${free.servers} small server, ${free.apiKeys} API keys.`,
    },
    form: {
      eyebrow: "Your request",
      title: "Tell us about your project",
      security: "Before you write, the security page details what we protect and how.",
      securityLink: "Security & GDPR",
    },
    faq: {
      eyebrow: "FAQ",
      title: "Questions about the guided setup",
      description: "Another question? Ask it in the form above.",
    },
  };
}

/** Plain-text FAQ, shared by the page and its FAQPage JSON-LD. */
export const DEMO_FAQ: Record<Locale, { q: string; a: string }[]> = {
  en: [
    {
      q: "Do we have to give you our passwords?",
      a: "No. Your TwinMCP account stays yours: we work on your servers from our admin console and every action we take is written to your audit log. Credentials for third-party tools go into the MCP's encrypted config, and you can type them in yourself from the dashboard.",
    },
    {
      q: "Which tools can you connect?",
      a: "Any MCP from the TwinMCP catalogue and, once your account is funded, any MCP server published as an npm or PyPI package, including servers that only speak stdio: each server runs in its own isolated box and your AI client reaches it over Streamable HTTP. Servers shipped only as a Docker image cannot run today.",
    },
    {
      q: "Can we take it over afterwards?",
      a: "Yes. Everything is created on your account and stays editable from your dashboard: add or remove MCPs, rotate keys, pause a server. Nothing in the setup depends on us once it is handed over.",
    },
    {
      q: "What does it cost?",
      a: `Your usage, paid from a prepaid balance (top-ups from ${EN.minTopup}, tool calls ${EN.per1000Calls} per 1,000, compute from ${EN.cpuHour.small} per active CPU-hour, no subscription), plus a one-time setup fee that we quote after the call, once we know what there is to connect.`,
    },
  ],
  fr: [
    {
      q: "Faut-il vous donner nos mots de passe ?",
      a: "Non. Votre compte TwinMCP reste le vôtre : nous intervenons sur vos serveurs depuis notre console d’administration et chacune de nos actions est inscrite dans votre journal d’audit. Les identifiants des outils tiers vont dans la configuration chiffrée du MCP, et vous pouvez les saisir vous-même depuis le tableau de bord.",
    },
    {
      q: "Quels outils pouvez-vous connecter ?",
      a: "N’importe quel MCP du catalogue TwinMCP et, une fois le compte alimenté, tout serveur MCP publié en paquet npm ou PyPI, y compris ceux qui ne parlent que stdio : chaque serveur tourne dans sa propre box isolée et votre client IA l’atteint en Streamable HTTP. Les serveurs distribués uniquement en image Docker ne peuvent pas tourner aujourd’hui.",
    },
    {
      q: "Pourrons-nous reprendre la main ensuite ?",
      a: "Oui. Tout est créé sur votre compte et reste modifiable depuis votre tableau de bord : ajouter ou retirer des MCP, faire tourner les clés, mettre un serveur en pause. Une fois la remise en main faite, rien ne dépend plus de nous.",
    },
    {
      q: "Combien ça coûte ?",
      a: `Votre usage, payé depuis un solde prépayé (recharges dès ${FR.minTopup}, appels d’outils ${FR.per1000Calls} les 1 000, calcul dès ${FR.cpuHour.small} par heure de CPU actif, sans abonnement), plus des frais d’installation uniques, chiffrés après l’appel, une fois connu ce qu’il y a à connecter.`,
    },
  ],
};

// ─── Sections ────────────────────────────────────────────────────────────────

const LINK =
  "rounded-sm font-medium text-brand underline underline-offset-4 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

/** A serif numeral, the site's step marker (no circle). */
function Numeral({ n }: { n: number }) {
  return (
    <span aria-hidden className="font-display text-5xl leading-[0.85] text-foreground tabular-nums">
      {n}
    </span>
  );
}

export function DemoContent({
  locale = "en",
  initialTopic = "setup",
  initialPack,
}: {
  locale?: Locale;
  initialTopic?: DemoTopic;
  initialPack?: DemoPack;
}) {
  const t = copy(locale);
  return (
    <>
      {/* Hero: the promise and the request on seven columns; the starting
          packs, with the real MCPs in each, on five. */}
      <PageHero
        title={t.hero.title}
        lead={t.hero.lead}
        actions={
          <>
            <Button asChild size="xl" className="w-full sm:w-auto">
              <a href="#request" data-cta-location="demo_hero">
                {t.hero.primary}
              </a>
            </Button>
            <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
              <Link href={SIGN_UP[locale] as Route} data-cta-location="demo_hero_self_serve">
                {t.hero.secondary}
              </Link>
            </Button>
          </>
        }
        aside={
          <div>
            <h2 className="text-xl text-foreground">{t.setup.packsTitle}</h2>
            <dl className="mt-4 border-t border-foreground/80">
              {MCP_BUNDLES.map((b) => (
                <div key={b.id} className="border-b border-input py-3.5">
                  <dt className="font-display text-xl leading-snug text-foreground">
                    {bundleLabel(b.id, b.label, locale)}
                  </dt>
                  <dd className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    {b.slugs.map((s) => (
                      <span key={s} className="inline-flex items-center gap-1.5">
                        {hasBrandLogo(s) ? <BrandLogo slug={s} size={14} decorative /> : null}
                        <code className="font-mono text-[0.8125rem]">{s}</code>
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">{t.setup.packsNote}</p>
          </div>
        }
      />

      {/* What we set up: four ruled rows, a serif numeral in the margin. */}
      <Section split title={t.setup.title}>
        <ol className="border-t border-input">
          {t.setup.items.map((item, i) => (
            <li
              key={item.name}
              className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-5 border-b border-input py-6 md:grid-cols-[4rem_minmax(0,1fr)]"
            >
              <Numeral n={i + 1} />
              <div className="min-w-0">
                <h3 className="text-xl leading-snug text-foreground">{item.name}</h3>
                <p className="mt-2 max-w-[62ch] text-base leading-7 text-muted-foreground">
                  {item.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {/* How it works: three columns under one rule, read left to right. */}
      <Section bordered tone="alt" title={t.how.title}>
        <ol className="grid gap-10 md:grid-cols-3 md:gap-10">
          {t.how.steps.map((step, i) => (
            <li key={step.name} className="min-w-0 border-t border-foreground/80 pt-5">
              <Numeral n={i + 1} />
              <h3 className="mt-5 text-xl leading-snug text-foreground">{step.name}</h3>
              <p className="mt-2 text-base leading-7 text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Cost: the prepaid usage and the setup fee, said plainly. */}
      <Section split bordered title={t.cost.title}>
        <dl className="mb-8 grid grid-cols-1 border-t border-foreground/80 sm:grid-cols-3">
          {t.cost.figures.map((f) => (
            <div key={f.label} className="border-b border-input py-4 sm:border-b-0 sm:pr-6">
              <dt className="text-sm text-muted-foreground">{f.label}</dt>
              <dd className="mt-1 font-display text-4xl leading-none text-foreground tabular-nums">
                {f.value}
              </dd>
            </div>
          ))}
        </dl>
        <p className="max-w-[62ch] text-lg leading-8 tabular-nums text-foreground">{t.cost.body}</p>
        <p className="mt-5 max-w-[62ch] border-l-2 border-info pl-4 text-base leading-7 tabular-nums text-muted-foreground">
          {t.cost.freeNote}
        </p>
      </Section>

      <Section
        split
        bordered
        tone="alt"
        id="request"
        title={t.form.title}
        description={
          <>
            {t.form.security}{" "}
            <Link href={SECURITY[locale] as Route} className={LINK}>
              {t.form.securityLink}
            </Link>
          </>
        }
        className="scroll-mt-16"
      >
        <DemoRequestForm locale={locale} initialTopic={initialTopic} initialPack={initialPack} />
      </Section>

      <div className="border-t border-border">
        <Faq
          locale={locale}
          items={DEMO_FAQ[locale]}
          title={t.faq.title}
          description={t.faq.description}
          id="demo-faq"
          variant="list"
        />
      </div>
    </>
  );
}
