import type { Locale } from "@/lib/i18n/locales";
import { offerCopy } from "./offer-badge";

// Three steps from sign-up to a connected client. Keep the HowTo JSON-LD of
// app/(marketing)/page.tsx and app/fr/page.tsx (PT2M) in step with this list.
// The client configs themselves live in the hero's config card.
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

// Steps, as a real ordered list: the head held on the left, the three stages
// on the right, each under a hairline with its numeral set large in the serif.
export function HowItWorks({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="scroll-mt-20 border-y border-border bg-surface-alt py-24 md:py-32"
    >
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-x-10">
        <div className="lg:col-span-5">
          <h2
            id="how-it-works-title"
            className="max-w-[14ch] text-4xl leading-[1.05] text-foreground md:text-5xl lg:sticky lg:top-28"
          >
            {t.title}
          </h2>
        </div>
        <ol className="border-t border-input lg:col-span-7">
          {t.steps.map((s, i) => (
            <li
              key={s.title}
              className="grid min-w-0 grid-cols-[3.5rem_minmax(0,1fr)] gap-x-6 border-b border-input py-8 md:grid-cols-[5rem_minmax(0,1fr)] md:py-10"
            >
              <span
                aria-hidden
                className="font-display text-6xl leading-[0.85] text-foreground tabular-nums md:text-7xl"
              >
                {i + 1}
              </span>
              <div className="min-w-0">
                <h3 className="text-2xl leading-snug text-foreground md:text-[1.625rem]">
                  {s.title}
                </h3>
                <p className="mt-3 max-w-[46ch] text-base leading-relaxed text-muted-foreground">
                  {s.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
