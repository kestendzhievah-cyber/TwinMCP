import Link from "next/link";
import type { Route } from "next";
import { Box, FileCheck2, KeyRound, Wallet, type LucideIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/locales";
import { MATRIX_CLIENTS } from "@/lib/mcp/client-config";
import { cn } from "@/lib/utils";
import { CATALOG_ROUNDED } from "@/lib/servers/catalog-size";

// Trust & security: verifiable product facts only. No testimonials, customer
// logos, user counts, ratings, uptime figures, certifications or hosting
// region until there are real, consented, confirmed ones (fabricated proof is
// a deceptive practice). Each guarantee reuses a claim the security page
// (security-content.tsx) or the FAQ already makes.
//
// Testimonials slot: once a customer gives written permission to be quoted,
// add a quote card row here (name, role, company, quote). Leave empty until then.

type Guarantee = {
  icon: LucideIcon;
  title: string;
  body: string;
  link?: { label: string; href: string };
};

const COPY: Record<
  Locale,
  {
    eyebrow: string;
    title: string;
    stats: { value: string; label: string }[];
    guarantees: Guarantee[];
  }
> = {
  en: {
    eyebrow: "Trust & security",
    title: "Built to be trusted with your tools",
    stats: [
      { value: `${CATALOG_ROUNDED}+`, label: "MCPs in the catalogue" },
      { value: String(MATRIX_CLIENTS.length), label: "AI clients with a generated config" },
      { value: "~2 min", label: "To a live server" },
      { value: "0", label: "Dockerfiles or VPS to manage" },
    ],
    guarantees: [
      {
        icon: Box,
        title: "An isolated sandbox per server",
        body: "Each server runs in its own sandbox, walled off from your other servers and from everyone else’s.",
      },
      {
        icon: KeyRound,
        title: "Encrypted secrets",
        // Verbatim from the FAQ answer "Are my secrets safe?".
        body: "Secrets such as API tokens and connection strings are encrypted at rest with AES-256-GCM, every call is authenticated with your API key, and live logs show you what happens on every server.",
      },
      {
        icon: Wallet,
        title: "Prepaid",
        body: "You can’t be billed beyond your balance: at zero, calls stop and servers pause. No card is charged unless you turn on auto-recharge.",
      },
      {
        icon: FileCheck2,
        title: "GDPR, DPA and sub-processors listed",
        body: "Our sub-processors are listed on the security page, and the DPA is available on request.",
        link: { label: "Security & GDPR", href: "/security#dpa" },
      },
    ],
  },
  fr: {
    eyebrow: "Confiance et sécurité",
    title: "Conçu pour héberger vos outils en confiance",
    stats: [
      { value: `${CATALOG_ROUNDED}+`, label: "MCP au catalogue" },
      { value: String(MATRIX_CLIENTS.length), label: "Clients IA avec config générée" },
      { value: "~2 min", label: "Jusqu’à un serveur en ligne" },
      { value: "0", label: "Dockerfile ou VPS à gérer" },
    ],
    guarantees: [
      {
        icon: Box,
        title: "Un sandbox isolé par serveur",
        body: "Chaque serveur tourne dans son propre sandbox, isolé de vos autres serveurs comme de ceux des autres utilisateurs.",
      },
      {
        icon: KeyRound,
        title: "Secrets chiffrés",
        // Repris mot pour mot de la FAQ « Mes secrets sont-ils protégés ? ».
        body: "Vos secrets (tokens d’API, chaînes de connexion) sont chiffrés au repos en AES-256-GCM, chaque appel est authentifié par votre clé API, et les logs en direct vous montrent ce qui se passe sur chaque serveur.",
      },
      {
        icon: Wallet,
        title: "Prépayé",
        body: "Impossible d’être facturé au-delà de votre solde : à zéro, les appels s’arrêtent et les serveurs se mettent en pause. Aucune carte n’est débitée, sauf si vous activez la recharge automatique.",
      },
      {
        icon: FileCheck2,
        title: "RGPD, DPA et sous-traitants listés",
        body: "Nos sous-traitants sont listés sur la page sécurité, et le DPA est disponible sur demande.",
        link: { label: "Sécurité et RGPD", href: "/fr/securite#dpa" },
      },
    ],
  },
};

// Trust: the product's own figures across the container, parted by vertical
// hairlines, then the four guarantees as two columns of hairline rows. Tinted
// well (surface-alt), no cards.
export function SocialProof({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  return (
    <section
      id="trust"
      aria-labelledby="trust-title"
      className="scroll-mt-20 border-y border-border bg-surface-alt py-24 md:py-32"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2
          id="trust-title"
          className="max-w-[20ch] text-4xl leading-[1.05] text-foreground md:text-5xl"
        >
          {t.title}
        </h2>

        <dl className="mt-14 grid grid-cols-2 gap-y-8 border-y border-input py-8 md:grid-cols-4">
          {t.stats.map((s, i) => (
            <div
              key={s.label}
              className={cn(
                "flex flex-col-reverse justify-end gap-2 px-0 md:px-6",
                i % 2 === 1 && "border-l border-input pl-6",
                i > 0 && "md:border-l md:border-input",
                i === 0 && "md:pl-0",
                i === 2 && "md:pl-6"
              )}
            >
              <dt className="text-sm text-muted-foreground">{s.label}</dt>
              <dd className="font-display text-5xl leading-none tracking-tight text-foreground tabular-nums">
                {s.value}
              </dd>
            </div>
          ))}
        </dl>

        <ul className="mt-14 grid gap-x-10 sm:grid-cols-2">
          {t.guarantees.map(({ icon: Icon, title, body, link }) => (
            <li key={title} className="flex min-w-0 flex-col gap-3 border-t border-input py-7">
              <h3 className="flex items-center gap-2.5 text-2xl leading-snug text-foreground">
                <Icon aria-hidden className="h-5 w-5 shrink-0 text-brand" />
                {title}
              </h3>
              <p className="max-w-[52ch] text-base leading-relaxed text-muted-foreground">{body}</p>
              {link && (
                <Link
                  href={link.href as Route}
                  data-cta-location="home_trust"
                  className="self-start rounded-sm text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-alt"
                >
                  {link.label}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
