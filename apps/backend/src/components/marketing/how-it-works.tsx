import type { Locale } from "@/lib/i18n/locales";
import { HeroConfigCard } from "./hero-config-card";
import { offerCopy } from "./offer-badge";

// Three steps from sign-up to a connected client. Keep the HowTo JSON-LD of
// app/(marketing)/page.tsx and app/fr/page.tsx (PT2M) in step with this list.
const EN = offerCopy("en");
const FR = offerCopy("fr");

const COPY = {
  en: {
    eyebrow: "How it works",
    title: "Live in about 2\u00a0minutes",
    steps: [
      {
        title: `Sign up, ${EN.credit} credited.`,
        body: "No card. Your free credit is on your account the moment it’s created.",
      },
      {
        title: "Pick an MCP.",
        body: "One click from the catalogue, or, after your first top-up, your own npm or PyPI package. Stdio servers are bridged for you.",
      },
      {
        title: "Paste the URL in your client.",
        body: "Copy the config the dashboard generates for Cursor, Claude, VS Code, Windsurf, Cline or Zed.",
      },
    ],
  },
  fr: {
    eyebrow: "Comment ça marche",
    title: "En ligne en 2\u00a0minutes environ",
    steps: [
      {
        title: `Inscrivez-vous, ${FR.credit} crédités.`,
        body: "Sans carte : le crédit est sur votre compte dès sa création.",
      },
      {
        title: "Choisissez un MCP.",
        body: "Un clic dans le catalogue, ou, après votre première recharge, votre propre paquet npm ou PyPI. Les serveurs stdio sont pontés pour vous.",
      },
      {
        title: "Collez l’URL dans votre client.",
        body: "Copiez la config générée pour Cursor, Claude, VS Code, Windsurf, Cline ou Zed.",
      },
    ],
  },
} as const;

// Steps, as a real ordered list with serif numerals, beside the thing the last
// step asks for: the config block to paste, one tab per client.
export function HowItWorks({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="scroll-mt-20 border-b border-border bg-surface-alt py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 id="how-it-works-title" className="text-4xl leading-[1.05] text-foreground md:text-5xl">
          {t.title}
        </h2>
        <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-x-12">
          <ol className="border-t border-input lg:col-span-5">
            {t.steps.map((s, i) => (
              <li
                key={s.title}
                className="grid min-w-0 grid-cols-[2.75rem_minmax(0,1fr)] gap-x-5 border-b border-input py-7"
              >
                <span
                  aria-hidden
                  className="font-display text-5xl leading-[0.85] text-foreground tabular-nums"
                >
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="text-2xl leading-snug text-foreground">{s.title}</h3>
                  <p className="mt-2 max-w-[46ch] text-base leading-relaxed text-muted-foreground">
                    {s.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <div className="min-w-0 lg:col-span-7">
            <HeroConfigCard locale={locale} />
          </div>
        </div>
      </div>
    </section>
  );
}
