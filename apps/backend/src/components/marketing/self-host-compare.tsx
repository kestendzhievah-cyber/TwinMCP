import Link from "next/link";
import type { Route } from "next";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/locales";
import { OfferTerms, offerCopy } from "./offer-badge";

// "Run it yourself" next to "with TwinMCP": the objection a developer has before
// signing up. Every line restates a claim the FAQ ("Why not run MCP servers
// locally?", "Are my secrets safe?") or the security page already makes; no
// competitor is named and no figure is invented.
type Row = { topic: string; self: string; twin: string };

const COPY: Record<
  Locale,
  { title: string; lead: string; topic: string; self: string; twin: string; rows: Row[] }
> = {
  en: {
    title: "The work you no longer do",
    lead: "Running an MCP on your own machine is fine for one tool. It gets heavy with the second computer, the second client or the first colleague.",
    topic: "Task",
    self: "On your own",
    twin: "With TwinMCP",
    rows: [
      {
        topic: "Installing",
        self: "Node, Python or Docker on every machine",
        twin: "One click in the catalogue",
      },
      {
        topic: "Changing client or computer",
        self: "Set everything up again",
        twin: "Paste the same URL and key",
      },
      {
        topic: "Reaching it over HTTP",
        self: "Containers, TLS and sign-in to build",
        twin: "Included, your key checked on every call",
      },
      {
        topic: "Keeping secrets",
        self: "In your shell or a config file",
        twin: "Encrypted at rest with AES-256-GCM",
      },
      {
        topic: "Isolation",
        self: "Every MCP shares your machine",
        twin: "One isolated sandbox per server",
      },
      {
        topic: "Logs",
        self: "Scattered, one place per machine",
        twin: "Live, in the dashboard",
      },
    ],
  },
  fr: {
    title: "Ce que vous n’avez plus à faire",
    lead: "Faire tourner un MCP sur votre machine convient pour un seul outil. Cela se complique au deuxième ordinateur, au deuxième client ou au premier collègue.",
    topic: "Tâche",
    self: "Par vous-même",
    twin: "Avec TwinMCP",
    rows: [
      {
        topic: "Installer",
        self: "Node, Python ou Docker sur chaque machine",
        twin: "Un clic dans le catalogue",
      },
      {
        topic: "Changer de client ou d’ordinateur",
        self: "Tout reconfigurer",
        twin: "Coller la même URL et la même clé",
      },
      {
        topic: "Y accéder en HTTP",
        self: "Conteneurs, TLS et connexion à monter",
        twin: "Inclus, votre clé vérifiée à chaque appel",
      },
      {
        topic: "Garder les secrets",
        self: "Dans votre shell ou un fichier de config",
        twin: "Chiffrés au repos en AES-256-GCM",
      },
      {
        topic: "Isoler",
        self: "Tous les MCP partagent votre machine",
        twin: "Un sandbox isolé par serveur",
      },
      {
        topic: "Suivre les logs",
        self: "Dispersés, un endroit par machine",
        twin: "En direct, dans le tableau de bord",
      },
    ],
  },
};

// A real table from md, the TwinMCP column on white so the eye lands on it. On
// a phone the rows stack in one panel: the task, the old way, the new one.
export function SelfHostCompare({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  const o = offerCopy(locale);
  return (
    <section
      id="compare"
      aria-labelledby="compare-title"
      className="scroll-mt-20 bg-background py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-x-10">
          <h2
            id="compare-title"
            className="max-w-[16ch] text-4xl leading-[1.05] text-foreground md:text-5xl lg:col-span-6"
          >
            {t.title}
          </h2>
          <p className="max-w-[52ch] text-lg leading-relaxed text-muted-foreground lg:col-span-6">
            {t.lead}
          </p>
        </div>

        <table className="mt-12 w-full border-separate border-spacing-0 text-left max-md:block">
          <thead className="max-md:sr-only">
            <tr>
              <th scope="col" className="w-[28%] border-b border-input pb-4 pr-6 font-medium">
                <span className="sr-only">{t.topic}</span>
              </th>
              <th
                scope="col"
                className="w-[34%] border-b border-input pb-4 pr-6 text-base font-medium text-muted-foreground"
              >
                {t.self}
              </th>
              <th
                scope="col"
                className="rounded-t-2xl border-x border-t border-border bg-card px-6 py-4 font-display text-2xl font-medium tracking-tight text-foreground"
              >
                {t.twin}
              </th>
            </tr>
          </thead>
          <tbody className="max-md:block max-md:rounded-2xl max-md:border max-md:border-border max-md:bg-card max-md:px-5">
            {t.rows.map((r, i) => {
              const last = i === t.rows.length - 1;
              return (
                <tr
                  key={r.topic}
                  className="max-md:block max-md:border-b max-md:border-border max-md:py-4 max-md:last:border-b-0"
                >
                  <th
                    scope="row"
                    className="border-border text-base font-medium text-foreground max-md:block md:border-b md:py-5 md:pr-6"
                  >
                    {r.topic}
                  </th>
                  <td className="border-border text-base text-muted-foreground max-md:mt-0.5 max-md:block md:border-b md:py-5 md:pr-6">
                    <span className="sr-only">{t.self}: </span>
                    {r.self}
                  </td>
                  <td
                    className={
                      "border-border text-base font-medium text-foreground max-md:mt-1.5 max-md:block md:border-x md:border-b md:bg-card md:px-6 md:py-5" +
                      (last ? " md:rounded-b-2xl" : "")
                    }
                  >
                    <span className="flex items-start gap-2.5">
                      <Check aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                      <span>
                        <span className="sr-only">{t.twin}: </span>
                        {r.twin}
                      </span>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div
          data-sticky-cta-hide
          className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6"
        >
          <Button asChild size="xl" className="w-full sm:w-auto">
            <Link href={o.signUpHref as Route} data-cta-location="compare">
              {o.cta}
            </Link>
          </Button>
          <OfferTerms locale={locale} className="justify-start" />
        </div>
      </div>
    </section>
  );
}
