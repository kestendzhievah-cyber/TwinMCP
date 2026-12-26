import { BrandLogo } from "@/components/brand/brand-logo";
import type { Locale } from "@/lib/i18n/locales";
import { HeroScenePlayer, type SceneView } from "./hero-scene-player";

// The hero's picture of the product: an AI client that uses a hosted MCP. Four
// scenes, one per catalogue MCP. The question, the answer and the figures are
// invented and the caption says so; the tool names are the real ones of the
// packages the catalogue launches (airtable-mcp-server, postgres-mcp,
// mcp-server-sentry and @tacticlaunch/mcp-linear). `slug` must be a published catalogue slug:
// home-conversion.test.ts checks it.
//
// The logos are rendered here, on the server, and handed to the player as
// nodes: importing BrandLogo from a client component would ship the marks of
// the whole catalogue (over 200 KB compressed) to every visitor.

export interface Scene {
  slug: string;
  name: string;
  tool: string;
  copy: Record<
    Locale,
    {
      ask: string;
      answer: string;
      rows?: readonly (readonly [string, string])[];
      bars?: readonly (readonly [string, number])[];
    }
  >;
}

const WEEK = [9, 11, 14, 21, 16, 8, 7] as const;
const week = (days: readonly string[]) => days.map((d, i) => [d, WEEK[i]] as const);

export const HERO_SCENES: readonly Scene[] = [
  {
    slug: "airtable",
    name: "Airtable",
    tool: "list_records",
    copy: {
      en: {
        ask: "Which paid orders still haven’t shipped?",
        answer: "Three paid orders are still waiting:",
        rows: [
          ["Order 1042", "paid on Monday"],
          ["Order 1045", "paid on Tuesday"],
          ["Order 1047", "paid this morning"],
        ],
      },
      fr: {
        ask: "Quelles commandes payées ne sont pas encore parties ?",
        answer: "Trois commandes payées attendent encore :",
        rows: [
          ["Commande 1042", "payée lundi"],
          ["Commande 1045", "payée mardi"],
          ["Commande 1047", "payée ce matin"],
        ],
      },
    },
  },
  {
    slug: "postgres",
    name: "PostgreSQL",
    tool: "execute_sql",
    copy: {
      en: {
        ask: "How many new customers did we get each day this week?",
        answer: "86 new customers, with a peak on Thursday:",
        bars: week(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
      },
      fr: {
        ask: "Combien de nouveaux clients par jour cette semaine ?",
        answer: "86 nouveaux clients, avec un pic jeudi :",
        bars: week(["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]),
      },
    },
  },
  {
    slug: "sentry",
    name: "Sentry",
    tool: "get_sentry_issue",
    copy: {
      en: {
        ask: "Why has checkout been failing since yesterday? See issue 4821.",
        answer: "The total is null when the cart is empty:",
        rows: [
          ["File", "checkout.ts, line 84"],
          ["First seen", "yesterday, 5:20 pm"],
          ["Fix", "check the cart before the call"],
        ],
      },
      fr: {
        ask: "Pourquoi le paiement échoue depuis hier ? Voir l’issue 4821.",
        answer: "Le total vaut null quand le panier est vide :",
        rows: [
          ["Fichier", "checkout.ts, ligne 84"],
          ["Première fois", "hier, 17 h 20"],
          ["Correctif", "vérifier le panier avant l’appel"],
        ],
      },
    },
  },
  {
    slug: "linear",
    name: "Linear",
    tool: "linear_searchIssues",
    copy: {
      en: {
        ask: "What is still blocking Friday’s release?",
        answer: "Three issues are still open:",
        rows: [
          ["CSV import is too slow", "In progress"],
          ["Translate the emails", "To do"],
          ["Update the changelog", "To do"],
        ],
      },
      fr: {
        ask: "Qu’est-ce qui bloque encore la sortie de vendredi ?",
        answer: "Trois tickets sont encore ouverts :",
        rows: [
          ["Import CSV trop lent", "En cours"],
          ["Traduire les e-mails", "À faire"],
          ["Mettre à jour le changelog", "À faire"],
        ],
      },
    },
  },
];

const COPY = {
  en: {
    tabs: "Example tools",
    you: "You",
    called: "Tool called through TwinMCP",
    foot: "Example with made-up data. The tools are those of the real MCPs.",
    pause: "Pause the example",
    play: "Play the example",
  },
  fr: {
    tabs: "Exemples d’outils",
    you: "Vous",
    called: "Outil appelé via TwinMCP",
    foot: "Exemple avec des données fictives. Les outils sont ceux des vrais MCP.",
    pause: "Mettre l’exemple en pause",
    play: "Lire l’exemple",
  },
} as const;

export function HeroScene({ locale = "en" }: { locale?: Locale }) {
  const scenes: SceneView[] = HERO_SCENES.map((s) => ({
    key: s.slug,
    name: s.name,
    tool: s.tool,
    logo: <BrandLogo slug={s.slug} size={20} decorative className="shrink-0" />,
    ...s.copy[locale],
  }));
  return <HeroScenePlayer scenes={scenes} copy={COPY[locale]} />;
}
