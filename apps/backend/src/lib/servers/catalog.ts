// Public MCP server catalogue: the /servers pages, the sitemap, llms.txt and the
// "related MCP servers" blocks of blog posts and use-case pages.
//
// It is READ FROM THE SEED (lib/servers/seed-catalog.ts, the data
// `pnpm seed:mcps` writes to the database), so the public site lists exactly
// the MCPs a user can install, with the same names, descriptions and config
// fields as the marketplace. Retired slugs (RETIRED_SLUGS) and the
// auto-installed TwinMCP Docs MCP get no page. Nothing here may add a fact the
// seed does not hold: this file only adds French translations of the seed's
// own wording, category labels and internal links to blog posts.

import { CATEGORY, OFFICIAL_MCPS, RETIRED_SLUGS, type SeedEntry } from "./seed-catalog";

/** Seed entries that are not a page: auto-installed on every box server. */
export const INTERNAL_SLUGS: readonly string[] = ["twinmcp-docs"];

export type CategoryKey =
  | "web"
  | "data"
  | "dev"
  | "productivity"
  | "ai"
  | "creative"
  | "utility"
  | "docs"
  | "other";

/** Display order of the categories on the catalogue index. */
export const CATEGORY_ORDER: readonly CategoryKey[] = [
  "web",
  "data",
  "dev",
  "productivity",
  "ai",
  "creative",
  "utility",
  "docs",
  "other",
];

const CATEGORY_LABELS: Record<CategoryKey, { en: string; fr: string }> = {
  web: { en: "Web & search", fr: "Web et recherche" },
  data: { en: "Data & databases", fr: "Données et bases de données" },
  dev: { en: "Developer tools", fr: "Outils de développement" },
  productivity: { en: "Productivity", fr: "Productivité" },
  ai: { en: "AI", fr: "IA" },
  creative: { en: "Design & media", fr: "Design et médias" },
  utility: { en: "Utilities", fr: "Utilitaires" },
  docs: { en: "Documentation", fr: "Documentation" },
  other: { en: "Other", fr: "Autres" },
};

export function categoryLabel(key: CategoryKey, locale: "en" | "fr" = "en"): string {
  return CATEGORY_LABELS[key][locale];
}

function toCategoryKey(raw: string | undefined): CategoryKey {
  return raw && raw in CATEGORY_LABELS ? (raw as CategoryKey) : "other";
}

// Internal links from a server page to the blog posts that discuss it (and,
// inverted by getRelatedServers, from those posts back to the server page).
const RELATED_BLOG_SLUGS: Record<string, string[]> = {
  filesystem: ["cursor-mcp-setup", "claude-desktop-mcp", "production-mcp-servers"],
  memory: ["production-mcp-servers", "build-mcp-server"],
  fetch: ["production-mcp-servers", "secure-mcp-server"],
  time: ["production-mcp-servers"],
  "sequential-thinking": ["production-mcp-servers"],
  linear: ["production-mcp-servers", "build-mcp-server"],
  notion: ["notion-mcp-server-tutorial", "production-mcp-servers"],
  postgres: ["production-mcp-servers", "secure-mcp-server", "mcp-server-hosting"],
  slack: ["production-mcp-servers", "secure-mcp-server"],
  "brave-search": ["production-mcp-servers"],
  sentry: ["mcp-server-monitoring", "secure-mcp-server"],
};

// One-line summaries that must differ from the seed description, only to keep a
// word the site-wide truth guards ban about TwinMCP itself (llms.test.ts bans
// "refund" in llms.txt) out of the summary. A truthful subset of the seed text;
// the page itself still shows the full description.
const TAGLINE_OVERRIDES: Record<string, string> = {
  stripe:
    "Manage Stripe from the model — customers, payments, invoices, products and prices. Use a restricted API key. Requires a Stripe secret/restricted key.",
};

export interface ServerEntry {
  slug: string;
  /** Display name, as in the marketplace (e.g. "Brave Search"). */
  name: string;
  /** The seed description (see TAGLINE_OVERRIDES), used as the one-line summary. */
  tagline: string;
  categoryKey: CategoryKey;
  /** English category label. */
  category: string;
  /** "box": runs in an isolated Upstash Box. "local": on the user's machine via `ctx7 connect`. */
  hostMode: "box" | "local";
  relatedBlogSlugs: string[];
  /** The raw seed entry (launch command, config schema, repo URL). */
  seed: SeedEntry;
}

function toEntry(seed: SeedEntry): ServerEntry {
  const categoryKey = toCategoryKey(seed.category ?? CATEGORY[seed.slug]);
  return {
    slug: seed.slug,
    name: seed.name,
    tagline: TAGLINE_OVERRIDES[seed.slug] ?? seed.description,
    categoryKey,
    category: categoryLabel(categoryKey, "en"),
    hostMode: seed.hostMode ?? "box",
    relatedBlogSlugs: RELATED_BLOG_SLUGS[seed.slug] ?? [],
    seed,
  };
}

/** Every MCP with a public page, in seed order. */
export const SERVERS: ServerEntry[] = OFFICIAL_MCPS.filter(
  (m) => !RETIRED_SLUGS.includes(m.slug) && !INTERNAL_SLUGS.includes(m.slug)
).map(toEntry);

const BY_SLUG = new Map(SERVERS.map((s) => [s.slug, s]));

export function getServerBySlug(slug: string): ServerEntry | undefined {
  return BY_SLUG.get(slug);
}

// Inverse of `relatedBlogSlugs`: the catalog servers that reference a given blog
// post. Powers the "Related MCP servers" block on blog posts so editorial pages
// pass link equity to the programmatic /servers pages (internal linking).
export function getRelatedServers(
  blogSlug: string,
  limit = 4
): Array<Pick<ServerEntry, "slug" | "name" | "tagline">> {
  return SERVERS.filter((s) => s.relatedBlogSlugs.includes(blogSlug))
    .slice(0, limit)
    .map((s) => ({ slug: s.slug, name: s.name, tagline: s.tagline }));
}

// Look up catalog servers by an explicit, ordered list of slugs (skips unknowns).
// Powers the "Related MCP servers" block on use-case pages.
export function getServersBySlugs(
  slugs: string[]
): Array<Pick<ServerEntry, "slug" | "name" | "tagline">> {
  return slugs
    .map((slug) => BY_SLUG.get(slug))
    .filter((s): s is ServerEntry => Boolean(s))
    .map((s) => ({ slug: s.slug, name: s.name, tagline: s.tagline }));
}

/** Servers grouped by category key, in CATEGORY_ORDER, empty groups dropped. */
export function getServersByCategory(): Array<{ key: CategoryKey; servers: ServerEntry[] }> {
  return CATEGORY_ORDER.map((key) => ({
    key,
    servers: SERVERS.filter((s) => s.categoryKey === key),
  })).filter((g) => g.servers.length > 0);
}

// ─── French ─────────────────────────────────────────────────────────────────
// Translations of the seed's own wording (descriptions and config-field hints).
// Product, menu and key names stay as the vendor spells them. A guard test
// requires one entry per public MCP and per config field.

export const FR_DESCRIPTIONS: Record<string, string> = {
  filesystem: "Accès en lecture et en écriture à un répertoire isolé à l’intérieur de la box.",
  memory:
    "Mémoire persistante sous forme de graphe de connaissances, que le modèle peut lire et enrichir d’un échange à l’autre.",
  "sequential-thinking":
    "Outil de raisonnement structuré, étape par étape, pour décomposer les problèmes complexes.",
  everything:
    "Serveur MCP de référence qui exerce tout le protocole : echo, addition, progression des tâches longues, variables d’environnement, images. Idéal pour tester une connexion de bout en bout.",
  fetch: "Récupère une URL et renvoie son contenu en Markdown (serveur MCP fetch officiel).",
  time: "Heure actuelle et conversion de fuseaux horaires. Demandez l’heure n’importe où ou convertissez entre fuseaux IANA.",
  git: "Inspecte un dépôt Git dans votre box : status, log, diff, show, branches. Pointez-le vers un dépôt que vous y avez cloné.",
  sqlite:
    "Interroge et gère une base SQLite dans votre box : exécuter du SQL, créer des tables, lire et écrire des lignes. Le fichier de base est créé automatiquement, sans configuration.",
  duckduckgo:
    "Recherche sur le web via DuckDuckGo et récupère le contenu des pages en texte propre. Sans clé API, fonctionne immédiatement.",
  wikipedia:
    "Recherche dans Wikipédia et récupère résumés d’articles, sections et liens pour des faits sourcés. Sans clé API.",
  calculator:
    "Évalue des expressions mathématiques avec précision : un calcul sur lequel le modèle peut s’appuyer au lieu de deviner.",
  markitdown:
    "Convertit une URL, un PDF, un document Office ou une data URI en Markdown propre (Microsoft MarkItDown). Pratique pour donner des documents à lire au modèle.",
  shell:
    "Exécute des commandes et des scripts shell dans votre propre box isolée : le modèle peut lancer du code, inspecter des fichiers et utiliser la ligne de commande. Uniquement dans votre environnement isolé, nulle part ailleurs.",
  duckdb:
    "Exécute du SQL analytique sur une base DuckDB rapide dans votre box : interrogez directement des fichiers CSV, Parquet ou JSON, agrégez et analysez. Le fichier de base est créé automatiquement.",
  arxiv:
    "Recherche et lit des articles arXiv : recherche plein texte avec filtres, résumés, et téléchargement des articles en Markdown pour le modèle. Sans clé API.",
  youtube:
    "Récupère la transcription ou les sous-titres de n’importe quelle vidéo YouTube à partir de son URL, pour résumer une vidéo ou y chercher un passage. Sans clé API.",
  chart:
    "Génère plus de 25 types de graphiques (courbes, barres, secteurs, aires, nuages de points, cartes…) à partir de vos données et renvoie l’URL de l’image rendue : la visualisation de données pour le modèle (AntV).",
  context7:
    "Injecte dans le contexte du modèle une documentation à jour, propre à chaque version, et des exemples de code pour n’importe quelle bibliothèque. Sans clé API, fonctionne immédiatement.",
  "brave-search":
    "Recherche sur le web et parmi les commerces locaux via l’API Brave Search : des résultats rapides et respectueux de la vie privée. Nécessite une clé API Brave Search gratuite.",
  "google-maps":
    "Géocode des adresses, recherche des lieux, calcule itinéraires et distances et consulte le détail d’un lieu via l’API Google Maps. Nécessite une clé API Google Maps.",
  slack:
    "Lit et publie sur Slack : lister les canaux, lire l’historique, envoyer messages et réponses, ajouter des réactions et rechercher des utilisateurs. Nécessite un jeton de bot Slack.",
  gitlab:
    "Travaillez avec GitLab depuis le modèle : rechercher et lire des projets, parcourir des fichiers, créer des issues et des merge requests, pousser des modifications. Nécessite un jeton d’accès GitLab.",
  sentry:
    "Amène le détail des issues et des erreurs Sentry dans le contexte du modèle : stack trace et métadonnées à partir de l’ID ou de l’URL d’une issue, pour déboguer plus vite. Nécessite un jeton d’authentification Sentry.",
  notion:
    "Recherche, lit, crée et met à jour des pages et des bases de données Notion depuis le modèle. Nécessite un jeton d’intégration Notion (partagez d’abord les pages avec votre intégration).",
  airtable:
    "Lit et écrit dans Airtable : lister bases et tables, interroger, créer et mettre à jour des enregistrements, inspecter le schéma. Nécessite un jeton d’accès personnel Airtable.",
  todoist:
    "Gère vos tâches Todoist depuis le modèle : créer, lister, modifier et terminer tâches et projets en langage naturel. Nécessite un jeton API Todoist.",
  exa: "Recherche web optimisée pour l’IA et récupération de contenu via Exa : recherche sémantique, pages similaires et contenu de page propre pour le modèle. Nécessite une clé API Exa.",
  tavily:
    "Recherche web et extraction de contenu optimisées pour les LLM via Tavily : rechercher, obtenir des réponses directes et récupérer le contenu propre des pages. Nécessite une clé API Tavily.",
  firecrawl:
    "Scrape, explore et cartographie des sites web en Markdown propre ou en données structurées via Firecrawl : n’importe quel site devient un contenu exploitable par le modèle. Nécessite une clé API Firecrawl.",
  linear:
    "Travaillez avec Linear depuis le modèle : rechercher, créer et mettre à jour issues, projets, commentaires et cycles. Nécessite un jeton API Linear.",
  stripe:
    "Gère Stripe depuis le modèle : clients, paiements, factures, produits, prix et remboursements. Utilisez une clé API restreinte. Nécessite une clé secrète ou restreinte Stripe.",
  postgres:
    "Interroge et inspecte une base PostgreSQL : exécuter du SQL, explorer le schéma, analyser les index et la santé de la base. Fonctionne en mode restreint par défaut. Nécessite une chaîne de connexion.",
  mongodb:
    "Interroge et gère MongoDB : rechercher et agréger des documents, inspecter collections et schéma, lancer des opérations d’administration. Nécessite une chaîne de connexion.",
  excel:
    "Lit et écrit des classeurs Excel (.xlsx) dans votre box : lire des plages, écrire cellules et formules, créer des feuilles. Sans clé API ; travaille sur les fichiers de votre box.",
  perplexity:
    "Interrogez Perplexity depuis le modèle : des réponses sourcées et ancrées dans le web pour les questions d’actualité. Nécessite une clé API Perplexity.",
  figma:
    "Donnez vos maquettes Figma au modèle : mise en page, composants, styles et contenu d’un fichier, pour générer un code d’interface fidèle. Nécessite un jeton API Figma.",
  apify:
    "Lance des Actors Apify depuis le modèle : scraper des sites, explorer des pages et extraire des données structurées à grande échelle. Nécessite un jeton API Apify.",
  elasticsearch:
    "Interroge et inspecte Elasticsearch depuis le modèle : rechercher dans les index, lancer des agrégations, lire les mappings. Nécessite l’URL du cluster et une clé API.",
  redis:
    "Lit et écrit dans une instance Redis depuis le modèle : lire et écrire des clés, gérer listes, hashes et sets, inspecter la base. Nécessite une URL de connexion Redis.",
  airbnb:
    "Recherche des logements Airbnb et leurs détails depuis le modèle : filtrer par lieu, dates et voyageurs, lire les caractéristiques d’une annonce. Sans clé API.",
  e2b: "Laissez le modèle exécuter du code dans un bac à sable distant sécurisé via E2B : lancer du Python ou du JavaScript, installer des paquets, lire le résultat. Nécessite une clé API E2B.",
  hackernews:
    "Recherche et lit Hacker News depuis le modèle : stories les plus populaires et les plus récentes, commentaires d’une story, profils d’utilisateurs. Sans clé API.",
  supabase:
    "Travaillez sur votre projet Supabase depuis le modèle : parcourir les tables, exécuter du SQL, lire les logs et gérer le schéma (lecture seule par défaut). Nécessite un jeton d’accès Supabase.",
  neon: "Gère Neon, le Postgres serverless, depuis le modèle : créer projets et branches, exécuter du SQL, inspecter les bases. Nécessite une clé API Neon.",
  dbhub:
    "Connecteur de bases de données universel : interrogez et inspectez Postgres, MySQL, SQL Server, MariaDB ou SQLite via un seul serveur et une chaîne de connexion (DSN).",
  browserbase:
    "Pilote un navigateur cloud depuis le modèle : naviguer, cliquer, remplir des formulaires, extraire du contenu et faire des captures d’écran, dans les navigateurs gérés par Browserbase. Nécessite une clé API et un ID de projet Browserbase.",
  "youtube-data":
    "Recherche sur YouTube et lit les métadonnées, statistiques et sous-titres des vidéos et des chaînes via la YouTube Data API. Nécessite une clé YouTube Data API.",
  qdrant:
    "Stocke du texte et le recherche par le sens dans une base vectorielle Qdrant : une mémoire longue durée interrogeable pour le modèle. Nécessite une URL Qdrant et un nom de collection.",
  chroma:
    "Indexe des documents et les recherche par le sens dans une base vectorielle Chroma à l’intérieur de votre box : ajouter des documents, interroger par le sens. Base éphémère, sans clé API.",
  "yahoo-finance":
    "Cours de bourse, historiques et informations sur les entreprises via Yahoo Finance : des données de marché sur lesquelles le modèle peut raisonner. Sans clé API.",
  elevenlabs:
    "Synthèse vocale, clonage de voix et transcription audio via ElevenLabs : une voix et des outils audio pour le modèle. Nécessite une clé API ElevenLabs.",
  replicate:
    "Lance sur Replicate des modèles d’image, de vidéo, d’audio et d’autres modèles de ML depuis le modèle : générer des médias et suivre les prédictions jusqu’au résultat. Nécessite un jeton API Replicate.",
  clickhouse:
    "Exécute du SQL analytique rapide sur un cluster ClickHouse depuis le modèle : explorer bases et tables, interroger des milliards de lignes. Nécessite l’hôte et des identifiants.",
  trello:
    "Gère Trello depuis le modèle : lire tableaux et listes, créer et déplacer des cartes, ajouter commentaires et checklists. Nécessite une clé API et un jeton Trello.",
  "shopify-dev":
    "Recherche dans la documentation développeur de Shopify et explore le schéma GraphQL Admin depuis le modèle, pour créer des apps Shopify plus vite. Sans clé API.",
  kubernetes:
    "Pilote un cluster Kubernetes depuis le modèle : lister et décrire des ressources, lire des logs, appliquer des manifestes. Utilise un kubeconfig présent dans votre box.",
  reddit:
    "Parcourt Reddit depuis le modèle : posts populaires d’un subreddit, détail d’un post et son arbre de commentaires. Sans clé API.",
  hubspot:
    "Travaillez avec votre CRM HubSpot depuis le modèle : lire et mettre à jour contacts, entreprises, transactions, tickets et engagements. Nécessite un jeton d’accès d’app privée HubSpot.",
  shopify:
    "Gérez votre boutique Shopify depuis le modèle : rechercher, créer et mettre à jour produits et variantes, lire et mettre à jour les commandes, consulter les clients. Nécessite un jeton d’accès Admin API.",
  wordpress:
    "Gérez un site WordPress depuis le modèle : lire, créer et mettre à jour articles et pages, parcourir médias et utilisateurs. Fonctionne avec un mot de passe d’application ; outils enrichis avec le plugin WordPress MCP.",
  "google-analytics":
    "Interrogez GA4 depuis le modèle : comptes et propriétés, rapports standards et temps réel, entonnoirs, dimensions personnalisées. Nécessite une clé de compte de service Google Cloud avec accès en lecture à la propriété.",
  "search-console":
    "Les données Search Console depuis le modèle : clics, impressions, CTR et positions par requête, page, pays ou appareil, avec filtres regex et détection de « quick wins ». Nécessite une clé de compte de service ajoutée à la propriété.",
  dataforseo:
    "Les données SEO depuis le modèle : SERP en direct, volumes de recherche, backlinks, audits on-page et analytics de domaine via l’API DataForSEO. Nécessite des identifiants API DataForSEO (paiement à l’usage).",
  clickup:
    "Gère ClickUp depuis le modèle : créer et modifier des tâches, parcourir listes et dossiers, gérer des docs. Nécessite une clé API et un ID d’équipe ClickUp.",
  discord:
    "Lit et publie sur Discord depuis le modèle : lister les canaux, lire et envoyer des messages, ajouter des réactions. Nécessite un jeton de bot Discord.",
  prometheus:
    "Interroge Prometheus depuis le modèle : requêtes PromQL instantanées et sur intervalle, liste des métriques, inspection des cibles. Nécessite l’URL de votre serveur Prometheus.",
  kagi: "Recherche sur le web via Kagi et réponses FastGPT depuis le modèle : des résultats de qualité, sans publicité. Nécessite une clé API Kagi.",
  coingecko:
    "Cours et données de marché des cryptomonnaies en direct via CoinGecko : coins, plateformes d’échange, historiques et tendances. Sans clé API (API publique).",
  nasa: "Accède aux API ouvertes de la NASA depuis le modèle : image astronomique du jour, photos des rovers martiens, astéroïdes géocroiseurs et imagerie de la Terre. Nécessite une clé API NASA gratuite.",
  pinecone:
    "Stocke des vecteurs dans Pinecone et les recherche par le sens depuis le modèle : insérer des enregistrements, interroger par le sens, gérer des index pour une mémoire longue ou du RAG. Nécessite une clé API Pinecone.",
  neo4j:
    "Interroge et met à jour une base de graphes Neo4j depuis le modèle : requêtes Cypher en lecture et en écriture, inspection du schéma. Nécessite une URL Bolt et des identifiants.",
  milvus:
    "Recherche dans une base vectorielle Milvus et la gère depuis le modèle : recherche sémantique et plein texte, gestion des collections, insertions. Nécessite une URI Milvus.",
  netlify:
    "Gère Netlify depuis le modèle : lister sites et déploiements, lire les logs de build, gérer les variables d’environnement. Nécessite un jeton d’accès personnel Netlify.",
  digitalocean:
    "Gère DigitalOcean depuis le modèle : droplets, apps App Platform, bases de données managées et ressources du compte. Nécessite un jeton API DigitalOcean.",
  searxng:
    "Métarecherche privée via une instance SearXNG : des résultats agrégés depuis de nombreux moteurs, sans pistage. Sans clé API ; nécessite l’URL d’une instance SearXNG.",
  blender:
    "Pilotez Blender depuis votre LLM : créer et modifier scènes 3D, objets et matériaux, exécuter du Python dans Blender. S’exécute en local via l’agent TwinMCP ; nécessite l’add-on BlenderMCP installé et actif dans Blender.",
  revit:
    "Interrogez votre maquette BIM Revit depuis votre LLM : requêtes sur les éléments, quantitatifs et métrés, contrôles de résistance au feu et d’accessibilité. S’exécute en local via l’agent TwinMCP : votre maquette ne quitte pas votre machine. Livré avec une maquette de démonstration intégrée ; définissez REVIT_MCP_MODE=live pour connecter un vrai Revit via l’écouteur pyRevit.",
  mapbox:
    "Outils de localisation Mapbox : géocodage et géocodage inverse, itinéraires et temps de trajet, isochrones, points d’intérêt et cartes statiques. Nécessite un jeton d’accès Mapbox.",
  resend:
    "Envoie et programme des e-mails avec Resend, et gère contacts, audiences, campagnes et domaines d’envoi. Nécessite une clé API Resend.",
  contentful:
    "Gère le contenu Contentful : lire et modifier types de contenu, entrées et assets, et les publier, dans un espace et un environnement. Nécessite un jeton de gestion Contentful.",
  postman:
    "Travaille avec Postman depuis le modèle : lister et modifier espaces de travail, collections, requêtes et environnements via l’API Postman. Nécessite une clé API Postman.",
  mysql:
    "Interroge une base MySQL : inspecter les schémas et exécuter du SQL en lecture seule (écritures désactivées). Nécessite un hôte MySQL joignable par la box et un utilisateur de la base.",
  atlassian:
    "Jira et Confluence d’Atlassian : rechercher, créer et modifier des tickets Jira, et rechercher, lire et modifier des pages Confluence. Nécessite un jeton API Atlassian.",
  odoo: "Travaille avec les enregistrements Odoo : rechercher et lire clients, produits, factures et tout autre modèle, et créer ou modifier des enregistrements. Nécessite une URL Odoo et une clé API. Sur Odoo Online, l’API externe nécessite l’offre Custom.",
  meilisearch:
    "Recherche et gère une instance Meilisearch : créer des index, ajouter et rechercher des documents, ajuster les réglages et les clés API. Nécessite une URL Meilisearch joignable par la box.",
  huggingface:
    "Recherche sur le Hub Hugging Face : modèles, datasets, Spaces et articles ; lit les fiches de modèles et de datasets et cherche dans la doc Hugging Face. Un jeton relève les limites et ouvre les dépôts privés.",
  mailgun:
    "Envoie des e-mails via Mailgun et lit les données d’envoi : domaines, événements, journaux, rebonds et statistiques. Nécessite une clé API Mailgun.",
  circleci:
    "Travaille avec les pipelines CircleCI : comprendre pourquoi un build a échoué à partir des logs, repérer les tests instables, suivre l’état des pipelines et relancer des workflows. Nécessite un jeton API personnel CircleCI.",
  datadog:
    "Interroge Datadog : incidents, moniteurs, logs, métriques, traces, tableaux de bord et hôtes. Nécessite une clé API et une clé d’application Datadog.",
  influxdb:
    "Interroge et gère InfluxDB 3 : exécuter du SQL sur des séries temporelles, lister bases et mesures, écrire des données. Nécessite l’URL et un jeton d’une instance InfluxDB 3 Core ou Enterprise.",
  paddle:
    "Gère Paddle Billing : produits, prix, clients, abonnements, transactions et rapports (sans outils destructifs). Nécessite une clé API Paddle et l’environnement auquel elle appartient.",
  xero: "Travaille avec la comptabilité Xero : contacts, factures, devis, paiements, transactions bancaires, comptes et rapports comme le compte de résultat. Nécessite une Custom Connection Xero.",
  argocd:
    "Gère les applications Argo CD : lister et inspecter les apps, voir leurs ressources, événements et logs, et les synchroniser. Nécessite l’URL et un jeton API Argo CD.",
  cloudinary:
    "Gère les médias Cloudinary : envoyer, rechercher, étiqueter, renommer et supprimer images et vidéos, et organiser les dossiers. Nécessite le cloud name, la clé API et le secret API Cloudinary.",
  bitbucket:
    "Travaille avec Bitbucket Cloud : parcourir espaces de travail et dépôts, lire le code et les diffs, relire, commenter et créer des pull requests. Nécessite un jeton API Atlassian.",
  mailtrap:
    "Envoie des e-mails via Mailtrap, les teste dans une boîte sandbox, et gère modèles, domaines d’envoi et statistiques. Nécessite un jeton API Mailtrap.",
  rollbar:
    "Analyse les erreurs dans Rollbar : lister les principaux items, lire les occurrences avec leur stack trace, suivre les déploiements et changer le statut d’un item. Nécessite un jeton d’accès Rollbar.",
  pagerduty:
    "Consulte PagerDuty : incidents, services, plannings d’astreinte, politiques d’escalade et équipes (lecture seule). Nécessite un jeton API utilisateur PagerDuty.",
  couchbase:
    "Interroge un cluster Couchbase : lister buckets, scopes et collections, lire des documents et exécuter des requêtes SQL++. Nécessite une chaîne de connexion et des identifiants de base.",
  opensearch:
    "Recherche dans un cluster OpenSearch et l’inspecte : lister index et mappings, lancer des recherches, vérifier la santé du cluster et les shards. Nécessite une URL OpenSearch joignable par la box.",
  appwrite:
    "Gère un projet Appwrite : bases et documents, utilisateurs, équipes, stockage et fonctions. Nécessite l’ID du projet et une clé API Appwrite.",
  zotero:
    "Recherche dans votre bibliothèque Zotero : trouver des articles, lire métadonnées, notes, annotations et texte intégral, gérer collections et tags. Nécessite une clé API Zotero et l’ID de votre bibliothèque.",
  jupyter:
    "Pilote un serveur Jupyter : ouvrir des notebooks, lire et modifier des cellules, exécuter du code et lire les résultats. Nécessite l’URL d’un serveur Jupyter joignable par la box.",
  grafana:
    "Explore Grafana : rechercher des tableaux de bord, interroger les sources Prometheus et Loki, lire alertes et incidents, consulter les astreintes. Nécessite l’URL Grafana et un jeton de compte de service.",
  ghost:
    "Pilote une publication Ghost depuis le modèle : articles, pages, tags, membres, newsletters, offres d’abonnement et webhooks via l’API Admin de Ghost. Nécessite l’URL du site et une clé API Admin.",
  directus:
    "Lit et modifie le contenu d’un projet Directus : collections, éléments, fichiers, flows et modèle de données, avec les droits du jeton fourni. Nécessite l’URL et un jeton Directus.",
  plausible:
    "Interroge Plausible Analytics sur votre trafic : visiteurs, pages vues, sources, pages, pays, appareils et objectifs sur n’importe quelle période, pour Plausible Cloud ou une instance auto-hébergée. Nécessite une clé Stats API.",
  deepl:
    "Traduit et reformule du texte avec DeepL : langues source et cible, niveau de formalité et glossaires, et liste des langues prises en charge. Nécessite une clé API DeepL (Free ou Pro).",
  webflow:
    "Gère des sites Webflow : collections et éléments du CMS, pages et leurs réglages SEO, code personnalisé et publication. Nécessite un jeton API de site Webflow.",
  plane:
    "Travaille dans Plane, le gestionnaire de projets open source : projets, tickets, cycles, modules, labels, états et commentaires, sur Plane Cloud ou auto-hébergé. Nécessite une clé API Plane et l’identifiant de l’espace de travail.",
  virustotal:
    "Vérifie fichiers, URL, domaines et adresses IP auprès de VirusTotal : rapports de détection, relations, comportement en sandbox et contexte de menace. Nécessite une clé API VirusTotal.",
  tmdb: "Recherche dans The Movie Database : films, séries et personnes, fiches détaillées, casting et équipe, tendances et recommandations. Nécessite un jeton de lecture TMDB gratuit.",
  discogs:
    "Recherche dans la base musicale Discogs et gère votre collection, votre liste d’envies et vos annonces sur la marketplace : sorties, artistes, labels et prix. Nécessite un jeton d’accès personnel Discogs.",
  strava:
    "Lit votre entraînement Strava : activités avec tours, flux de données et zones, segments, itinéraires, clubs et statistiques d’athlète. Nécessite une application API Strava et un jeton de rafraîchissement.",
  "home-assistant":
    "Pilote une maison Home Assistant : lire l’état des entités, allumer ou éteindre lumières et interrupteurs, lancer automatisations et scripts, chercher entités et historique. Nécessite l’URL de Home Assistant et un jeton longue durée.",
  zendesk:
    "Traite les tickets Zendesk Support : rechercher, lire, créer, mettre à jour et commenter des tickets, et consulter utilisateurs et organisations. Nécessite votre sous-domaine Zendesk, l’e-mail d’un agent et un jeton API.",
  prismic:
    "Construit des sites sur Prismic avec le modèle : conseils pour les slices et les modèles de contenu, documentation Prismic et code pour les projets Next.js, Nuxt et SvelteKit. Aucune clé API requise.",
  musicbrainz:
    "Consulte MusicBrainz, l’encyclopédie musicale ouverte : artistes, sorties, enregistrements, labels et œuvres, avec leurs identifiants et leurs liens. Aucune clé API requise.",
  jellyfin:
    "Parcourt et gère un serveur multimédia Jellyfin : recherche dans les bibliothèques, reprise de lecture, playlists, sessions, métadonnées manquantes et santé du serveur. Nécessite l’URL de Jellyfin et une clé API.",
  anilist:
    "Recherche sur AniList des animés, mangas, personnages et équipes, et lit les listes et l’activité des utilisateurs ; avec un jeton, met à jour vos propres listes. Aucune clé nécessaire pour lire.",
  umami:
    "Lit les statistiques web Umami : visiteurs, pages vues, référents, événements, sessions et données en temps réel de vos sites, en lecture seule. Fonctionne avec Umami Cloud (clé API) ou une instance auto-hébergée (URL et identifiants).",
  steam:
    "Explore une bibliothèque Steam : jeux possédés et récents, temps de jeu, succès, amis et fiches du magasin. Nécessite une clé Steam Web API et votre identifiant Steam.",
  pulumi:
    "Explore le registre Pulumi depuis le modèle : ressources et fonctions cloud de chaque fournisseur, avec leurs schémas et des exemples de code, pour écrire de l’infrastructure as code. Aucune clé API requise.",
  karakeep:
    "Recherche et range une bibliothèque de favoris Karakeep : trouver, lire, créer, étiqueter et supprimer des favoris, gérer listes et surlignages, sur votre propre instance Karakeep. Nécessite l’URL de Karakeep et une clé API.",
  adyen:
    "Travaille avec les paiements Adyen : créer des liens et sessions de paiement, consulter paiements et terminaux, gérer comptes marchands et webhooks. Nécessite une clé API Adyen ; fonctionne sur l’environnement de test par défaut.",
  "roam-research":
    "Lit et écrit dans un graphe Roam Research : chercher pages et blocs, suivre les références, ajouter blocs, plans et tâches, gérer les notes quotidiennes. Nécessite un jeton API de graphe Roam.",
  coda: "Travaille dans des docs Coda : lister docs et pages, lire le contenu des pages, créer, renommer et remplacer des pages, consulter les tableaux. Nécessite un jeton API Coda.",
  "help-scout":
    "Recherche dans les conversations, clients et boîtes Help Scout, lit les fils de discussion et cherche dans votre base de connaissances Docs. Lecture seule par défaut. Nécessite une application OAuth Help Scout.",
  coolify:
    "Pilote une instance Coolify depuis le modèle : serveurs, projets, applications, bases de données et services ; déployer, redémarrer, lire les logs et gérer les variables d’environnement. Nécessite l’URL de Coolify et un jeton API.",
  bookstack:
    "Recherche et lit un wiki BookStack : étagères, livres, chapitres et pages, avec recherche plein texte. Lecture seule par défaut ; BOOKSTACK_ENABLE_WRITE permet de créer et modifier des pages. Nécessite l’URL de BookStack et un jeton API.",
  "actual-budget":
    "Interroge un budget Actual Budget : comptes, transactions, catégories, dépenses par catégorie et bilans mensuels, en lecture seule. Nécessite l’URL de votre serveur Actual, son mot de passe et l’identifiant de synchronisation du budget.",
  immich:
    "Recherche et parcourt une photothèque Immich : recherche intelligente, albums, personnes, lieux, chronologie et statistiques du serveur. Lecture seule par défaut. Nécessite l’URL de l’API Immich et une clé API.",
  truenas:
    "Surveille et gère un serveur TrueNAS : pools, datasets, instantanés, partages, applications, alertes et santé du système. Nécessite l’URL de TrueNAS et une clé API.",
  chatwoot:
    "Traite les conversations clients Chatwoot : lister et chercher des conversations, lire et envoyer des messages, assigner des agents, étiqueter et résoudre, consulter les contacts. Nécessite l’URL de Chatwoot, un jeton d’accès API et l’identifiant du compte.",
  airflow:
    "Pilote Apache Airflow via son API REST : lister et déclencher des DAG, suivre les exécutions et instances de tâches, lire les logs, gérer variables, connexions et pools. Nécessite l’URL d’Airflow et des identifiants.",
  rabbitmq:
    "Inspecte et pilote un broker RabbitMQ : files, exchanges, liaisons, connexions et messages, via AMQP et l’API de gestion. Nécessite l’hôte du broker et des identifiants.",
  outline:
    "Recherche, lit et modifie une base de connaissances Outline : documents, collections, commentaires et rétroliens, sur Outline Cloud ou auto-hébergé. Nécessite une clé API Outline.",
  paperless:
    "Recherche et organise une archive de documents Paperless-ngx : recherche plein texte, détails et contenu des documents, tags, correspondants et types de documents. Nécessite l’URL de Paperless et un jeton API.",
  unraid:
    "Surveille et gère un serveur Unraid : array et disques, conteneurs Docker, machines virtuelles, partages, notifications et infos système, via l’API Unraid. Nécessite l’URL de l’API Unraid et une clé API.",
  vikunja:
    "Gère les tâches Vikunja : projets, tâches, étiquettes, échéances, colonnes kanban et rappels, sur votre propre instance Vikunja. Nécessite l’URL de Vikunja et un jeton API.",
  mealie:
    "Cuisine avec Mealie : chercher et lire des recettes, planifier les repas et gérer les listes de courses, sur votre propre instance Mealie. Nécessite l’URL de Mealie et un jeton API.",
  gitea:
    "Travaille avec un serveur Gitea ou Forgejo : dépôts, fichiers, branches, tickets, pull requests et versions. Nécessite l’URL de Gitea et un jeton d’accès.",
  pfsense:
    "Inspecte et gère un pare-feu pfSense : interfaces, règles et alias, NAT, baux DHCP, état des VPN, services et logs, via le paquet REST API de pfSense. MCP_READ_ONLY ne laisse que les outils de lecture. Nécessite l’URL de pfSense et une clé API.",
  proxmox:
    "Gère un cluster Proxmox VE : nœuds, machines virtuelles et conteneurs, stockage, instantanés et sauvegardes ; démarrer, arrêter, créer et inspecter, via l’API Proxmox. Nécessite l’hôte Proxmox et un jeton API.",
  metabase:
    "Explore une instance Metabase : lister tableaux de bord, questions, collections et bases, lancer des questions enregistrées et des requêtes SQL, lire les résultats. Nécessite l’URL de Metabase et une clé API (ou un identifiant et un mot de passe).",
  redash:
    "Interroge vos données via Redash : lister sources, requêtes et tableaux de bord, lancer des requêtes enregistrées ou ponctuelles, lire les résultats, avec des garde-fous sur les requêtes lourdes. Nécessite l’URL de Redash et une clé API utilisateur.",
  brevo:
    "Travaille avec Brevo (ex-Sendinblue) : contacts et listes, campagnes e-mail et leurs statistiques, e-mails transactionnels et modèles. Nécessite une clé API Brevo.",
  plex: "Parcourt un serveur Plex : chercher dans les bibliothèques, voir « On Deck » et les ajouts récents, historique et statistiques de visionnage, listes de lecture et collections. Nécessite l’URL de Plex et un jeton Plex.",
  erpnext:
    "Travaille dans ERPNext ou toute appli Frappe : lire et modifier clients, articles, commandes, factures, stock et tâches, et lancer des rapports, sur Frappe Cloud ou auto-hébergé. Nécessite l’URL d’ERPNext, une clé API et son secret.",
  twenty:
    "Travaille dans le CRM open source Twenty : personnes, entreprises, opportunités, notes et tâches ; chercher, créer et modifier des fiches. Nécessite une clé API Twenty ; fonctionne avec Twenty Cloud ou auto-hébergé.",
  twitch:
    "Consulte Twitch : chaînes, streams en direct, jeux populaires, clips, vidéos et plannings, via l’API Helix de Twitch. Nécessite l’ID client et le secret d’une application développeur Twitch.",
  listmonk:
    "Pilote un serveur de newsletters listmonk : abonnés et listes, campagnes, modèles et statistiques des campagnes. Nécessite l’URL de listmonk, un utilisateur API et son jeton.",
  "node-red":
    "Travaille avec une instance Node-RED : lister, lire, créer et modifier des flux et des nœuds, voir les types de nœuds installés et déclencher des nœuds inject, via l’API d’admin de Node-RED. Nécessite l’URL de Node-RED.",
  nomad:
    "Pilote un cluster HashiCorp Nomad : jobs, allocations, déploiements, nœuds, espaces de noms et variables ; inspecter, lancer, mettre à l’échelle et arrêter. Nécessite l’adresse de Nomad et un jeton ACL.",
  mlflow:
    "Explore un serveur de suivi MLflow : expériences, exécutions, paramètres, métriques et artefacts, ainsi que le registre de modèles avec ses versions et alias. Nécessite l’URI de suivi MLflow.",
  portainer:
    "Gère Docker et Swarm via Portainer : environnements, stacks, services, conteneurs, images, volumes et réseaux ; inspecter, déployer, mettre à jour et redémarrer. Nécessite l’URL de Portainer et un jeton d’accès.",
  authentik:
    "Administre un fournisseur d’identité authentik : utilisateurs et groupes, applications, fournisseurs, flux et événements ; lister, créer et modifier. Nécessite l’URL d’authentik et un jeton API.",
  mailchimp:
    "Travaille avec Mailchimp : audiences et membres, campagnes et leurs rapports, modèles, automatisations et tags. Lecture seule par défaut ; MAILCHIMP_READ_ONLY à false autorise les modifications. Nécessite une clé API Mailchimp.",
  "adguard-home":
    "Gère un filtre DNS AdGuard Home : état et statistiques, journal des requêtes, listes de filtres, règles personnalisées, clients et réécritures DNS, et activation de la protection. Nécessite l’URL d’AdGuard Home et l’identifiant admin.",
  clockify:
    "Suit le temps avec Clockify : espaces de travail, projets, clients, tâches, tags, entrées de temps et rapports. Lecture seule par défaut ; CLOCKIFY_ACCESS_MODE à full permet de saisir et modifier du temps. Nécessite une clé API Clockify.",
  woocommerce:
    "Pilote une boutique WooCommerce : produits et variantes, commandes, clients, coupons et rapports de ventes, via l’API REST de WooCommerce. Nécessite l’URL de la boutique, une clé API REST et son secret.",
  freshrss:
    "Lit vos flux FreshRSS : articles non lus et favoris, flux et catégories, recherche, et marquage lu ou favori, via l’API de FreshRSS. Nécessite l’URL de FreshRSS, l’utilisateur et le mot de passe d’API.",
  prefect:
    "Pilote les workflows Prefect : flows, déploiements et exécutions, work pools et files, blocks et variables ; inspecter, déclencher des exécutions et suivre leur état. Nécessite l’URL de l’API Prefect, et une clé API pour Prefect Cloud.",
  toggl:
    "Suit le temps avec Toggl Track : démarrer et arrêter des chronos, lister et modifier les entrées de temps, gérer projets, clients, tags et espaces de travail. Nécessite un jeton API Toggl.",
  superset:
    "Explore Apache Superset : tableaux de bord, graphiques, jeux de données et bases, requêtes SQL Lab et lecture des résultats. Nécessite l’URL de Superset, un nom d’utilisateur et un mot de passe.",
  mattermost:
    "Travaille dans Mattermost : lister équipes et canaux, lire et chercher messages et fils, publier et répondre, réagir, consulter les utilisateurs. Nécessite l’URL de Mattermost et un jeton de bot ou d’accès personnel.",
  cockroachdb:
    "Interroge un cluster CockroachDB : lister bases, tables et schémas, lancer du SQL, consulter l’état du cluster et des nœuds. Lecture seule par défaut ; CRDB_READ_ONLY à false autorise les écritures. Nécessite l’hôte du cluster et des identifiants SQL.",
  jenkins:
    "Travaille avec un serveur Jenkins : lister jobs et builds, lire les logs de console et les résultats de tests, suivre la file et les nœuds, lancer des builds avec paramètres. Nécessite l’URL de Jenkins, un nom d’utilisateur et un jeton API.",
  hetzner:
    "Gère Hetzner Cloud : serveurs, volumes, réseaux, pare-feu, répartiteurs de charge, IP flottantes et instantanés, ainsi que les zones et enregistrements Hetzner DNS. Nécessite un jeton API Hetzner Cloud.",
  traefik:
    "Inspecte un proxy Traefik, en lecture seule : routeurs, services, middlewares, points d’entrée et leur santé, pour HTTP, TCP et UDP. Nécessite l’URL de l’API Traefik.",
  vultr:
    "Gère l’infrastructure Vultr : instances, Kubernetes, stockage bloc et objet, répartiteurs de charge, pare-feu, domaines et enregistrements DNS, facturation. Nécessite une clé API Vultr.",
  "semantic-scholar":
    "Recherche des articles scientifiques sur Semantic Scholar : articles, auteurs, citations et références, recommandations et détails des articles. Fonctionne sans clé ; une clé API relève les limites de débit.",
  "rocket-chat":
    "Travaille dans Rocket.Chat : lister canaux, groupes et messages directs, lire l’historique et les non-lus, chercher, publier des messages. Nécessite l’URL de Rocket.Chat, votre identifiant utilisateur et un jeton d’accès personnel.",
  wikijs:
    "Recherche et lit une base de connaissances Wiki.js : recherche plein texte, contenu des pages, arborescence et modifications récentes. Nécessite l’URL de Wiki.js et une clé API.",
  octoprint:
    "Pilote des imprimantes 3D depuis le modèle : état, températures, fichiers et impressions ; lancer, mettre en pause et annuler, sur OctoPrint, Klipper (Moonraker), Duet, Repetier-Server et Prusa. Nécessite l’adresse de l’imprimante joignable depuis Internet et sa clé API.",
  gumroad:
    "Gère une boutique Gumroad : produits, ventes, abonnés, codes promo et clés de licence. Nécessite un jeton d’accès Gumroad.",
  "wolfram-alpha":
    "Interroge Wolfram|Alpha : mathématiques exactes, conversions d’unités, données scientifiques et techniques, finance, dates et faits, calculés plutôt que devinés. Nécessite un App ID Wolfram|Alpha.",
  "firefly-iii":
    "Travaille avec le gestionnaire de finances personnelles Firefly III : comptes, transactions, budgets, catégories, factures, tirelires et rapports. Nécessite l’URL de Firefly III et un jeton d’accès personnel.",
  calendly:
    "Travaille avec Calendly : vos types d’événements, rendez-vous planifiés et invités, disponibilités, et annulation d’événements. Nécessite un jeton d’accès personnel Calendly.",
  ntfy: "Vous joint sur votre téléphone via ntfy : le modèle envoie des notifications push sur un topic et peut attendre votre réponse, pour qu’une longue tâche demande avant de continuer. Fonctionne avec ntfy.sh ou votre propre serveur ntfy.",
  ollama:
    "Utilise des modèles Ollama depuis votre client : lister, télécharger et inspecter des modèles, discuter ou générer du texte et des embeddings, sur Ollama Cloud ou votre propre serveur Ollama. Nécessite l’hôte Ollama.",
  consul:
    "Inspecte un cluster HashiCorp Consul, en lecture seule : catalogue de services et contrôles de santé, nœuds et magasin clé-valeur. Nécessite l’adresse de Consul.",
  matomo:
    "Lit les statistiques Web de Matomo : visites, pages vues, sources, objectifs, événements, appareils et visiteurs en direct, pour chacun de vos sites. Nécessite l’URL de Matomo et un jeton d’authentification.",
  graylog:
    "Recherche dans les logs Graylog : recherches sur une période, lecture des messages et des champs, liste des flux. Nécessite l’URL de Graylog et un jeton API.",
  upstash:
    "Gère Upstash depuis le modèle : créer et inspecter des bases Redis, lancer des requêtes Redis, consulter l’usage et les sauvegardes, travailler avec QStash et Workflow. Nécessite l’e-mail du compte Upstash et une clé API de gestion.",
  sncf: "Prépare des trajets en train en France avec les données ouvertes de la SNCF : gares, départs et arrivées, itinéraires entre deux lieux, perturbations. Nécessite une clé API SNCF gratuite.",
  pexels:
    "Trouve des photos et vidéos libres sur Pexels : recherche par mot-clé, couleur et orientation, sélections et tendances, liens de téléchargement avec le crédit du photographe. Nécessite une clé API Pexels gratuite.",
  sonarr:
    "Pilote Sonarr depuis le modèle : chercher et ajouter des séries, voir le calendrier des épisodes à venir, la file et l’historique des téléchargements, lancer des recherches. Nécessite l’URL de Sonarr et sa clé API.",
  radarr:
    "Pilote Radarr depuis le modèle : chercher et ajouter des films, voir les sorties à venir, la file et l’historique des téléchargements, lancer des recherches. Nécessite l’URL de Radarr et sa clé API.",
  openproject:
    "Travaille dans OpenProject : projets, lots de travaux, statuts, responsables, versions et temps passé ; chercher, créer et modifier. Nécessite l’URL d’OpenProject et une clé API.",
  teamcity:
    "Travaille avec JetBrains TeamCity : projets et configurations de build, builds et leurs logs, résultats de tests et problèmes, lancement de builds. Nécessite l’URL de TeamCity et un jeton d’accès.",
  "octopus-deploy":
    "Consulte Octopus Deploy en lecture seule : projets, environnements, versions, déploiements et leurs logs, tenants et runbooks. Nécessite l’URL du serveur Octopus et une clé API.",
  opsgenie:
    "Gère les alertes et astreintes Opsgenie : lister, acquitter, clore et commenter des alertes, voir qui est d’astreinte, consulter équipes et plannings. Nécessite une clé API Opsgenie.",
  "new-relic":
    "Interroge New Relic : requêtes NRQL, applications APM, alertes et incidents, tests synthétiques et entités. Nécessite une clé API utilisateur New Relic et l’identifiant du compte.",
  jaeger:
    "Explore des traces distribuées dans Jaeger : lister services et opérations, chercher des traces par service, tags et durée, lire une trace span par span. Nécessite l’URL de l’API de requête Jaeger.",
  rancher:
    "Inspecte les clusters gérés par Rancher, en lecture seule par défaut : clusters, projets, espaces de noms, charges de travail, pods, services, nœuds et événements. Nécessite l’URL de Rancher et un jeton API.",
  loops:
    "Travaille avec les e-mails Loops : contacts et leurs propriétés, listes de diffusion, événements qui déclenchent des loops, e-mails transactionnels. Nécessite une clé API Loops.",
  telegram:
    "Vous parle via un bot Telegram : le modèle vous envoie messages, photos et fichiers et lit vos réponses, pour qu’une longue tâche rende compte et pose ses questions sur Telegram. Nécessite le jeton d’un bot créé avec @BotFather ; écrivez une fois au bot pour relier la conversation.",
  mistral:
    "Utilise les modèles de Mistral AI depuis votre client : chat et complétion, code avec Codestral, embeddings, OCR de documents et modération, via l’API Mistral. Nécessite une clé API Mistral.",
  emby: "Parcourt un serveur multimédia Emby : chercher dans les bibliothèques, voir les nouveautés et ce qui est regardé, sessions, listes de lecture et collections. Nécessite l’URL d’Emby et une clé API.",
  dynatrace:
    "Enquête avec Dynatrace : problèmes et vulnérabilités, logs et métriques via des requêtes DQL sur Grail, entités et analyseurs Davis. Nécessite l’URL de votre plateforme Dynatrace et un jeton de plateforme.",
  vonage:
    "Utilise les API de communication Vonage : consulter le solde et les numéros, envoyer des SMS et des messages WhatsApp et RCS, consulter les applications. Nécessite une clé API et un secret Vonage ; les messages sont facturés sur votre compte Vonage.",
  pusher:
    "Travaille avec Pusher Channels : déclencher des événements sur des canaux, lister les canaux occupés et leurs utilisateurs, consulter l’état d’un canal. Nécessite l’ID, la clé, le secret et le cluster de votre application Pusher.",
  shortcut:
    "Travaille dans Shortcut : stories, epics, itérations, objectifs et équipes ; chercher, créer et modifier des stories, les faire avancer dans le workflow et les commenter. Nécessite un jeton API Shortcut.",
  "canvas-lms":
    "Utilise Canvas LMS depuis le modèle : cours, devoirs et échéances, notes, annonces, modules et fichiers. En lecture seule sauf si vous autorisez l’écriture. Nécessite l’URL de Canvas et un jeton d’accès.",
  langsmith:
    "Explore LangSmith : fils de conversation, exécutions et traces, prompts, jeux de données et expériences, pour déboguer et évaluer des applications LLM. Nécessite une clé API LangSmith.",
  tripadvisor:
    "Trouve hôtels, restaurants et attractions avec Tripadvisor : recherche par nom ou autour d’un lieu, puis détails, notes, avis et photos. Nécessite une clé API Content de Tripadvisor.",
  surrealdb:
    "Interroge SurrealDB : lancer du SurrealQL, lire, créer, modifier et supprimer des enregistrements, travailler avec leurs relations. Nécessite l’URL, l’espace de noms, la base et les identifiants de votre SurrealDB.",
  gitbook:
    "Lit votre documentation GitBook : organisations, espaces, pages et leur contenu, collections et fichiers, recherche dans un espace. Nécessite un jeton API GitBook.",
  accuweather:
    "Donne la météo d’AccuWeather : conditions actuelles et prévisions heure par heure et jour par jour pour n’importe quel lieu. Nécessite une clé API AccuWeather gratuite.",
  okta: "Administre Okta, en lecture seule par défaut : utilisateurs, groupes, applications et leurs affectations, politiques et journaux système. Nécessite votre domaine Okta et un jeton API.",
  arangodb:
    "Travaille avec ArangoDB : requêtes AQL, collections, documents, index et graphes, parcours des relations. Nécessite l’URL, la base et les identifiants de votre ArangoDB.",
  trino:
    "Interroge des données via Trino : lister catalogues, schémas et tables, décrire les colonnes et lancer du SQL sur toutes les sources reliées à Trino. Nécessite l’hôte et l’utilisateur de votre cluster Trino.",
  timescaledb:
    "Analyse des séries temporelles dans TimescaleDB : lister les hypertables, lancer du SQL avec time buckets et agrégats continus, voir chunks et compression. Nécessite les paramètres de connexion de votre base.",
  moodle:
    "Utilise Moodle depuis le modèle : vos cours et leur contenu, devoirs et échéances, notes, forums et événements du calendrier. Nécessite l’URL du service web de votre Moodle et un jeton.",
  hasura:
    "Interroge une API GraphQL Hasura : introspection du schéma, tables et leurs champs, requêtes et mutations. Nécessite le point d’accès GraphQL de Hasura et le secret admin.",
  pocketbase:
    "Travaille avec un backend PocketBase : collections et leur schéma, chercher, créer, modifier et supprimer des enregistrements. Nécessite l’URL de PocketBase et l’e-mail et le mot de passe d’un superutilisateur, ou un jeton.",
  strapi:
    "Gère le contenu de Strapi : types de contenu et leurs champs, entrées à chercher, créer, modifier et publier, envoi de médias. Nécessite l’URL de Strapi et un jeton API.",
  deepseek:
    "Utilise les modèles DeepSeek depuis votre client : chat avec DeepSeek-V3 ou le modèle de raisonnement R1 et complétions via l’API DeepSeek. Nécessite une clé API DeepSeek.",
  redmine:
    "Travaille dans Redmine : projets, demandes, trackers, statuts, temps passé et pages wiki, via toute l’API REST de Redmine. Nécessite l’URL de Redmine et une clé API.",
  codecov:
    "Repère les trous de couverture de tests avec Codecov : couverture d’un dépôt, de ses fichiers et leurs lignes non couvertes, pour choisir quoi tester ensuite. Nécessite une clé API Codecov et l’URL du dépôt.",
  "x-twitter":
    "Publie et cherche sur X : publier des posts depuis votre compte et chercher des posts récents. Nécessite les quatre clés d’une application développeur X ; X facture l’usage de son API à part.",
  forgejo:
    "Travaille sur une instance Forgejo ou Gitea comme Codeberg : dépôts, fichiers et commits, tickets et étiquettes, pull requests et revues, versions et Actions. Nécessite l’URL de l’instance et un jeton d’accès.",
  producthunt:
    "Explore Product Hunt : lancements du jour et passés, votes, commentaires et créateurs d’un produit, sujets et collections, pour surveiller un marché ou préparer un lancement. Nécessite un jeton API Product Hunt.",
  "better-stack":
    "Fouille vos logs Better Stack : lister les sources, interroger les logs en SQL sur une période, trouver erreurs et tendances. Nécessite un jeton API Better Stack et les identifiants ClickHouse de vos sources.",
  square:
    "Consulte votre activité Square, en lecture seule par défaut : paiements, commandes, catalogue et stock, clients, points de vente et équipe. Nécessite un jeton d’accès Square.",
  make: "Lance vos scénarios Make comme des outils : chaque scénario à la demande de votre équipe devient un outil que le modèle peut appeler, avec ses entrées, et renvoie le résultat du scénario. Nécessite une clé API Make, votre zone et l’ID d’équipe.",
  zulip:
    "Travaille dans Zulip : lire et envoyer des messages dans les canaux et sujets, messages privés, recherche, réactions, utilisateurs et canaux. Nécessite l’URL de votre Zulip et l’e-mail et la clé API d’un bot ou d’un utilisateur.",
  "terraform-registry":
    "Cherche dans le Terraform Registry : providers et leurs ressources et sources de données, références d’arguments et exemples, modules avec leurs entrées et sorties. Aucune clé nécessaire.",
  sonarqube:
    "Contrôle la qualité du code avec SonarQube ou SonarCloud : projets, quality gates, problèmes et points sensibles de sécurité, métriques et couverture. Nécessite l’URL de SonarQube et un jeton.",
  gemini:
    "Utilise Google Gemini depuis votre client : chat et second avis, réponses appuyées sur Google Search, analyse et génération d’images, recherche approfondie. Nécessite une clé API Gemini.",
  "lemon-squeezy":
    "Consulte votre boutique Lemon Squeezy : commandes, abonnements, clients, produits et variantes, réductions et clés de licence. Nécessite une clé API Lemon Squeezy.",
  databricks:
    "Travaille avec Databricks : clusters, jobs et leurs exécutions, notebooks et espace de travail, Unity Catalog, SQL sur un entrepôt. Nécessite l’URL de l’espace de travail et un jeton d’accès personnel.",
  lastfm:
    "Explore la musique avec Last.fm : artistes, albums et titres avec suggestions similaires et tags, classements, historique d’écoute et artistes favoris d’un utilisateur. Nécessite une clé API Last.fm gratuite.",
  lichess:
    "Les échecs avec Lichess : joueurs, classements et parties, analyse de positions avec le moteur en ligne, problèmes à résoudre et explorateur d’ouvertures. Aucune clé nécessaire pour les données publiques.",
  "pi-hole":
    "Gère Pi-hole : état du blocage et statistiques, domaines et clients les plus actifs, journal des requêtes, listes d’autorisation et de blocage, pause du blocage. Nécessite l’URL de Pi-hole et un mot de passe d’application.",
  opnsense:
    "Administre un pare-feu OPNsense : interfaces, règles et alias de pare-feu, baux DHCP, routes, services et état du système. Nécessite l’URL d’OPNsense et une clé et un secret API.",
  giphy:
    "Trouve des GIF sur GIPHY : recherche par mot-clé et liens prêts à coller. Nécessite une clé API GIPHY gratuite.",
  "cal-com":
    "Travaille avec les rendez-vous Cal.com : types d’événements, disponibilités et plannings, réservations à consulter, déplacer ou annuler. Nécessite une clé API Cal.com.",
  myanimelist:
    "Explore anime et mangas avec MyAnimeList : recherche, fiches, classements et anime de la saison, et vos propres listes avec un jeton de rafraîchissement. Nécessite un client ID MyAnimeList.",
  typeform:
    "Travaille avec Typeform : lister et lire vos formulaires, les créer et les modifier, récupérer et analyser leurs réponses. Nécessite un jeton d’accès personnel Typeform.",
  "uptime-kuma":
    "Gère les sondes Uptime Kuma depuis le modèle : lister les sondes et leur état, en ajouter ou en supprimer. Nécessite l’URL d’Uptime Kuma et un compte.",
  mixpanel:
    "Interroge les analyses Mixpanel : événements, entonnoirs et profils utilisateurs, et ajout d’annotations sur vos graphiques. Nécessite un secret API Mixpanel.",
  pixabay:
    "Trouve des images et vidéos libres sur Pixabay : photos, illustrations, vecteurs et clips par mot-clé, couleur, orientation et catégorie, avec liens de téléchargement. Nécessite une clé API Pixabay gratuite.",
  flightaware:
    "Suit les vols avec FlightAware AeroAPI : statut et position d’un vol, départs et arrivées d’un aéroport, compagnies et appareils. Nécessite une clé AeroAPI ; FlightAware facture chaque requête.",
  koyeb:
    "Déploie et fait tourner des applications sur Koyeb : apps et services, déploiements et leurs logs, instances, domaines et secrets. Nécessite un jeton API Koyeb.",
  iconify:
    "Trouve des icônes avec Iconify : recherche parmi plus de 200 000 icônes open source de jeux comme Material, Lucide et Tabler, et récupère leur SVG. Aucune clé nécessaire.",
  wallabag:
    "Travaille avec votre bibliothèque wallabag de lecture différée : enregistrer des articles, les chercher et les lire, gérer étiquettes, favoris et archives. Nécessite l’URL de wallabag, un client API et votre compte.",
  "stack-overflow":
    "Cherche sur Stack Overflow : questions et réponses acceptées par mot-clé, tag ou message d’erreur, pour voir comment d’autres ont résolu un problème. Une clé Stack Exchange gratuite relève la limite de requêtes.",
  pypi: "Consulte les paquets Python sur PyPI : versions et historique, dépendances, compatibilité Python, statistiques de téléchargement et comparaisons. Aucune clé nécessaire.",
  pubmed:
    "Cherche dans la littérature biomédicale de PubMed : articles par sujet, auteur ou revue, résumés et métadonnées, articles liés. Une clé API NCBI et un e-mail relèvent la limite de requêtes.",
  npm: "Consulte les paquets npm : versions, dépendances, tendances de téléchargement, taille du bundle, vulnérabilités connues et comparaisons. Aucune clé nécessaire.",
  mendeley:
    "Travaille avec votre bibliothèque Mendeley : chercher des documents, lire leurs métadonnées et annotations, parcourir dossiers et groupes, chercher dans le catalogue Mendeley. Nécessite une application Mendeley et un jeton de rafraîchissement.",
  malt: "Gère votre back-office Malt : les factures que vous émettez, la commission que Malt vous facture, l’état des paiements et, pour les entreprises, la gestion des utilisateurs. En lecture seule sauf si vous autorisez l’écriture. Nécessite un jeton API Malt.",
  dropbox:
    "Utilise votre Dropbox : lister les dossiers, chercher, télécharger et envoyer des fichiers. Nécessite la clé et le secret d’une application Dropbox et un jeton de rafraîchissement pour votre compte.",
  "docker-hub":
    "Consulte les images de Docker Hub : recherche par mot-clé, nombre de téléchargements et d’étoiles, statut officiel et vérifié, descriptions et tags. Aucune clé nécessaire.",
  airbyte:
    "Pilote les pipelines de données Airbyte : sources, destinations et connexions, lancer et suivre les synchronisations, espaces de travail. Nécessite l’URL de l’API Airbyte et l’ID et le secret d’une application.",
  wise: "Consulte votre compte Wise, en lecture seule par défaut : soldes, paiements par carte, virements, conversions et bénéficiaires de vos profils. Les virements qu’il prépare restent à payer par vous dans l’app Wise. Nécessite un jeton API Wise.",
  zenodo:
    "Cherche dans Zenodo, le dépôt de recherche ouvert du CERN : jeux de données, articles, logiciels et leurs versions, avec DOI, fichiers et licences. Aucune clé nécessaire.",
  pinboard:
    "Cherche dans vos favoris Pinboard, en lecture seule : retrouver des liens enregistrés par texte ou étiquette, lister les favoris récents et vos étiquettes. Nécessite votre jeton API Pinboard.",
  gerrit:
    "Fait la revue de code sur Gerrit : chercher des changements, lire leurs fichiers, diffs et commentaires, obtenir des suggestions de relecteurs. En lecture seule sauf si vous autorisez l’écriture. Nécessite l’URL de Gerrit, votre identifiant et votre mot de passe HTTP.",
  audiobookshelf:
    "Parcourt votre serveur Audiobookshelf : bibliothèques, livres audio et podcasts, leurs détails et chapitres, votre progression d’écoute. Nécessite l’URL d’Audiobookshelf et un jeton API.",
  caddy:
    "Gère un serveur web Caddy par son API d’administration : lire et modifier la configuration, les routes, les reverse proxies et le TLS, recharger sans risque. Nécessite une API d’administration Caddy joignable depuis le serveur.",
  codacy:
    "Suit la qualité du code avec Codacy : notes des dépôts, problèmes, duplication et couverture, résultats des pull requests et alertes de sécurité. Nécessite un jeton de compte Codacy.",
  unsplash:
    "Trouve des photos sur Unsplash : recherche de photos, collections et photographes, thèmes, chaque photo avec son attribution. Nécessite une clé d’accès Unsplash gratuite.",
  mainwp:
    "Gère plusieurs sites WordPress depuis votre tableau de bord MainWP : état des sites, extensions, thèmes, mises à jour disponibles et synchronisations. Le mode sûr, actif par défaut, bloque les actions destructrices. Nécessite l’URL du tableau de bord et un mot de passe d’application.",
  "onlyoffice-docspace":
    "Travaille dans ONLYOFFICE DocSpace : salles, dossiers et fichiers, partage et niveaux d’accès, personnes. Nécessite l’URL de votre DocSpace et une clé API.",
  kibana:
    "Travaille avec Kibana : chercher dans les données Elasticsearch, trouver et modifier tableaux de bord et autres objets enregistrés, contrôler leur état, appeler l’API Kibana. Nécessite l’URL de Kibana et une clé API.",
  appsignal:
    "Analyse vos applications avec AppSignal : exceptions, requêtes lentes, incidents de performance et anomalies, logs, métriques et déploiements. Nécessite une clé API AppSignal.",
  "pagespeed-insights":
    "Mesure des pages web avec Google PageSpeed Insights : Core Web Vitals, diagnostics Lighthouse, analyses par lot et comparaisons. Une clé API Google gratuite relève le quota et donne accès aux données de terrain.",
  cratedb:
    "Interroge CrateDB en SQL, en lecture seule : examiner tables et colonnes, contrôler l’état du cluster, chercher dans la documentation CrateDB. Nécessite l’URL de votre cluster.",
  ghostfolio:
    "Consulte votre portefeuille Ghostfolio, en lecture seule par défaut : positions, performance, dividendes, opérations, comptes et liste de suivi. Nécessite l’URL de Ghostfolio et votre jeton de sécurité.",
  greptimedb:
    "Interroge métriques, logs et traces dans GreptimeDB : requêtes SQL et de style PromQL, description des tables, plans de requête, pipelines et tableaux de bord. SQL en lecture seule par défaut. Nécessite l’adresse de GreptimeDB.",
  limesurvey:
    "Pilote des enquêtes LimeSurvey : créer et modifier questionnaires et questions, gérer les participants, envoyer des invitations, exporter les réponses. Nécessite l’API RemoteControl 2 en mode JSON-RPC et un compte.",
  mastodon:
    "Utilise votre compte Mastodon, en lecture seule par défaut : fils, notifications, signets, listes, recherche et tendances ; activez l’écriture pour publier et répondre. Nécessite votre instance et un jeton d’accès.",
  "deutsche-bahn":
    "Prépare des trajets en train en Allemagne avec les données en direct de la Deutsche Bahn : itinéraires, départs en gare, retards, perturbations, grèves et solutions de rechange. Aucune clé nécessaire.",
  nixos:
    "Consulte paquets et options Nix : nixpkgs, réglages NixOS, Home Manager et nix-darwin, et les versions passées d’un paquet. Aucune clé nécessaire.",
  nextcloud:
    "Travaille avec votre Nextcloud : fichiers, notes, agendas et tâches, contacts. Nécessite l’URL de Nextcloud, votre identifiant et un mot de passe d’application.",
  porkbun:
    "Gère vos domaines chez Porkbun, en lecture seule par défaut : enregistrements DNS et DNSSEC, serveurs de noms, redirections, certificats SSL, disponibilité et prix. Nécessite une clé API Porkbun et son secret.",
  scaleway:
    "Gère des ressources cloud Scaleway : par défaut instances, Kubernetes, bases de données, stockage objet, conteneurs, domaines et facturation. Les suppressions restent bloquées sauf si vous les autorisez. Nécessite une clé API Scaleway.",
  migadu:
    "Gère votre hébergement e-mail chez Migadu : domaines, boîtes, alias, identités, transferts, réécritures et réponses automatiques. Nécessite votre e-mail d’administration Migadu et une clé API.",
  orcid:
    "Cherche des chercheurs sur ORCID : profils, affiliations et publications, avec export BibTeX et RIS. Aucune clé nécessaire ; des identifiants gratuits relèvent la limite quotidienne.",
  changedetection:
    "Surveille les changements de pages web avec changedetection.io : ajouter et modifier des surveillances, revérifier une page, voir son historique et les différences entre versions, classer par étiquette. Nécessite l’URL de changedetection.io et une clé API.",
  "antv-chart":
    "Dessine des graphiques avec AntV : courbes, barres, camemberts, radars, Sankey, treemaps, cartes, cartes mentales, organigrammes et diagrammes de flux. Aucune clé nécessaire. Les données du graphique sont envoyées au service de rendu public d’AntV.",
  vuetify:
    "Construit des interfaces Vue avec Vuetify : API des composants et directives par version, guides de fonctionnalités et d’installation, notes de version et plans de migration. Aucune clé nécessaire pour lire la documentation.",
  "chakra-ui":
    "Construit des interfaces React avec Chakra UI : lister les composants, lire leurs props et exemples, personnaliser le thème, relire du code qui passe de la v2 à la v3. Aucune clé nécessaire.",
  "shadcn-ui":
    "Travaille avec shadcn/ui : code source, démos et métadonnées des composants, blocs prêts à l’emploi et thèmes. Un jeton GitHub relève la limite de requêtes.",
  tailscale:
    "Surveille votre réseau Tailscale, en lecture seule par défaut : appareils, règles d’accès, DNS, clés d’authentification, utilisateurs et journal d’audit. Nécessite une clé API Tailscale.",
  "google-tag-manager":
    "Gère Google Tag Manager : comptes, conteneurs, balises, déclencheurs et variables, espaces de travail et versions. Nécessite un compte de service Google ajouté à votre conteneur GTM.",
  testrail:
    "Gère les tests dans TestRail : cas, suites, sections, campagnes, plans et résultats. Les suppressions restent bloquées sauf si vous les autorisez. Nécessite l’URL de TestRail, votre e-mail et une clé API.",
  hashnode:
    "Tient votre blog Hashnode : écrire, programmer et publier des brouillons, modifier des articles, gérer les séries, chercher dans les publications. Nécessite un jeton d’accès Hashnode.",
  "sumo-logic":
    "Enquête avec Sumo Logic : chercher dans les logs, interroger les métriques, gérer moniteurs, alertes, tableaux de bord et collecteurs. Nécessite un identifiant et une clé d’accès.",
  codemagic:
    "Lance des builds mobiles sur Codemagic : démarrer, suivre et annuler des builds, lire les logs, récupérer les artefacts, gérer applications, variables, webhooks et caches. Nécessite un jeton API Codemagic.",
  printables:
    "Trouve des modèles 3D sur Printables : recherche par mot-clé et catégorie, fiches et licences des modèles, liste des fichiers, auteurs, liens de téléchargement. Aucune clé nécessaire.",
  pythonanywhere:
    "Gère votre compte PythonAnywhere : lire et envoyer des fichiers, créer, configurer et recharger applications web et sites, programmer des tâches. Nécessite votre nom d’utilisateur et un jeton API.",
  roboflow:
    "Travaille avec des projets de vision par ordinateur Roboflow : parcourir projets et versions de jeux de données, chercher et envoyer des images, ajouter étiquettes et annotations. Suppressions, remplacement d’étiquettes et nouvelles versions restent bloqués sauf si vous les autorisez. Nécessite une clé API privée.",
  "srg-ssr":
    "Consulte les données des médias publics suisses SRG SSR : météo, émissions TV et radio, programme, directs, votations et élections. Nécessite des identifiants développeur SRG SSR gratuits.",
  favro:
    "Organise le travail dans Favro : tableaux, colonnes et couloirs, créer, déplacer, attribuer et étiqueter des cartes, commentaires et collections. Nécessite votre e-mail Favro et un jeton API.",
  transmission:
    "Pilote votre serveur Transmission : lister les torrents et leur avancement, en ajouter, démarrer, arrêter, déplacer et retirer, vérifier l’espace libre. Nécessite une URL Transmission joignable depuis le serveur.",
  simplenote:
    "Utilise vos notes Simplenote, en lecture seule par défaut : chercher et lire des notes, leurs étiquettes et leurs anciennes versions, les exporter. Avec le mode écriture, créer, modifier, étiqueter et publier des notes. Nécessite votre e-mail et votre mot de passe Simplenote.",
  "nginx-proxy-manager":
    "Consulte Nginx Proxy Manager, en lecture seule par défaut : hôtes proxy, certificats, streams et listes d’accès. Nécessite l’URL d’administration et votre compte.",
  "inspire-hep":
    "Cherche dans la littérature de physique des hautes énergies sur INSPIRE : articles, citations et références, auteurs, expériences, conférences, séminaires et offres d’emploi, avec export des citations. Aucune clé nécessaire.",
  hevy: "Suit votre entraînement dans Hevy : séances, routines et exercices, estimation du maximum sur une répétition, volume par groupe musculaire et progression. Nécessite un abonnement Hevy PRO et sa clé API.",
  thunderstore:
    "Consulte les mods de jeux sur Thunderstore : rechercher des paquets par communauté, lire versions, dépendances, présentations, journaux de changements et wikis. Aucune clé nécessaire.",
  curseforge:
    "Consulte les mods de jeux sur CurseForge : rechercher par jeu, catégorie et version, lire descriptions, fichiers, dépendances et journaux de changements. Nécessite une clé API CurseForge.",
  grocy:
    "Gère la maison avec Grocy : consulter et mettre à jour le stock, les produits, les listes de courses, les recettes et les corvées. Nécessite une URL Grocy joignable depuis le serveur et une clé API.",
  qualys:
    "Enquête sur la sécurité avec Qualys : vue d’ensemble, recherche de vulnérabilités et d’actifs, risque, contrôles de conformité, plans de remédiation et rapports. Nécessite un compte Qualys avec accès API.",
  mikrotik:
    "Gère un routeur MikroTik : lire sa configuration, son pare-feu, son NAT, son DNS et ses interfaces, modifier des règles. Nécessite une adresse d’API RouterOS joignable depuis le serveur et un utilisateur dédié.",
  temporal:
    "Pilote des workflows Temporal : démarrer, interroger, signaler, annuler et inspecter workflows et activités, lancer des lots, gérer les planifications. Nécessite une adresse Temporal joignable depuis le serveur.",
  siyuan:
    "Utilise vos notes SiYuan : trouver carnets et documents, chercher et modifier des blocs, créer des documents, lire l’historique. Nécessite une URL SiYuan joignable depuis le serveur et son jeton API.",
  teamspeak:
    "Administre un serveur TeamSpeak : salons, clients, messages, groupes, permissions, bannissements, logs et sauvegardes. Nécessite un accès ServerQuery joignable depuis le serveur.",
  matrix:
    "Discute sur Matrix : lister les salons, lire les messages, envoyer messages et réactions, créer, rejoindre et quitter des salons, inviter des personnes. Nécessite un compte Matrix et un jeton d’accès.",
  mqtt: "Dialogue avec un broker MQTT : découvrir les topics, lire des valeurs, publier des messages et enregistrer des événements. Nécessite une adresse de broker joignable depuis le serveur.",
  valorant:
    "Analyse des parties de Valorant : profil de joueur, historique et détail des matchs, progression de rang, rapports de performance, de jeu d’équipe et de sites. Utilise l’API non officielle HenrikDev et demande sa clé.",
  scopus:
    "Cherche dans la littérature scientifique sur Scopus : articles, résumés, auteurs et leurs publications, avec export RIS et BibTeX. Nécessite une clé API Elsevier.",
  duplicati:
    "Surveille vos sauvegardes Duplicati, en lecture seule par défaut : lister les sauvegardes, leurs réglages, leur avancement et l’état du serveur. Nécessite une URL Duplicati joignable depuis le serveur et son mot de passe.",
  hostinger:
    "Gère votre compte Hostinger : VPS, sites, domaines, DNS, e-mail et facturation. L’IA cherche une opération, puis l’exécute avec un outil de lecture, d’écriture ou de suppression. Nécessite un jeton API Hostinger.",
  faceit:
    "Consulte les données FACEIT : joueurs et statistiques, matchs, équipes, hubs, tournois, ligues et classements. Nécessite une clé API FACEIT côté serveur.",
  "google-fonts":
    "Choisit des polices avec Google Fonts : chercher et consulter des polices, parcourir associations et échelles typographiques, générer un système typographique complet. Aucune clé nécessaire.",
  tangled:
    "Travaille avec des dépôts sur Tangled : lister branches et étiquettes, créer, modifier, lister et supprimer des tickets. Nécessite votre identifiant et un mot de passe d’application.",
  keenetic:
    "Surveille un routeur Keenetic, en lecture seule par défaut : système, interfaces, appareils connectés, Wi-Fi, routes et débit WAN. Nécessite une adresse de routeur joignable depuis le serveur et ses identifiants.",
  kiwix:
    "Lit les copies hors ligne de Wikipédia et d’autres sites depuis votre serveur Kiwix : lister les livres disponibles, y chercher et récupérer des articles. Nécessite une URL Kiwix joignable depuis le serveur.",
  openwrt:
    "Surveille un routeur OpenWrt : état du système et du réseau, logs ; peut aussi le redémarrer ou régler ses LED. Nécessite une adresse de routeur avec LuCI RPC joignable depuis le serveur et son mot de passe.",
  asana:
    "Pilote Asana : recherche, création, modification et suppression de tâches et sous-tâches, plus projets, sections, points d’avancement et commentaires. Nécessite un jeton d’accès personnel.",
  posthog:
    "Travaille avec PostHog : requêtes HogQL, lecture des insights, tableaux de bord, expériences, cohortes et personnes, gestion des feature flags. Compatible cloud ou auto-hébergé. Nécessite une clé API personnelle.",
  railway:
    "Gère Railway : déploiements, logs, retours arrière, services, variables, environnements, domaines et volumes. Nécessite un jeton API.",
  leetcode:
    "Parcourt LeetCode : défi du jour, recherche et énoncés de problèmes, solutions de la communauté, profils publics et classements de concours. Sans clé.",
  zoom: "Consulte Zoom : réunions, participants, enregistrements, transcriptions, résumés IA, utilisateurs et messagerie d’équipe. Lecture seule sauf si vous activez l’écriture. Nécessite une app OAuth Server-to-Server.",
  ticktick:
    "Gère TickTick : liste des projets, création, modification, validation et suppression de tâches. Fonctionne aussi avec Dida365. Nécessite un jeton d’accès Open API.",
  opentofu:
    "Recherche dans le registre OpenTofu : providers, modules et documentation des ressources et sources de données. Serveur officiel, sans clé.",
  phabricator:
    "Travaille dans Phabricator ou Phorge : tâches, revues de code et commentaires en ligne, dépôts, commits, pages wiki et messagerie. Nécessite l’URL de votre serveur et un jeton API Conduit.",
  modrinth:
    "Recherche sur Modrinth : mods, modpacks et plugins Minecraft, avec leurs versions, loaders et dépendances. Un jeton donne accès à vos propres projets.",
  osu: "Explore osu! : profils et scores des joueurs, recherche et détails des beatmaps, classements par pays, comparaisons de joueurs et actualités. Lecture seule. Nécessite une app OAuth osu!.",
  splunk:
    "Interroge et administre Splunk : recherches SPL, gestion des recherches enregistrées, alertes, tableaux de bord, index, utilisateurs et rôles. Peut aussi les supprimer : utilisez un compte aux droits limités. Nécessite l’API de gestion joignable depuis le serveur.",
  coinmarketcap:
    "Consulte les cryptomonnaies sur CoinMarketCap : recherche et fiches de jetons, derniers cours, plateformes d’échange et indicateurs globaux du marché. Lecture seule. Nécessite une clé API ; une offre gratuite existe.",
  godaddy:
    "Gère le DNS chez GoDaddy : liste, ajout, remplacement et suppression des enregistrements de vos domaines. Nécessite une clé API de production ; GoDaddy n’ouvre son API qu’à certains comptes.",
  kaggle:
    "Utilise Kaggle : compétitions et classements, jeux de données, notebooks, modèles et discussions. Peut aussi publier ou supprimer vos propres jeux de données et modèles. Nécessite un jeton API.",
  hackmd:
    "Travaille avec HackMD : liste, lecture, recherche, création, modification et suppression de vos notes Markdown et de celles de vos équipes. Nécessite un jeton API.",
  syncthing:
    "Surveille Syncthing : état des appareils et des dossiers, réplication, erreurs et demandes en attente. Lecture seule sauf si vous activez l’écriture. Nécessite une instance joignable depuis le serveur.",
  hackerone:
    "Suit votre activité de hacker sur HackerOne : rapports, programmes, périmètre, récompenses, gains et rapports publiés. Peut aussi soumettre, commenter et retirer vos rapports. Nécessite un jeton API hacker.",
  devto:
    "Écrit et lit sur DEV (dev.to) : création et modification de vos articles, consultation des articles, commentaires, tags, abonnés et organisations. Nécessite une clé API.",
  cloudflare:
    "Gère Cloudflare : DNS, zones, cache, Workers, KV, D1, R2 et statistiques, plus des audits de compte et le reste de l’API. Les suppressions restent bloquées sauf si vous les autorisez. Nécessite un jeton API.",
  bandcamp:
    "Fouille Bandcamp : recherche d’artistes, d’albums, de labels et de morceaux, fiches détaillées et navigation par tag. Lit uniquement les pages publiques. Sans clé.",
  brandfetch:
    "Retrouve n’importe quelle marque sur Brandfetch : logos, couleurs, polices et informations d’entreprise, par nom, domaine ou symbole boursier, et rapproche une transaction bancaire d’une marque. Nécessite une clé API.",
  buffer:
    "Planifie vos réseaux sociaux avec Buffer : liste des comptes, création, programmation, lecture et suppression de publications et d’idées. Nécessite un jeton d’accès API.",
  bunny:
    "Pilote bunny.net : zones CDN, statistiques de trafic, erreurs d’origine, purge du cache, règles edge et pare-feu Shield. Nécessite une clé API de compte.",
  civicrm:
    "Travaille avec CiviCRM, le CRM des associations : contacts, relations, dons, adhésions et événements. Lecture seule sauf si vous activez l’écriture. Nécessite une clé API.",
  civo: "Gère le cloud Civo : création, redimensionnement, redémarrage et suppression d’instances, de clusters Kubernetes et de réseaux. Les ressources créées sont facturées par Civo. Nécessite une clé API.",
  cloudron:
    "Administre un serveur Cloudron : installation, mise à jour, configuration, sauvegarde et suppression d’applications, logs, utilisateurs et domaines. Nécessite un jeton API.",
  dataiku:
    "Travaille dans Dataiku DSS : cartographie des flows, lecture, exécution et modification des jeux de données, recettes, jobs, scénarios et variables. Peut aussi les supprimer. Nécessite l’URL de votre instance et une clé API.",
  drone:
    "Suit Drone CI : derniers builds, logs des étapes, logs des étapes en échec et relance de builds. Nécessite l’URL de votre serveur et un jeton.",
  gocd: "Surveille GoCD : tableau de bord, historique des pipelines et des étapes, sources, agents et artefacts ; peut aussi lancer, suspendre ou reprendre un pipeline. Nécessite un jeton d’accès.",
  grav: "Modifie un site Grav : pages, traductions, médias, configuration, utilisateurs, plugins et mises à jour. Peut aussi supprimer du contenu. Serveur officiel. Nécessite le plugin API de Grav et une clé.",
  instatus:
    "Gère des pages de statut Instatus : composants, incidents, mises à jour, maintenances et abonnés. Peut aussi supprimer des pages. Nécessite une clé API.",
  "invoice-ninja":
    "Utilise Invoice Ninja v5 : factures, devis, clients, paiements, dépenses et rapports, via toute son API. L’assistant doit confirmer chaque modification. Nécessite un jeton API.",
  languagetool:
    "Vérifie l’orthographe, la grammaire et le style avec LanguageTool, dans plus de 30 langues. Nécessite un compte LanguageTool Pro et sa clé API.",
  "mercado-pago":
    "Consulte Mercado Pago : paiements, commandes, préférences de paiement et signatures de webhooks. Lecture seule sauf si vous autorisez l’écriture. Nécessite un jeton d’accès.",
  nats: "Dialogue avec un serveur NATS : publication et requêtes de messages, gestion des streams et consumers JetStream et des buckets clé-valeur. Peut aussi les supprimer. Nécessite un serveur joignable depuis Internet.",
  personio:
    "Utilise Personio pour les RH : employés, temps de travail, absences, documents, candidats et candidatures. Peut modifier et supprimer des dossiers : n’accordez que les droits utiles. Nécessite des identifiants API.",
  pterodactyl:
    "Gère des serveurs de jeu sur un panel Pterodactyl : démarrage, console, fichiers, sauvegardes, tâches planifiées et bases de données. Peut aussi les supprimer. Une clé admin ajoute les nœuds, les utilisateurs et la création de serveurs. Nécessite une clé API client.",
  ravelry:
    "Tricot et crochet avec Ravelry : recherche de patrons, de laines, de créateurs et de boutiques, gestion de votre file d’attente, stock, favoris et projets. Nécessite des clés API personnelles.",
  rundeck:
    "Exploite Rundeck : lancement, relance et planification de jobs, suivi des exécutions et de leur sortie, gestion des projets et des nœuds. Peut aussi supprimer des jobs et des projets. Nécessite un jeton API.",
  simplelocalize:
    "Gère les traductions dans SimpleLocalize : clés de traduction, langues, traduction automatique et publication. Peut aussi supprimer des clés. Serveur officiel. Nécessite la clé API d’un projet.",
  aftership:
    "Suit vos colis avec AfterShip : détection du transporteur, liste, création, modification et suppression de suivis, gestion des retours. Nécessite une clé API.",
  airbrake:
    "Analyse les erreurs dans Airbrake : projets, groupes d’erreurs, occurrences, déploiements et performances. Peut aussi résoudre, masquer ou supprimer, sauf en mode lecture seule. Nécessite un jeton utilisateur.",
  "apache-druid":
    "Interroge Apache Druid en SQL : liste des sources de données, colonnes et métadonnées, exécution de requêtes. Utilisez un compte limité à la lecture. Nécessite un serveur joignable depuis Internet.",
  "buy-me-a-coffee":
    "Consulte votre page Buy Me a Coffee : soutiens, abonnements, achats supplémentaires et résumé de vos revenus. Lecture seule. Nécessite un jeton d’accès.",
  "campaign-monitor":
    "Gère l’e-mailing dans Campaign Monitor : clients, listes, abonnés, modèles, campagnes, parcours et rapports. Peut envoyer des campagnes, supprimer des données et gérer les accès et la facturation : une clé client le limite à un seul client. Nécessite une clé API.",
  "google-ads":
    "Analyse et modifie Google Ads : requêtes sur les campagnes, mots-clés, termes de recherche et coûts, modification des campagnes, annonces et budgets. Les modifications peuvent augmenter vos dépenses ; le mode lecture seule les retire. Nécessite un jeton développeur et des identifiants OAuth.",
  hibob:
    "Interroge HiBob sur votre équipe : employés, effectifs, ancienneté, absents et soldes de congés. Lit des données RH : limitez l’utilisateur de service au nécessaire. Nécessite un utilisateur de service API.",
  intercom:
    "Traite les conversations Intercom : recherche, lecture, réponse, notes, attribution, mise en veille ou clôture, et recherche de contacts. Les réponses partent chez vos clients. Nécessite un jeton d’accès.",
  jsdelivr:
    "Explore le CDN jsDelivr : fichiers, versions et points d’entrée des paquets npm et GitHub, statistiques de téléchargement et usage des navigateurs. Sans clé.",
  "noun-project":
    "Trouve des icônes sur Noun Project : recherche d’icônes et de collections, détails et licence, liens de téléchargement dans la couleur et la taille voulues. Nécessite une clé API.",
  opencritic:
    "Consulte les critiques de jeux vidéo sur OpenCritic : notes, part des critiques qui recommandent un jeu, plateformes et extraits. Nécessite une clé RapidAPI.",
  openverse:
    "Cherche des images sous licence libre sur Openverse : filtres par licence et source, mention à afficher et images similaires. Sans clé.",
  penpot:
    "Lit les maquettes Penpot : tableaux avec calques et styles, et design tokens d’un fichier, pour les transformer en code. Nécessite un jeton d’accès.",
  prestashop:
    "Gère une boutique PrestaShop : création, modification et suppression de produits et de clients, lecture et modification des commandes. Ne donnez à la clé que les droits utiles. Nécessite une clé webservice.",
  qiita:
    "Lit et écrit sur Qiita, la communauté japonaise de développeurs : recherche d’articles, publication, modification et suppression des vôtres, commentaires, tags et articles enregistrés. Nécessite un jeton d’accès.",
  sefaria:
    "Lit la bibliothèque de textes juifs Sefaria : Torah, Talmud, Michna et commentaires, avec recherche, renvois, section hebdomadaire et étude quotidienne. Sans clé.",
  "sonatype-nexus":
    "Gère un serveur Sonatype Nexus : dépôts, composants, envois, tâches et état du système. Peut aussi supprimer, sauf en mode lecture seule. Nécessite un serveur joignable depuis Internet.",
  "start-gg":
    "Suit les tournois e-sport sur start.gg : recherche d’événements, inscrits, classements, matchs, joueurs et file de diffusion. Lecture seule. Nécessite un jeton API.",
  ticketmaster:
    "Cherche des événements, des salles et des artistes sur Ticketmaster : par mot-clé, ville, pays, date ou catégorie. N’achète pas de billets. Nécessite une clé de l’API Discovery.",
  turso:
    "Interroge une base de données Turso : lecture des tables et requêtes SELECT. Les écritures sont refusées. Nécessite l’URL de la base et un jeton.",
  opentelemetry:
    "Interrogez les traces de vos applications IA : recherche de spans, erreurs, appels de modèles lents ou coûteux. En lecture seule. Se connecte à Jaeger, Tempo ou Traceloop.",
  "pine-script":
    "Écrivez des indicateurs TradingView avec la documentation de Pine Script v6 : recherche, vérification des fonctions et explication des erreurs. Aucune clé nécessaire.",
  "protocols-io":
    "Cherchez des protocoles de laboratoire sur protocols.io, lisez leurs étapes, créez ou modifiez les vôtres. Nécessite un jeton d’accès.",
  "facebook-pages":
    "Gérez une page Facebook : publication ou programmation de posts, photos et reels, commentaires et statistiques. Peut aussi supprimer des posts et des commentaires. Nécessite un jeton d’accès de page.",
  coze: "Travaillez avec vos bots Coze : liste des espaces et des bots, discussion avec un bot ou un workflow, création, modification et publication. Nécessite un jeton API.",
  camunda:
    "Inspectez un moteur Camunda 7 : définitions de processus, instances en cours, tâches, incidents, jobs en échec et historique. En lecture seule, sauf si vous activez l’écriture.",
  dovetail:
    "Lisez vos recherches utilisateurs dans Dovetail : projets, insights et données, avec le contenu de chacun. En lecture seule. Nécessite un jeton API.",
  daisyui:
    "Consultez les composants daisyUI pour React : recherche dans la documentation, propriétés et exemples de chaque composant, détails des thèmes. Aucune clé nécessaire.",
  firewalla:
    "Surveillez votre réseau avec Firewalla MSP : alertes, flux, appareils, règles et bande passante. En lecture seule, sauf si vous activez l’écriture. Nécessite un jeton MSP.",
  eraser:
    "Dessinez des schémas avec Eraser : organigrammes, séquences, entités-relations, cloud et BPMN, et gérez vos fichiers. Peut aussi archiver des fichiers et supprimer des schémas. Nécessite un jeton API.",
  codechef:
    "Consultez les profils publics de CodeChef : classement, historique des concours, activité et problèmes résolus, et comparez plusieurs utilisateurs. En lecture seule. Aucune clé nécessaire.",
  django:
    "Vérifiez la documentation de Django avant d’écrire du code : réglages, balises de gabarit, recherches, classes et méthodes, section par section. Aucune clé nécessaire.",
  filament:
    "Cherchez et lisez la documentation de Filament v5, l’outil de panneaux d’administration pour Laravel, avec une liste de bonnes pratiques. Aucune clé nécessaire.",
  faker:
    "Générez des données de test réalistes : personnes, entreprises, jeux de données liés ou vos propres modèles, pour remplir une base ou une démo. Aucune clé nécessaire.",
  blogger:
    "Lisez des blogs Blogger publics avec une clé API : articles, recherche et libellés. Avec des identifiants OAuth Google, peut aussi écrire, modifier et supprimer vos articles.",
  untappd:
    "Explorez les bières sur Untappd : recherche de bières, brasseries et lieux, tendances, check-ins, badges et listes d’envies. En lecture seule. Nécessite un client API.",
  semrush:
    "Analysez le référencement avec Semrush : mots-clés, concurrents, liens et trafic d’un domaine, difficulté des mots-clés. Chaque appel consomme des unités API de votre compte Semrush. Nécessite une clé API.",
  checkmarx:
    "Consultez les analyses de sécurité de Checkmarx One : projets, analyses, failles détaillées et comparaison de deux analyses. Peut aussi lancer une analyse. Nécessite une clé API.",
  freelancer:
    "Trouvez des missions sur Freelancer.com : recherche de projets, suivi des offres et des messages, gestion du profil. Peut aussi déposer des offres et envoyer des messages en votre nom. Nécessite un jeton d’accès.",
  "fish-audio":
    "Transformez du texte en voix avec Fish Audio, avec une voix de sa bibliothèque ou la vôtre. L’audio est facturé par Fish Audio. Nécessite une clé API.",
  gravatar:
    "Consultez les profils publics Gravatar à partir d’une adresse e-mail ou d’un identifiant : nom, bio, liens, avatar et centres d’intérêt déduits par Gravatar. En lecture seule.",
  "google-forms":
    "Créez des formulaires Google Forms et analysez les réponses : ajout et modification de questions, copie, lecture et export des réponses, tableaux croisés. Peut aussi supprimer des formulaires. Nécessite des identifiants OAuth Google.",
  "google-classroom":
    "Suivez vos cours Google Classroom : devoirs, échéances, supports, annonces et notes. Peut aussi créer un devoir. Nécessite des identifiants OAuth Google.",
  "google-jules":
    "Confiez des tâches de code à Jules, l’agent de Google : lancez une session sur un dépôt, approuvez son plan, envoyez des messages et suivez l’avancement. Nécessite une clé API Jules.",
  honeybadger:
    "Analysez les erreurs relevées par Honeybadger : erreurs, détails, occurrences, utilisateurs touchés et déploiements, avec une analyse de chaque problème. En lecture seule. Nécessite un jeton.",
  langflow:
    "Pilotez une instance Langflow : création, modification et exécution de flows, gestion des projets, variables, fichiers et bases de connaissances. Peut aussi les supprimer. Nécessite une clé API.",
  livewire:
    "Cherchez et lisez la documentation de Livewire, l’outil de pages dynamiques pour Laravel, avec une liste de bonnes pratiques. Aucune clé nécessaire.",
  medusa:
    "Gérez une boutique Medusa v2 : commandes, paiements, retours, produits, stock, clients et rapports de vente. Peut encaisser ou rembourser et supprimer des données, sauf en mode lecture seule. Nécessite une clé API secrète.",
  postiz:
    "Planifiez vos publications avec Postiz : liste des comptes et des posts, créneaux libres et statistiques. En lecture seule, sauf si vous activez l’écriture. Nécessite une clé API.",
  rakuten:
    "Cherchez sur Rakuten Japon : produits Ichiba, livres, hôtels, recettes et e-books Kobo, avec les classements. En lecture seule. Nécessite une app Rakuten Web Service.",
  ikea: "Cherchez des produits IKEA et vérifiez le stock des magasins proches, pour un article ou toute une liste. En lecture seule. Aucune clé nécessaire.",
  openstreetmap:
    "Lisez OpenStreetMap : éléments de la carte et leur historique, groupes de modifications, notes et traces GPS. Avec un jeton d’accès, peut aussi modifier la carte publique en votre nom.",
  sketchfab:
    "Cherchez des modèles 3D sur Sketchfab, lisez leurs détails et téléchargez ceux qui le permettent. Nécessite un jeton API.",
  snowflake:
    "Explorez un entrepôt Snowflake : bases, schémas, tables et exemples de lignes, et lancez des requêtes SQL. La lecture seule bloque les modifications courantes, mais un rôle limité à la lecture est plus sûr. Nécessite un nom d’utilisateur et un mot de passe.",
  squarespace:
    "Travaillez avec une boutique Squarespace : produits, stock, commandes, contacts, remises et transactions. En lecture seule, sauf si vous activez l’écriture. Ne modifie pas les pages. Nécessite une clé API.",
  threads:
    "Publiez sur Threads et lisez vos propres posts, avec leurs statistiques et votre limite de publication. Nécessite un jeton d’accès longue durée.",
  trakt:
    "Trouvez des films et séries sur Trakt et gérez votre compte : tendances, calendrier, historique, collection, liste à voir et notes. Nécessite une app API et un jeton d’accès.",
  ultralytics:
    "Gérez vos modèles de vision sur Ultralytics Platform : projets, jeux de données, modèles, entraînement, prédictions et déploiements. Les entraînements et exports sont facturés par Ultralytics ; peut supprimer des données. Nécessite une clé API.",
  vueuse:
    "Trouvez la bonne fonction VueUse pour un projet Vue : recherche, catégories, documentation ou description de votre besoin. Aucune clé nécessaire.",
  preact:
    "Cherchez dans la documentation de Preact, l’alternative légère à React, et lisez les guides de ses paquets associés. Aucune clé nécessaire.",
  primereact:
    "Consultez les composants PrimeReact v10 pour un projet React : propriétés, événements, exemples et comparaisons entre composants. Aucune clé nécessaire.",
  gsap: "Obtenez de l’aide pour vos animations web GSAP : conseils, vérification du code, modèles prêts à l’emploi et performances. Aucune clé nécessaire.",
  activitypub:
    "Explorez le Fediverse (Mastodon, Misskey, Lemmy, PeerTube…) : profils, fils, conversations et tendances. Certains serveurs ne répondent qu’aux comptes connectés. En lecture seule, sauf si vous activez l’écriture. Aucune clé nécessaire pour lire.",
  etsy: "Consultez les données publiques d’Etsy : annonces, boutiques, avis et catégories. Ne donne pas accès ici aux données privées d’un vendeur. Nécessite une clé API Etsy.",
  "google-tasks":
    "Gérez vos tâches Google Tasks : lecture des listes, ajout, modification, tri et validation. Peut aussi en supprimer. Nécessite des identifiants OAuth Google.",
  "google-chat":
    "Lisez les espaces, membres et messages Google Chat, et envoyez ou supprimez des messages. Ne voit que les espaces où le bot est ajouté, sauf s’il agit pour un utilisateur. Nécessite un compte de service.",
  stackblitz:
    "Lisez des projets StackBlitz publics : liste des fichiers, lecture et recherche dans le code. En lecture seule. Aucune clé nécessaire.",
  viber:
    "Envoyez des messages avec un bot Viber : texte, images, fichiers, liens et positions, à un ou plusieurs abonnés, et consultez les infos du compte. Nécessite un jeton de bot.",
  vtex: "Travaillez avec une boutique VTEX via ses API : catalogue, produits, prix, stock et commandes. Peut modifier les données de la boutique. Nécessite une clé et un jeton d’application.",
  stellar:
    "Suivez la finance décentralisée sur Stellar : protocoles, pools, montants déposés, frais et chiffres du réseau, via l’API publique de Dig. En lecture seule, sans portefeuille. Aucune clé nécessaire.",
  substack:
    "Lisez les newsletters Substack publiques : recherche, profils d’auteurs, articles en texte clair et classements par catégorie. En lecture seule. Aucune clé nécessaire.",
  tanstack:
    "Cherchez et lisez la documentation des bibliothèques TanStack (Query, Router, Table, Form, Start), avec leurs modules et partenaires. Aucune clé nécessaire.",
  "bigcommerce-docs":
    "Développez pour BigCommerce avec les bonnes informations : points d’accès, webhooks, permissions, GraphQL, codes d’erreur et exemples. Ne se connecte pas à une boutique. Aucune clé nécessaire.",
  binance:
    "Lisez les prix publics de Binance : cours actuels et passés, carnets d’ordres, échanges récents et chiffres du jour. Ne peut ni trader ni voir un compte. Binance refuse les requêtes de certains pays. Aucune clé nécessaire.",
  salla:
    "Gérez une boutique Salla, la plateforme saoudienne : produits, stock, catégories, commandes, clients, coupons et paniers abandonnés. Peut aussi supprimer des produits. Nécessite un jeton d’accès.",
  brex: "Suivez les dépenses de votre entreprise sur Brex : comptes, transactions, notes de frais, budgets et plafonds. Peut aussi modifier une dépense et joindre des reçus, mais pas déplacer d’argent. Nécessite un jeton API.",
  "ui5-web-components":
    "Utilisez les UI5 Web Components de SAP dans un projet : API des composants, documentation et règles d’usage. Aucune clé nécessaire.",
  "snapchat-ads":
    "Gérez Snapchat Ads : campagnes, groupes d’annonces, annonces, audiences et rapports. Peut créer, modifier et supprimer des campagnes, donc engager des dépenses. Nécessite un compte publicitaire et un jeton d’accès.",
  ifood:
    "Gérez un restaurant sur iFood, l’app de livraison brésilienne : suivi, confirmation, envoi et annulation des commandes, gestion du restaurant et du menu. Nécessite une app marchand.",
  buefy:
    "Trouvez les composants Buefy pour un projet Vue, avec leurs propriétés, des exemples et les étapes d’installation. Aucune clé nécessaire.",
  gmail:
    "Cherchez et lisez vos e-mails Gmail, préparez des brouillons, classez avec des libellés et mettez à la corbeille. L’envoi reste désactivé tant que vous ne l’activez pas. Nécessite des identifiants OAuth Google.",
  "google-drive":
    "Cherchez, lisez, envoyez, déplacez et mettez à la corbeille des fichiers Google Drive, Drive partagés compris. Le partage et la suppression définitive restent désactivés tant que vous ne les activez pas. Nécessite des identifiants OAuth Google.",
  velog:
    "Lisez Velog, la plateforme coréenne de blogs de développeurs : recherche, lecture des articles et tendances. La connexion et la publication ne fonctionnent pas ici. Aucune clé nécessaire.",
  telegraph:
    "Publiez et modifiez des pages publiques sur telegra.ph, en Markdown ou à partir de modèles, et suivez leurs vues. Le jeton du compte créé s’affiche dans la conversation : gardez-le pour modifier vos pages plus tard. Aucune clé nécessaire.",
  "google-sheets":
    "Lisez et modifiez Google Sheets : cellules, formules, onglets, graphiques et nouvelles feuilles de calcul. Peut aussi partager une feuille. Ne voit que les fichiers partagés avec son compte de service.",
  instagram:
    "Gérez un compte Instagram professionnel : publication de photos, carrousels et reels, réponse ou suppression des commentaires, messages privés et statistiques. Nécessite un jeton d’accès Meta.",
  "pinterest-ads":
    "Gérez Pinterest Ads : campagnes, groupes d’annonces, annonces, ciblage et rapports. Peut créer, modifier et supprimer des campagnes, donc engager des dépenses. Nécessite un compte publicitaire et un jeton d’accès.",
  "tiktok-ads":
    "Gérez TikTok Ads : campagnes, groupes d’annonces, annonces, vidéos, ciblage et rapports. Peut créer, modifier et supprimer des campagnes, donc engager des dépenses. Nécessite un compte annonceur et un jeton d’accès.",
  graphql:
    "Connectez n’importe quelle API GraphQL : l’assistant lit le schéma, puis lance des requêtes. Les modifications (mutations) sont refusées, sauf si vous les autorisez.",
  bluesky:
    "Utilisez votre compte Bluesky : fil et notifications, recherche, publications, réponses, likes, reposts et abonnements. Peut aussi supprimer vos publications. Nécessite un mot de passe d’application.",
  "addy-io":
    "Gérez vos alias e-mail addy.io : création, mise en pause et suppression d’alias, destinataires, domaines et règles. Un mode lecture seule masque toutes les modifications. Nécessite une clé API.",
  fortran:
    "Cherchez dans la documentation Fortran : langage, compilateurs, outils de build et bibliothèques, avec la source de chaque passage. Aucune clé nécessaire.",
  aparat:
    "Cherchez sur Aparat, la plateforme vidéo iranienne : vidéos, chaînes, commentaires et tendances. En lecture seule. Aucune clé nécessaire.",
  swarm:
    "Explorez vos check-ins Foursquare Swarm : par date, ville ou type de lieu, avec vos lieux favoris et des statistiques. En lecture seule. Nécessite un jeton d’accès Foursquare.",
  imdb: "Cherchez des films et séries (résumé, distribution, notes IMDb, Rotten Tomatoes et Metacritic) et notez ce que vous avez vu. Les données viennent d’OMDb. Nécessite une clé OMDb gratuite.",
  modal:
    "Suivez et pilotez vos apps Modal : journaux, conteneurs, volumes, secrets et coûts. Peut aussi arrêter des apps, lancer des commandes dans les conteneurs et supprimer des volumes. Nécessite un jeton Modal.",
  qiskit:
    "Travaillez sur des circuits quantiques : optimisation pour une machine cible, mesure de la complexité et conversion entre QASM 3 et QPY. Aucune clé nécessaire.",
  frappe:
    "Explorez un site Frappe : DocTypes, champs, enregistrements et configuration. Conçu pour les développeurs, sur un site de test. En lecture seule, sauf si vous activez les modifications. Nécessite une clé API.",
  patreon:
    "Consultez votre page de créateur Patreon : campagnes, membres et publications. En lecture seule. Nécessite un jeton d’accès créateur.",
  swagger:
    "Connectez n’importe quelle API REST décrite par un fichier Swagger ou OpenAPI : lecture des points d’accès, appels et contrôle des réponses. Les appels peuvent modifier des données si l’API le permet.",
  "meta-ads":
    "Lisez, créez et modifiez vos publicités Facebook et Instagram : campagnes, ensembles, audiences, budgets et résultats. Chaque changement peut d’abord être simulé. Nécessite un jeton d’accès Meta.",
  "display-video-360":
    "Gérez Google Display & Video 360 : campagnes, éléments de ligne, enchères, ciblage et créations. Il peut modifier et supprimer des éléments actifs. Nécessite un compte de service Google.",
  "ant-design":
    "Cherchez les composants Ant Design par nom ou catégorie, avec leurs propriétés et des exemples de code. Aucun compte nécessaire.",
  "tailwind-css":
    "Cherchez des classes et des couleurs Tailwind CSS, convertissez du CSS en classes Tailwind et générez palettes et modèles de composants. Aucun compte nécessaire.",
  tidb: "Interrogez une base TiDB en SQL. Seule la lecture est permise tant que vous n’activez pas l’écriture, la suppression ou les changements de schéma. Compatible avec TiDB Cloud.",
  xendit:
    "Consultez votre solde Xendit, vos factures, transactions et versements en Asie du Sud-Est. La création de factures et les clés de production restent bloquées tant que vous ne les autorisez pas. Nécessite une clé API Xendit.",
  phonepe:
    "Créez des liens de paiement PhonePe en Inde, suivez les commandes et lancez des remboursements. Il utilise le bac à sable tant que vous ne passez pas en production. Nécessite un compte marchand PhonePe.",
  svelte:
    "Lisez la documentation de Svelte et SvelteKit, vérifiez vos composants et obtenez des liens vers le playground. Créé par l’équipe Svelte. Aucun compte nécessaire.",
  vk: "Lisez les murs publics de VK, cherchez des publications et consultez les profils et communautés. Lecture seule. Nécessite un jeton d’accès VK.",
  kakaotalk:
    "Envoyez des messages KakaoTalk à vous-même ou aux amis qui utilisent votre app, et listez ces amis. Nécessite une app Kakao Developers.",
  sympy:
    "Faites des maths exactes avec SymPy : résoudre des équations, simplifier, dériver, intégrer et calculer sur des matrices. Aucun compte nécessaire.",
  numpy:
    "Calculez sur des tableaux avec NumPy : statistiques, algèbre linéaire, tri et nombres aléatoires. Aucun compte nécessaire.",
  zig: "Cherchez dans la bibliothèque standard de Zig et lisez la documentation de ses fonctions intégrées, pour Zig 0.15. Aucun compte nécessaire.",
  "apple-podcasts":
    "Consultez les lectures, auditeurs et abonnés de votre propre émission sur Apple Podcasts. Lecture seule. Nécessite une adhésion payante à l’Apple Podcasters Program.",
  openrouter:
    "Demandez un deuxième avis à un autre modèle d’IA par OpenRouter, parmi ceux que vous autorisez. Chaque question utilise vos crédits OpenRouter. Nécessite une clé API.",
  drupal:
    "Explorez un site Drupal : contenus, types, taxonomies, utilisateurs et audits de contenu. Lecture seule avec ces réglages. Nécessite JSON:API sur le site et un jeton API.",
  "1password":
    "Cherchez, créez et modifiez des éléments dans les coffres 1Password de votre choix. Les valeurs secrètes restent masquées sauf si l’IA demande à les afficher. Nécessite un jeton de compte de service.",
  bilibili:
    "Lisez les fiches et les commentaires des vidéos Bilibili sans compte. La recherche, les sous-titres et les favoris demandent votre cookie de connexion. Lecture seule.",
  scrapy:
    "Lisez des pages web et récupérez textes, tableaux et liens, ou parcourez un petit site avec Scrapy. Il respecte robots.txt et n’exécute pas le JavaScript. Aucun compte nécessaire.",
  dailymotion:
    "Cherchez des vidéos Dailymotion par mot-clé, chaîne ou lien, avec vues, mentions J’aime et infos de la chaîne. Il passe par Apify, qui facture votre compte pour chaque vidéo trouvée. Nécessite un jeton API Apify.",
  tomtom:
    "Trouvez adresses et lieux, planifiez des trajets avec plusieurs étapes, consultez le trafic en direct et obtenez des images de carte avec TomTom. Nécessite une clé API TomTom.",
  mui: "Donnez à votre IA la documentation à jour de Material UI et MUI X, pour qu’elle écrive des composants avec les bonnes propriétés. Aucun compte nécessaire pour la documentation.",
  angular:
    "Donnez à votre IA les bonnes pratiques, la recherche de documentation et le tuteur d’Angular, pour qu’elle écrive du code Angular actuel. Fonctionne en lecture seule. Aucun compte nécessaire.",
  alchemy:
    "Consultez cours de jetons, soldes de portefeuilles, NFT et historique des transactions sur de nombreuses blockchains avec Alchemy. L’envoi de fonds n’est pas configuré ici. Nécessite une clé API Alchemy.",
  "apache-echarts":
    "Transformez vos chiffres en graphiques avec Apache ECharts : barres, courbes, camemberts, cartes de chaleur, entonnoirs, jauges, diagrammes de Sankey et plus, en PNG ou SVG. Aucun compte nécessaire.",
  "apache-maven":
    "Vérifiez la dernière version d’une bibliothèque Java ou Kotlin sur Maven Central, listez ses anciennes versions et confirmez qu’une version existe. Aucun compte nécessaire.",
  apifox:
    "Collez un lien Apifox et laissez votre IA lire la définition de cette API : adresse, paramètres et réponses. Lecture seule. Nécessite un jeton d’accès Apifox.",
  atomgit:
    "Gérez vos dépôts, tickets, demandes de fusion, versions et pipelines AtomGit. Suppression, archivage et transfert sont bloqués par défaut. Nécessite un jeton AtomGit.",
  socket:
    "Vérifiez avec Socket les paquets utilisés par votre projet : notes de sécurité, qualité, entretien et licence pour npm, PyPI et d’autres. Lecture seule. Nécessite une clé API Socket.",
  icloud:
    "Lisez, triez et répondez à vos mails iCloud, et gérez calendriers et contacts iCloud. Il peut envoyer et supprimer : réglez d’abord le mode d’envoi. Les rappels exigent un Mac et ne marchent pas ici. Nécessite un mot de passe d’app.",
  mdn: "Cherchez dans MDN et lisez ses pages sur HTML, CSS, JavaScript, HTTP et les API web, avec la compatibilité des navigateurs. Aucun compte nécessaire.",
  minio:
    "Listez les compartiments et fichiers de votre serveur MinIO, lisez et envoyez des fichiers, créez des compartiments et partagez des liens. Il peut aussi supprimer des fichiers. Votre serveur doit être accessible depuis internet.",
  openzeppelin:
    "Générez des contrats intelligents à partir des bibliothèques OpenZeppelin : jetons, NFT, gouvernance et comptes, en Solidity, Cairo, Stylus et Stellar. Il écrit le code sans jamais le déployer. Aucun compte nécessaire.",
  "radix-ui":
    "Parcourez les thèmes, primitives et couleurs de Radix UI : code source des composants, documentation et étapes d’installation. Aucun compte nécessaire ; un jeton GitHub relève la limite horaire.",
  retool:
    "Gérez une organisation Retool : applications, dossiers, workflows, ressources, utilisateurs, groupes et journaux d’audit. Il peut créer et supprimer des applications et désactiver des utilisateurs. Nécessite un jeton API Retool.",
  ups: "Suivez vos colis UPS, comparez tarifs et délais, trouvez des points de dépôt, créez des étiquettes et réservez des enlèvements. Il démarre dans l’environnement de test d’UPS. Nécessite des identifiants développeur UPS.",
  vercel:
    "Listez vos projets et déploiements Vercel et lisez les journaux de construction pour comprendre un échec. Il peut aussi créer, annuler et promouvoir des déploiements. Nécessite un jeton Vercel.",
  "apache-doris":
    "Interrogez une base Apache Doris avec vos mots : parcourez les tables, lancez du SQL en lecture seule, expliquez les requêtes lentes et vérifiez le cluster. Votre base doit être accessible depuis internet, sinon le serveur s’arrête au démarrage.",
  "league-of-legends":
    "Consultez joueurs, classements, historique des parties, parties en cours, rotation des champions et Clash de League of Legends. Nécessite une clé API Riot Games ; une clé de développement expire toutes les 24 heures.",
  teradata:
    "Explorez une base Teradata : listez les tables, prévisualisez et profilez les données, vérifiez leur qualité et lancez du SQL. Rien ne bloque le SQL qui modifie : connectez un compte en lecture seule. Votre base doit être accessible depuis internet.",
  "bambu-lab":
    "Trouvez des réponses sur votre imprimante 3D Bambu Lab : cherchez dans le wiki officiel et lisez ses guides d’installation, d’entretien et de réparation. Les outils qui lisent les fichiers Bambu Studio ou les codes d’erreur ne marchent que sur votre ordinateur, pas d’ici. Serveur communautaire, aucun compte nécessaire.",
  basecamp:
    "Travaillez avec vos projets Basecamp : lisez et écrivez messages, tâches, commentaires, documents et tableaux de cartes, et retrouvez des personnes. Il peut modifier et archiver des éléments. Serveur communautaire, nécessite une application Basecamp à enregistrer gratuitement.",
  cardano:
    "Consultez les jetons Cardano : trouvez-en un par son nom, voyez son dernier cours, comparez les prix d’échange entre plateformes et parcourez les rendements. Il ne signe et n’envoie jamais de transaction. Serveur communautaire de l’agrégateur Fetch, aucun compte nécessaire.",
  codeforces:
    "Suivez la programmation compétitive sur Codeforces : consultez un joueur et son classement, les prochains concours, les résultats, les soumissions, et cherchez des problèmes par thème. Serveur communautaire en lecture seule, aucun compte nécessaire.",
  "apache-kafka":
    "Regardez dans un cluster Apache Kafka : listez les sujets et les groupes de consommateurs, mesurez le retard d’un groupe, lisez les messages récents, envoyez-en un et changez des réglages. Vos serveurs doivent être accessibles depuis internet. Serveur communautaire.",
  igdb: "Cherchez un jeu par titre dans la base de jeux vidéo IGDB et obtenez sa fiche complète : dates de sortie, plateformes, genres, studios et notes. Serveur communautaire en lecture seule, nécessite une application développeur Twitch gratuite.",
  line: "Envoyez des messages depuis votre compte officiel LINE, à une personne ou à tous ses abonnés, lisez le profil d’un contact, vérifiez votre quota de messages et gérez les menus enrichis. Serveur officiel, nécessite un jeton d’accès de canal LINE.",
  looker:
    "Interrogez vos données Looker : parcourez modèles et explorations, lancez des requêtes et du SQL, et retrouvez tableaux de bord et rapports enregistrés. Il peut aussi créer, modifier et supprimer rapports et tableaux de bord. La gestion des utilisateurs est désactivée ici. Serveur communautaire, nécessite des identifiants API Looker.",
  mantine:
    "Donnez à votre IA la documentation des composants et hooks React de Mantine : cherchez-les, lisez comment en utiliser un et obtenez la commande d’installation. Serveur communautaire en lecture seule, aucun compte nécessaire.",
  polars:
    "Donnez à votre IA la documentation exacte de Polars, la bibliothèque de données pour Python : cherchez des fonctions, lisez leur aide et suivez des guides, y compris pour passer de pandas à Polars. Serveur communautaire en lecture seule, aucun compte nécessaire.",
  solana:
    "Observez la blockchain Solana : vérifiez le solde d’un portefeuille, inspectez un jeton, voyez qui l’a créé et repérez les signes courants d’arnaque. Il ne demande jamais de clé privée et ne peut pas envoyer de fonds. Serveur communautaire, aucun compte nécessaire.",
  spinnaker:
    "Suivez vos déploiements Spinnaker : applications, pipelines, exécutions passées et en cours, clusters et répartiteurs de charge. En lecture seule tant que vous n’activez pas les modifications. Votre Spinnaker Gate doit être accessible depuis internet. Serveur communautaire.",
  "starling-bank":
    "Consultez vos comptes Starling Bank : soldes, opérations, cartes, prélèvements et objectifs d’épargne. Il peut aussi bloquer une carte et déplacer de l’argent vers l’épargne : ne donnez au jeton que les droits de lecture si vous voulez seulement consulter. Serveur communautaire.",
  steamdb:
    "Cherchez des jeux Steam et voyez leur fiche, le nombre de joueurs en ce moment, les classements et les actualités récentes. Serveur communautaire qui lit les données publiques de Steam et SteamSpy, aucun compte nécessaire.",
  storyblok:
    "Gérez vos contenus Storyblok : trouvez, écrivez, publiez et supprimez des stories, et gérez composants, fichiers et sources de données. Serveur communautaire, nécessite un jeton d’accès personnel Storyblok.",
  svgo: "Collez une image SVG et recevez une version allégée, produite avec SVGO, ainsi que le poids gagné. Serveur communautaire, aucun compte nécessaire.",
  tidal:
    "Explorez le catalogue TIDAL : cherchez titres, albums, artistes et playlists, et trouvez de la musique similaire. Vos propres playlists et favoris ne sont pas accessibles d’ici. Serveur communautaire, nécessite une application développeur TIDAL gratuite.",
  wakatime:
    "Demandez combien de temps vous avez codé aujourd’hui ou sur une période, par projet, langage et éditeur, depuis votre compte WakaTime. Serveur communautaire en lecture seule, nécessite une clé API WakaTime.",
  wasabi:
    "Gérez votre stockage cloud Wasabi : listez, créez et supprimez des espaces, parcourez et supprimez des fichiers, et créez des liens de téléchargement temporaires. Serveur communautaire, nécessite une clé d’accès Wasabi.",
  "apache-flink":
    "Surveillez votre cluster Apache Flink : listez les tâches, comprenez pourquoi l’une a échoué, vérifiez les points de reprise, les étapes lentes, les mesures et les journaux. Lecture seule : il ne peut ni arrêter ni modifier une tâche. Serveur communautaire, l’adresse de votre Flink doit être accessible depuis internet.",
  conan:
    "Travaillez avec les paquets C et C++ grâce à Conan : trouvez une bibliothèque, comparez ses versions et ses options, vérifiez les licences d’un projet et créez-en un nouveau. Serveur officiel de l’équipe Conan, aucun compte nécessaire.",
  groupme:
    "Suivez vos conversations GroupMe : lisez les groupes et les messages privés, cherchez dans l’historique et répondez. Il envoie des messages en votre nom. Serveur communautaire, nécessite un jeton d’accès GroupMe gratuit.",
  mixcloud:
    "Explorez les émissions de radio et les mix de DJ sur Mixcloud : cherchez des émissions, des artistes et des genres, et voyez ce qui est populaire ou nouveau. Avec un jeton, il peut aussi suivre, mettre en favori et republier pour vous. Serveur communautaire, aucun compte nécessaire pour parcourir.",
  modelscope:
    "Cherchez dans ModelScope, la communauté d’IA ouverte d’Alibaba : trouvez des modèles, des jeux de données, des applications de démonstration, des articles de recherche et des serveurs MCP, et créez des images à partir d’un texte. Serveur officiel, un jeton gratuit est nécessaire pour les images.",
  pastebin:
    "Partagez du texte et du code sur Pastebin : créez des pastes publics, non listés ou privés, listez les vôtres et supprimez-les. Serveur communautaire, nécessite la clé développeur gratuite de votre compte Pastebin.",
  "stack-exchange":
    "Cherchez dans Stack Overflow et les autres sites Stack Exchange : collez une erreur pour trouver les discussions qui en parlent, lisez une question avec ses meilleures réponses et explorez un sujet. Serveur communautaire en lecture seule, aucun compte nécessaire.",
  tablecheck:
    "Gérez votre restaurant sur TableCheck : vérifiez les tables libres, traitez les réservations, les clients et les abonnements, et bloquez des créneaux. Il peut créer, modifier, annuler et supprimer. Serveur communautaire, nécessite une clé API TableCheck.",
  "app-store":
    "Étudiez les applications de l’App Store d’Apple : cherchez des applications, comparez des concurrents, voyez les classements par pays, et lisez les avis et les captures d’écran. Serveur communautaire en lecture seule, aucun compte nécessaire.",
  unity:
    "Donnez à votre IA la référence exacte des scripts Unity : cherchez des classes et des méthodes, obtenez la bonne signature et voyez ce qui est obsolète, pour Unity 2022, 2023 et 6. Il ne contrôle pas votre éditeur. Serveur communautaire, aucun compte nécessaire.",
  mariadb:
    "Interrogez votre base MariaDB avec vos mots : explorez ses tables et lisez ses données. Lecture seule par défaut ; vous choisissez s’il peut aussi écrire, supprimer ou modifier les tables. Serveur communautaire, votre base doit être accessible depuis internet.",
  picnic:
    "Préparez vos courses Picnic : cherchez des produits, remplissez le panier, trouvez moins cher, voyez les promotions et choisissez un créneau de livraison. Il ne peut pas passer la commande : vous confirmez dans l’application. Serveur communautaire pour les Pays-Bas, l’Allemagne et la France.",
  padlet:
    "Travaillez avec vos murs Padlet : créez un mur en une phrase, lisez ses publications et commentaires, ajoutez des publications, répondez et réagissez. Serveur communautaire, nécessite une clé API Padlet, réservée aux abonnements payants.",
  overleaf:
    "Travaillez sur vos documents Overleaf : lisez vos fichiers LaTeX, passez d’une section à l’autre, et modifiez un fichier ou une section. Il écrit dans votre vrai projet. Serveur communautaire, nécessite l’accès Git d’Overleaf, inclus dans les abonnements payants.",
  "akamai-cloud":
    "Consultez votre compte Akamai Cloud (anciennement Linode) : serveurs, bases de données, Kubernetes, stockage, domaines, factures et limites, ainsi que les prix et des estimations de coût. Serveur officiel en lecture seule ; les prix fonctionnent sans compte.",
  adonisjs:
    "Donnez à votre IA la documentation d’AdonisJS, versions 5 à 7, avec les modèles Edge, l’outil de base de données Lucid et les paquets officiels. Serveur communautaire en lecture seule, aucun compte nécessaire.",
  siemens:
    "Cherchez dans les manuels publics d’automatisme Siemens, comme TIA Portal, STEP 7 et WinCC : trouvez une page, lisez-la, parcourez une table des matières et ouvrez la fiche technique d’un produit. Serveur communautaire en lecture seule, aucun compte nécessaire.",
  celery:
    "Surveillez vos tâches de fond Celery : voyez quels processus sont actifs et combien de tâches attendent dans chaque file. Serveur communautaire en lecture seule, votre courtier de messages doit être accessible depuis internet.",
  blazemeter:
    "Lisez vos tests de charge BlazeMeter : listez les projets et les exécutions, puis voyez le résumé, les erreurs, les critères non respectés et les temps de réponse d’une exécution. Serveur communautaire en lecture seule, nécessite une clé API BlazeMeter.",
  plurk:
    "Utilisez le réseau social Plurk : lisez votre fil et les réponses, cherchez dans les messages publics, consultez un profil, publiez et répondez. Il publie en votre nom. Serveur communautaire, nécessite les clés gratuites d’une application Plurk.",
};

/** French config-field hints, keyed `<slug>.<FIELD>`. */
export const FR_FIELD_DESCRIPTIONS: Record<string, string> = {
  "filesystem.FILESYSTEM_PATH":
    "Chemin absolu à exposer, par ex. /workspace/home (le répertoire personnel de la box, accessible en écriture).",
  "git.GIT_REPOSITORY": "Chemin absolu d’un dépôt Git dans la box, par ex. /workspace/home/myrepo",
  "sqlite.SQLITE_DB_PATH":
    "Facultatif. Chemin absolu du fichier SQLite dans votre box. Par défaut : /workspace/home/twinmcp.db.",
  "duckdb.DUCKDB_DB_PATH":
    "Facultatif. Chemin absolu du fichier DuckDB dans votre box. Par défaut : /workspace/home/twin.duckdb.",
  "arxiv.ARXIV_STORAGE_PATH":
    "Facultatif. Chemin absolu où les articles téléchargés sont stockés dans votre box. Par défaut : /workspace/home/arxiv.",
  "brave-search.BRAVE_API_KEY":
    "Votre clé API Brave Search (offre gratuite sur brave.com/search/api).",
  "google-maps.GOOGLE_MAPS_API_KEY":
    "Clé API Google Maps Platform (avec Places et Directions activés).",
  "slack.SLACK_BOT_TOKEN": "Jeton de bot Slack (xoxb-…) avec les scopes channels/chat.",
  "slack.SLACK_TEAM_ID": "L’ID de votre espace de travail (team) Slack, qui commence par T…",
  "gitlab.GITLAB_PERSONAL_ACCESS_TOKEN": "Jeton d’accès personnel GitLab avec le scope api.",
  "gitlab.GITLAB_API_URL":
    "Facultatif. URL de l’API d’un GitLab auto-hébergé. Par défaut : https://gitlab.com/api/v4.",
  "sentry.SENTRY_AUTH_TOKEN":
    "Jeton d’authentification Sentry (Settings → Account → API → Auth Tokens).",
  "notion.OPENAPI_MCP_HEADERS":
    'En-têtes JSON, par ex. {"Authorization":"Bearer ntn_your_token","Notion-Version":"2022-06-28"}',
  "airtable.AIRTABLE_API_KEY":
    "Jeton d’accès personnel Airtable (pat…) avec les scopes nécessaires.",
  "todoist.TODOIST_API_TOKEN": "Jeton API Todoist (Todoist → Settings → Integrations → Developer).",
  "exa.EXA_API_KEY": "Votre clé API Exa (dashboard.exa.ai).",
  "tavily.TAVILY_API_KEY": "Votre clé API Tavily (app.tavily.com).",
  "firecrawl.FIRECRAWL_API_KEY": "Votre clé API Firecrawl (firecrawl.dev).",
  "linear.LINEAR_API_TOKEN": "Jeton API Linear (Linear → Settings → API → Personal API keys).",
  "stripe.STRIPE_SECRET_KEY":
    "Clé secrète ou restreinte Stripe (rk_… recommandée, pour le moindre privilège).",
  "postgres.DATABASE_URI":
    "Chaîne de connexion Postgres, par ex. postgresql://user:pass@host:5432/dbname",
  "mongodb.MDB_MCP_CONNECTION_STRING":
    "Chaîne de connexion MongoDB, par ex. mongodb+srv://user:pass@cluster/db",
  "perplexity.PERPLEXITY_API_KEY": "Votre clé API Perplexity (perplexity.ai → Settings → API).",
  "figma.FIGMA_API_KEY":
    "Jeton d’accès personnel Figma (Figma → Settings → Account → Personal access tokens).",
  "apify.APIFY_TOKEN": "Votre jeton API Apify (console.apify.com → Settings → Integrations).",
  "elasticsearch.ES_URL": "Point d’accès Elasticsearch, par ex. https://my-cluster.es.io:9243",
  "elasticsearch.ES_API_KEY": "Clé API Elasticsearch (base64) avec accès en lecture.",
  "redis.REDIS_URL": "URL de connexion Redis, par ex. redis://user:pass@host:6379",
  "e2b.E2B_API_KEY": "Votre clé API E2B (e2b.dev → Dashboard → API Keys).",
  "supabase.SUPABASE_ACCESS_TOKEN":
    "Jeton d’accès personnel Supabase (supabase.com → Account → Access Tokens).",
  "neon.NEON_API_KEY": "Votre clé API Neon (console.neon.tech → Account settings → API keys).",
  "dbhub.DSN": "Chaîne de connexion à la base, par ex. postgres://user:pass@host:5432/db",
  "browserbase.BROWSERBASE_API_KEY": "Votre clé API Browserbase (browserbase.com → Settings).",
  "browserbase.BROWSERBASE_PROJECT_ID": "L’ID de votre projet Browserbase.",
  "youtube-data.YOUTUBE_API_KEY": "Clé YouTube Data API v3 (console Google Cloud).",
  "qdrant.QDRANT_URL": "Point d’accès Qdrant, par ex. https://xyz.cloud.qdrant.io:6333",
  "qdrant.QDRANT_API_KEY": "Facultatif. Clé API Qdrant (pour Qdrant Cloud).",
  "qdrant.COLLECTION_NAME": "Collection à lire et à écrire, par ex. twinmcp-memory.",
  "elevenlabs.ELEVENLABS_API_KEY": "Votre clé API ElevenLabs (elevenlabs.io → Profile → API key).",
  "replicate.REPLICATE_API_TOKEN":
    "Votre jeton API Replicate (replicate.com → Account → API tokens).",
  "clickhouse.CLICKHOUSE_HOST": "Hôte ClickHouse, par ex. my-cluster.clickhouse.cloud",
  "clickhouse.CLICKHOUSE_USER": "Nom d’utilisateur ClickHouse, par ex. default",
  "clickhouse.CLICKHOUSE_PASSWORD": "Mot de passe ClickHouse.",
  "trello.TRELLO_API_KEY": "Clé API Trello (trello.com/power-ups/admin → votre clé).",
  "trello.TRELLO_TOKEN": "Jeton Trello (généré à partir de votre clé API).",
  "kubernetes.KUBECONFIG": "Facultatif. Chemin d’un fichier kubeconfig dans votre box.",
  "hubspot.PRIVATE_APP_ACCESS_TOKEN":
    "Jeton d’accès d’app privée HubSpot (pat-…) avec les scopes CRM nécessaires.",
  "shopify.SHOPIFY_ACCESS_TOKEN":
    "Jeton d’accès Admin API d’une app personnalisée (shpat_…) avec les scopes produits/commandes/clients.",
  "shopify.MYSHOPIFY_DOMAIN":
    "Le domaine myshopify de votre boutique, par ex. ma-boutique.myshopify.com",
  "wordpress.WP_API_URL": "L’URL de votre site WordPress, par ex. https://www.exemple.com/",
  "wordpress.WP_API_USERNAME": "Nom d’utilisateur WordPress au nom duquel le serveur agit.",
  "wordpress.WP_API_PASSWORD":
    "Mot de passe d’application de cet utilisateur (admin WP → Utilisateurs → Profil → Mots de passe d’application).",
  "google-analytics.GA_SERVICE_ACCOUNT_JSON":
    "Clé JSON complète d’un compte de service Google Cloud ajouté à votre propriété GA4 (rôle Lecteur).",
  "google-analytics.GOOGLE_CLOUD_PROJECT":
    "L’ID du projet Google Cloud auquel appartient le compte de service.",
  "search-console.GSC_SERVICE_ACCOUNT_JSON":
    "Clé JSON complète d’un compte de service ajouté comme utilisateur de la propriété Search Console.",
  "dataforseo.DATAFORSEO_USERNAME": "Identifiant API DataForSEO (app.dataforseo.com → API Access).",
  "dataforseo.DATAFORSEO_PASSWORD":
    "Mot de passe API DataForSEO (différent du mot de passe du tableau de bord).",
  "clickup.CLICKUP_API_KEY": "Clé API ClickUp (ClickUp → Settings → Apps).",
  "clickup.CLICKUP_TEAM_ID": "L’ID de votre équipe (espace de travail) ClickUp.",
  "discord.DISCORD_TOKEN": "Jeton de bot Discord (Discord Developer Portal → votre app → Bot).",
  "prometheus.PROMETHEUS_URL":
    "URL de base de Prometheus, par ex. https://prometheus.mycompany.com",
  "kagi.KAGI_API_KEY": "Votre clé API Kagi (kagi.com → Settings → API).",
  "nasa.NASA_API_KEY": "Votre clé API NASA (gratuite sur api.nasa.gov).",
  "pinecone.PINECONE_API_KEY": "Votre clé API Pinecone (app.pinecone.io → API Keys).",
  "neo4j.NEO4J_URI": "URL Bolt Neo4j, par ex. neo4j+s://xxxx.databases.neo4j.io",
  "neo4j.NEO4J_USERNAME": "Nom d’utilisateur Neo4j, par ex. neo4j",
  "neo4j.NEO4J_PASSWORD": "Mot de passe Neo4j.",
  "milvus.MILVUS_URI":
    "Point d’accès Milvus, par ex. http://localhost:19530 ou une URI Zilliz Cloud.",
  "milvus.MILVUS_TOKEN": "Facultatif. Jeton d’authentification Milvus/Zilliz.",
  "netlify.NETLIFY_AUTH_TOKEN":
    "Jeton d’accès personnel Netlify (app.netlify.com → User settings → Applications).",
  "digitalocean.DIGITALOCEAN_API_TOKEN":
    "Jeton API DigitalOcean (cloud.digitalocean.com → API → Tokens).",
  "searxng.SEARXNG_URL": "L’URL de votre instance SearXNG, par ex. https://searx.example.com",
  "revit.REVIT_MCP_MODE":
    '"demo" (maquette d’exemple intégrée, par défaut) ou "live" (un vrai Revit via l’écouteur pyRevit).',
  "revit.REVIT_HOST": "Hôte de l’écouteur Revit en mode live (par défaut 127.0.0.1).",
  "revit.REVIT_PORT": "Port de l’écouteur Revit en mode live (par défaut 8765).",
  "mapbox.MAPBOX_ACCESS_TOKEN": "Jeton d’accès Mapbox (account.mapbox.com → Tokens).",
  "resend.RESEND_API_KEY": "Clé API Resend (resend.com → API Keys), commence par re_.",
  "contentful.CONTENTFUL_MANAGEMENT_ACCESS_TOKEN":
    "Jeton d’accès personnel Contentful (Settings → CMA tokens).",
  "contentful.SPACE_ID": "ID de l’espace Contentful (Settings → General settings).",
  "contentful.ENVIRONMENT_ID": "Environnement de l’espace (par défaut : master).",
  "postman.POSTMAN_API_KEY":
    "Clé API Postman (postman.com → Settings → API keys), commence par PMAK-.",
  "mysql.MYSQL_HOST": "Hôte de la base joignable depuis Internet, ex. db.example.com.",
  "mysql.MYSQL_PORT": "Port (par défaut : 3306).",
  "mysql.MYSQL_USER": "Utilisateur de la base (idéalement en lecture seule).",
  "mysql.MYSQL_PASS": "Mot de passe de cet utilisateur.",
  "mysql.MYSQL_DB": "Base à utiliser (toutes celles visibles par l’utilisateur si vide).",
  "atlassian.JIRA_URL": "URL du site Jira, ex. https://votre-entreprise.atlassian.net.",
  "atlassian.JIRA_USERNAME": "E-mail de votre compte Atlassian.",
  "atlassian.JIRA_API_TOKEN": "Jeton API Atlassian (id.atlassian.com → Sécurité → Jetons d’API).",
  "atlassian.CONFLUENCE_URL":
    "URL de Confluence, ex. https://votre-entreprise.atlassian.net/wiki (vide pour Jira seul).",
  "atlassian.CONFLUENCE_USERNAME": "E-mail de votre compte Atlassian (pour Confluence).",
  "atlassian.CONFLUENCE_API_TOKEN": "Jeton API Atlassian pour Confluence (le même jeton convient).",
  "odoo.ODOO_URL": "URL de l’instance Odoo, ex. https://votre-entreprise.odoo.com.",
  "odoo.ODOO_API_KEY": "Clé API Odoo (Préférences → Sécurité du compte → Nouvelle clé API).",
  "odoo.ODOO_USER":
    "Identifiant de l’utilisateur à qui appartient la clé API. Nécessaire avec ODOO_YOLO sur Odoo 18 et antérieur (XML-RPC) ; facultatif sur Odoo 19 et plus.",
  "odoo.ODOO_YOLO":
    "Uniquement pour Odoo Online ou une instance sans le module MCP Server : « read » pour la lecture seule, « true » pour la lecture et l’écriture. Laissez vide si le module est installé : ses droits par modèle s’appliquent alors.",
  "odoo.ODOO_DB": "Nom de la base (seulement si l’instance en héberge plusieurs).",
  "meilisearch.MEILI_HTTP_ADDR": "URL de Meilisearch, ex. https://ms-xxxx.meilisearch.io.",
  "meilisearch.MEILI_MASTER_KEY": "Clé maître ou clé API admin (vide pour une instance sans clé).",
  "huggingface.DEFAULT_HF_TOKEN":
    "Jeton d’accès Hugging Face (huggingface.co → Settings → Access Tokens), la lecture suffit.",
  "mailgun.MAILGUN_API_KEY": "Clé API Mailgun (Mailgun → API Security).",
  "mailgun.MAILGUN_API_REGION": "us (par défaut) ou eu, selon où votre compte Mailgun est hébergé.",
  "circleci.CIRCLECI_TOKEN": "Jeton API personnel CircleCI (User Settings → Personal API Tokens).",
  "circleci.CIRCLECI_BASE_URL":
    "Uniquement pour CircleCI server (auto-hébergé) : son URL. Vide pour circleci.com.",
  "datadog.DATADOG_API_KEY": "Clé API Datadog (Organization Settings → API Keys).",
  "datadog.DATADOG_APP_KEY":
    "Clé d’application Datadog (Organization Settings → Application Keys).",
  "datadog.DATADOG_SITE": "Votre site Datadog, ex. datadoghq.eu (par défaut : datadoghq.com).",
  "influxdb.INFLUX_DB_INSTANCE_URL": "URL de l’instance InfluxDB 3, joignable depuis Internet.",
  "influxdb.INFLUX_DB_TOKEN": "Jeton InfluxDB 3 (influxdb3 create token).",
  "influxdb.INFLUX_DB_PRODUCT_TYPE": "core (par défaut) ou enterprise.",
  "paddle.PADDLE_API_KEY": "Clé API Paddle (Paddle → Developer tools → Authentication).",
  "paddle.PADDLE_ENVIRONMENT": "sandbox pour tester, production pour les vraies données.",
  "xero.XERO_CLIENT_ID":
    "Client ID de votre Custom Connection Xero (developer.xero.com → My Apps).",
  "xero.XERO_CLIENT_SECRET": "Client secret de cette Custom Connection.",
  "argocd.ARGOCD_BASE_URL":
    "URL d’Argo CD joignable depuis Internet, ex. https://argocd.example.com.",
  "argocd.ARGOCD_API_TOKEN": "Jeton API Argo CD (Settings → Accounts → Generate token).",
  "cloudinary.CLOUDINARY_CLOUD_NAME": "Cloud name (console Cloudinary → Dashboard).",
  "cloudinary.CLOUDINARY_API_KEY": "Clé API (Settings → API Keys).",
  "cloudinary.CLOUDINARY_API_SECRET": "Secret API (Settings → API Keys).",
  "bitbucket.ATLASSIAN_USER_EMAIL": "E-mail de votre compte Atlassian.",
  "bitbucket.ATLASSIAN_API_TOKEN":
    "Jeton API Atlassian avec les scopes Bitbucket (id.atlassian.com → Sécurité → Jetons d’API).",
  "bitbucket.BITBUCKET_DEFAULT_WORKSPACE": "Espace de travail utilisé quand aucun n’est précisé.",
  "mailtrap.MAILTRAP_API_TOKEN": "Jeton API Mailtrap (Settings → API Tokens).",
  "mailtrap.DEFAULT_FROM_EMAIL":
    "Adresse d’expéditeur par défaut, sur un domaine vérifié dans Mailtrap.",
  "mailtrap.MAILTRAP_ACCOUNT_ID":
    "ID du compte, nécessaire pour les modèles, statistiques, journaux et sandbox.",
  "mailtrap.MAILTRAP_TEST_INBOX_ID": "ID de la boîte sandbox, pour envoyer des e-mails de test.",
  "rollbar.ROLLBAR_ACCESS_TOKEN":
    "Jeton d’accès de projet Rollbar avec le scope read (Project → Settings → Access Tokens).",
  "pagerduty.PAGERDUTY_USER_API_KEY":
    "Jeton API utilisateur PagerDuty (My Profile → User Settings → Create API User Token).",
  "pagerduty.PAGERDUTY_API_HOST":
    "https://api.eu.pagerduty.com pour un compte UE (par défaut : l’API US).",
  "couchbase.CB_CONNECTION_STRING":
    "Chaîne de connexion, ex. couchbases://cb.xxxx.cloud.couchbase.com.",
  "couchbase.CB_USERNAME": "Identifiant d’accès à la base.",
  "couchbase.CB_PASSWORD": "Mot de passe de cet utilisateur.",
  "opensearch.OPENSEARCH_URL": "URL du cluster, ex. https://search.example.com:9200.",
  "opensearch.OPENSEARCH_USERNAME": "Identifiant pour l’authentification basique.",
  "opensearch.OPENSEARCH_PASSWORD": "Mot de passe pour l’authentification basique.",
  "appwrite.APPWRITE_PROJECT_ID": "ID du projet (console Appwrite → projet → Settings).",
  "appwrite.APPWRITE_API_KEY":
    "Clé API du projet avec les scopes nécessaires (Overview → API Keys).",
  "appwrite.APPWRITE_ENDPOINT":
    "Endpoint de l’API, ex. https://fra.cloud.appwrite.io/v1 ou l’URL de votre instance.",
  "zotero.ZOTERO_API_KEY": "Clé API Zotero (zotero.org/settings/security → Applications).",
  "zotero.ZOTERO_LIBRARY_ID":
    "Votre userID numérique, affiché sur la même page (ou l’ID d’un groupe).",
  "zotero.ZOTERO_LIBRARY_TYPE": "user (par défaut) ou group.",
  "jupyter.JUPYTER_URL": "URL du serveur Jupyter, ex. https://jupyter.example.com.",
  "jupyter.JUPYTER_TOKEN": "Jeton du serveur Jupyter.",
  "grafana.GRAFANA_URL": "URL de Grafana, ex. https://votre-stack.grafana.net.",
  "grafana.GRAFANA_SERVICE_ACCOUNT_TOKEN":
    "Jeton de compte de service (Administration → Service accounts).",
  "ghost.GHOST_API_URL": "URL de votre site Ghost, ex. https://blog.example.com.",
  "ghost.GHOST_ADMIN_API_KEY":
    "Clé API Admin d’une intégration personnalisée (Ghost Admin → Settings → Integrations).",
  "ghost.GHOST_API_VERSION": "Version de l’API Admin, ex. v5.0 (par défaut).",
  "directus.DIRECTUS_URL": "URL de votre projet Directus, joignable depuis Internet.",
  "directus.DIRECTUS_TOKEN":
    "Jeton statique d’un utilisateur Directus (User Directory → utilisateur → Token).",
  "plausible.PLAUSIBLE_API_KEY": "Clé Stats API (Plausible → Account settings → API Keys).",
  "plausible.PLAUSIBLE_API_BASE":
    "Uniquement pour un Plausible auto-hébergé : son URL. Vide pour plausible.io.",
  "deepl.DEEPL_API_KEY": "Clé API DeepL (deepl.com → Compte → Clés API).",
  "webflow.WEBFLOW_TOKEN":
    "Jeton API du site (Webflow → Site settings → Apps & integrations → API access).",
  "plane.PLANE_API_KEY": "Jeton API Plane (Workspace settings → API tokens).",
  "plane.PLANE_WORKSPACE_SLUG":
    "Identifiant de l’espace de travail, comme dans app.plane.so/<slug>/.",
  "plane.PLANE_API_HOST_URL":
    "Uniquement pour un Plane auto-hébergé : l’URL de son API. Par défaut https://api.plane.so/.",
  "virustotal.VIRUSTOTAL_API_KEY": "Clé API VirusTotal (virustotal.com → votre profil → API key).",
  "tmdb.TMDB_ACCESS_TOKEN": "Jeton d’accès en lecture à l’API (themoviedb.org → Settings → API).",
  "discogs.DISCOGS_PERSONAL_ACCESS_TOKEN":
    "Jeton d’accès personnel (discogs.com → Settings → Developers).",
  "strava.STRAVA_CLIENT_ID": "Client ID de votre application API Strava (strava.com/settings/api).",
  "strava.STRAVA_CLIENT_SECRET": "Client secret de cette application.",
  "strava.STRAVA_REFRESH_TOKEN": "Jeton de rafraîchissement OAuth avec le scope activity:read_all.",
  "strava.STRAVA_ACCESS_TOKEN":
    "Jeton d’accès actuel (facultatif, renouvelé à partir du jeton de rafraîchissement).",
  "home-assistant.HA_URL":
    "URL de Home Assistant joignable depuis Internet, ex. https://home.example.com.",
  "home-assistant.HA_TOKEN":
    "Jeton d’accès longue durée (votre profil → Sécurité → Jetons d’accès longue durée).",
  "zendesk.ZENDESK_SUBDOMAIN": "Votre sous-domaine Zendesk : mycompany pour mycompany.zendesk.com.",
  "zendesk.ZENDESK_EMAIL": "E-mail de l’agent à qui appartient le jeton.",
  "zendesk.ZENDESK_API_TOKEN":
    "Jeton API Zendesk (Admin Center → Apps and integrations → Zendesk API).",
  "jellyfin.JELLYFIN_URL":
    "URL de Jellyfin joignable depuis Internet, ex. https://jellyfin.example.com.",
  "jellyfin.JELLYFIN_API_KEY": "Clé API (Tableau de bord Jellyfin → Clés API).",
  "anilist.ANILIST_TOKEN": "Jeton API AniList, seulement pour modifier vos propres listes.",
  "umami.UMAMI_API_KEY": "Clé API Umami Cloud (Settings → API Keys).",
  "umami.UMAMI_URL": "Auto-hébergé uniquement : l’URL de votre Umami.",
  "umami.UMAMI_USERNAME": "Auto-hébergé uniquement : identifiant de connexion.",
  "umami.UMAMI_PASSWORD": "Auto-hébergé uniquement : mot de passe de connexion.",
  "steam.STEAM_API_KEY": "Clé Steam Web API (steamcommunity.com/dev/apikey).",
  "steam.STEAM_ID": "Votre Steam ID 64 bits ou le nom personnalisé de l’URL de votre profil.",
  "karakeep.KARAKEEP_API_ADDR":
    "URL de votre Karakeep, joignable depuis Internet, ex. https://karakeep.example.com.",
  "karakeep.KARAKEEP_API_KEY": "Clé API Karakeep (Paramètres utilisateur → API Keys).",
  "adyen.ADYEN_API_KEY": "Clé API Adyen (Customer Area → Developers → API credentials).",
  "adyen.ADYEN_ENVIRONMENT": "TEST (par défaut) ou LIVE.",
  "adyen.ADYEN_LIVE_PREFIX":
    "LIVE uniquement : le préfixe de vos URL live (Customer Area → Developers → API URLs).",
  "roam-research.ROAM_API_TOKEN": "Jeton API du graphe (Roam → Settings → Graph → API tokens).",
  "roam-research.ROAM_GRAPH_NAME": "Nom du graphe, comme dans roamresearch.com/#/app/<nom>.",
  "coda.API_KEY": "Jeton API Coda (coda.io/account → API settings).",
  "help-scout.HELPSCOUT_APP_ID":
    "App ID d’une application OAuth Help Scout (Your Profile → My Apps).",
  "help-scout.HELPSCOUT_APP_SECRET": "App secret de cette application.",
  "help-scout.HELPSCOUT_DOCS_API_KEY":
    "Clé API Docs, seulement pour chercher dans votre base de connaissances.",
  "coolify.COOLIFY_BASE_URL": "URL de votre Coolify, ex. https://coolify.example.com.",
  "coolify.COOLIFY_ACCESS_TOKEN": "Jeton API Coolify (Keys & Tokens → API tokens).",
  "bookstack.BOOKSTACK_BASE_URL": "URL de votre BookStack, ex. https://wiki.example.com.",
  "bookstack.BOOKSTACK_TOKEN_ID": "Identifiant du jeton API (votre profil → API Tokens).",
  "bookstack.BOOKSTACK_TOKEN_SECRET": "Secret du jeton API.",
  "bookstack.BOOKSTACK_ENABLE_WRITE":
    "true pour autoriser la création et la modification (par défaut : lecture seule).",
  "actual-budget.ACTUAL_SERVER_URL": "URL de votre serveur Actual, joignable depuis Internet.",
  "actual-budget.ACTUAL_PASSWORD": "Mot de passe du serveur Actual.",
  "actual-budget.ACTUAL_BUDGET_SYNC_ID":
    "Identifiant de synchronisation du budget (Settings → Advanced settings).",
  "actual-budget.ACTUAL_BUDGET_ENCRYPTION_PASSWORD":
    "Uniquement si le budget est chiffré de bout en bout : son mot de passe de chiffrement.",
  "immich.IMMICH_BASE_URL":
    "URL de l’API Immich, terminée par /api, ex. https://photos.example.com/api.",
  "immich.IMMICH_API_KEY": "Clé API (Account settings → API Keys).",
  "immich.IMMICH_ALLOW_WRITES":
    "true pour autoriser des modifications comme albums et favoris (par défaut : false).",
  "truenas.TRUENAS_URL": "URL de TrueNAS joignable depuis Internet, ex. https://nas.example.com.",
  "truenas.TRUENAS_API_KEY": "Clé API (Settings → API Keys → Add).",
  "truenas.TRUENAS_VERIFY_SSL": "false pour accepter un certificat auto-signé.",
  "chatwoot.CHATWOOT_URL": "URL de votre Chatwoot, ex. https://app.chatwoot.com.",
  "chatwoot.CHATWOOT_API_TOKEN": "Jeton d’accès (Profile settings → Access Token).",
  "chatwoot.CHATWOOT_ACCOUNT_ID":
    "Identifiant du compte, le nombre après /accounts/ dans l’URL de Chatwoot.",
  "airflow.AIRFLOW_HOST":
    "URL d’Airflow joignable depuis Internet, ex. https://airflow.example.com.",
  "airflow.AIRFLOW_USERNAME": "Nom d’utilisateur Airflow (authentification basique).",
  "airflow.AIRFLOW_PASSWORD": "Mot de passe Airflow (authentification basique).",
  "airflow.AIRFLOW_JWT_TOKEN": "Jeton JWT, à la place du nom d’utilisateur et du mot de passe.",
  "airflow.READ_ONLY": "true pour ne proposer que les outils de lecture.",
  "rabbitmq.RABBITMQ_HOST": "Nom d’hôte du broker, ex. rabbit.example.com.",
  "rabbitmq.RABBITMQ_USERNAME": "Nom d’utilisateur RabbitMQ.",
  "rabbitmq.RABBITMQ_PASSWORD": "Mot de passe RabbitMQ.",
  "rabbitmq.RABBITMQ_PORT": "Port AMQP (par défaut 5671, TLS).",
  "rabbitmq.RABBITMQ_USE_TLS": "true (par défaut) pour amqps, false pour amqp sans TLS.",
  "outline.OUTLINE_API_KEY": "Clé API Outline (Settings → API).",
  "outline.OUTLINE_API_URL":
    "Auto-hébergé uniquement : https://votre-domaine/api (par défaut : Outline Cloud).",
  "outline.OUTLINE_READ_ONLY": "true pour désactiver toutes les opérations d’écriture.",
  "paperless.PAPERLESS_URL":
    "URL de Paperless-ngx joignable depuis Internet, ex. https://docs.example.com.",
  "paperless.PAPERLESS_TOKEN": "Jeton API (votre profil → API Auth Token).",
  "unraid.UNRAID_API_URL":
    "URL de l’API GraphQL Unraid joignable depuis Internet, ex. https://tower.example.com/graphql.",
  "unraid.UNRAID_API_KEY": "Clé API Unraid (Settings → Management Access → API Keys).",
  "vikunja.VIKUNJA_URL": "URL de votre Vikunja, ex. https://tasks.example.com.",
  "vikunja.VIKUNJA_TOKEN": "Jeton API (Settings → API Tokens).",
  "mealie.MEALIE_BASE_URL": "URL de votre Mealie, ex. https://mealie.example.com.",
  "mealie.MEALIE_API_TOKEN": "Jeton API (votre profil → API Tokens).",
  "gitea.GITEA_URL": "URL de votre Gitea, ex. https://git.example.com.",
  "gitea.GITEA_TOKEN": "Jeton d’accès (Settings → Applications → Generate token).",
  "pfsense.PFSENSE_URL": "URL de pfSense joignable depuis Internet, ex. https://fw.example.com.",
  "pfsense.PFSENSE_API_KEY": "Clé de l’API REST (System → REST API → Keys).",
  "pfsense.PFSENSE_VERSION": "Version de pfSense, ex. CE_2_9_2 (par défaut) ou PLUS_26_07_2.",
  "pfsense.MCP_READ_ONLY": "true pour n’exposer que les outils de lecture.",
  "pfsense.VERIFY_SSL": "false pour accepter un certificat auto-signé.",
  "proxmox.PROXMOX_HOST": "Nom d’hôte ou IP de Proxmox joignable depuis Internet.",
  "proxmox.PROXMOX_USER": "Utilisateur de l’API, ex. root@pam.",
  "proxmox.PROXMOX_TOKEN_NAME": "Identifiant du jeton API (Datacenter → Permissions → API Tokens).",
  "proxmox.PROXMOX_TOKEN_VALUE": "Secret du jeton API.",
  "proxmox.PROXMOX_PORT": "Port de l’API (par défaut 8006).",
  "proxmox.PROXMOX_VERIFY_SSL": "false pour accepter un certificat auto-signé.",
  "metabase.METABASE_URL": "URL de votre Metabase, ex. https://metabase.example.com.",
  "metabase.METABASE_API_KEY":
    "Clé API (Admin → Settings → Authentication → API keys). À privilégier.",
  "metabase.METABASE_USERNAME": "E-mail de l’utilisateur, à la place d’une clé API.",
  "metabase.METABASE_PASSWORD": "Mot de passe de cet utilisateur.",
  "redash.REDASH_URL": "URL de votre Redash, ex. https://redash.example.com.",
  "redash.REDASH_API_KEY": "Clé API utilisateur (votre profil → API Key).",
  "brevo.BREVO_API_KEY": "Clé API Brevo (SMTP & API → Clés API).",
  "plex.PLEX_URL":
    "URL du serveur Plex joignable depuis Internet, ex. https://plex.example.com:32400.",
  "plex.PLEX_TOKEN": "Votre jeton Plex (X-Plex-Token).",
  "erpnext.ERPNEXT_URL": "URL de votre ERPNext, ex. https://erp.example.com.",
  "erpnext.ERPNEXT_API_KEY": "Clé API d’un utilisateur ERPNext (User → API Access).",
  "erpnext.ERPNEXT_API_SECRET": "Secret API de cet utilisateur.",
  "twenty.TWENTY_API_KEY": "Clé API Twenty (Settings → APIs & Webhooks).",
  "twenty.TWENTY_BASE_URL":
    "Auto-hébergé uniquement : l’URL de votre Twenty (par défaut : https://api.twenty.com).",
  "twitch.TWITCH_CLIENT_ID": "ID client d’une application de la console développeur Twitch.",
  "twitch.TWITCH_CLIENT_SECRET": "Secret client de cette application.",
  "listmonk.LISTMONK_URL": "URL de votre listmonk, ex. https://news.example.com.",
  "listmonk.LISTMONK_API_USER": "Nom de l’utilisateur API (Admin → Users → API user).",
  "listmonk.LISTMONK_API_TOKEN": "Jeton de cet utilisateur API.",
  "node-red.NODE_RED_URL":
    "URL de Node-RED joignable depuis Internet, ex. https://nodered.example.com.",
  "node-red.NODE_RED_TOKEN":
    "Jeton de l’API d’admin, si votre Node-RED exige une authentification.",
  "nomad.NOMAD_ADDR":
    "Adresse de l’API Nomad joignable depuis Internet, ex. https://nomad.example.com:4646.",
  "nomad.NOMAD_TOKEN": "Jeton ACL, si les ACL sont activées.",
  "mlflow.MLFLOW_TRACKING_URI":
    "URL du serveur de suivi joignable depuis Internet, ex. https://mlflow.example.com.",
  "mlflow.MLFLOW_TRACKING_USERNAME":
    "Nom d’utilisateur, si le serveur utilise l’authentification basique.",
  "mlflow.MLFLOW_TRACKING_PASSWORD":
    "Mot de passe, si le serveur utilise l’authentification basique.",
  "mlflow.MLFLOW_TRACKING_TOKEN": "Jeton Bearer, pour des serveurs comme Databricks.",
  "portainer.PORTAINER_URL": "URL de votre Portainer, ex. https://portainer.example.com:9443.",
  "portainer.PORTAINER_API_KEY": "Jeton d’accès (My account → Access tokens).",
  "portainer.PORTAINER_VERIFY_SSL": "false pour accepter un certificat auto-signé.",
  "authentik.AUTHENTIK_BASE_URL": "URL de votre authentik, ex. https://auth.example.com.",
  "authentik.AUTHENTIK_TOKEN": "Jeton API (interface d’admin → Directory → Tokens).",
  "mailchimp.MAILCHIMP_API_KEY":
    "Clé API Mailchimp, terminée par -usX (Profil → Extras → API keys).",
  "mailchimp.MAILCHIMP_READ_ONLY":
    "true (par défaut) pour la lecture seule, false pour autoriser les modifications.",
  "adguard-home.ADGUARD_HOME_URL":
    "URL d’admin d’AdGuard Home joignable depuis Internet, ex. https://dns.example.com.",
  "adguard-home.ADGUARD_HOME_USERNAME": "Nom de l’utilisateur admin.",
  "adguard-home.ADGUARD_HOME_PASSWORD": "Mot de passe admin.",
  "adguard-home.ADGUARD_HOME_VERIFY_SSL": "false pour accepter un certificat auto-signé.",
  "clockify.CLOCKIFY_API_KEY": "Clé API Clockify (Profile settings → API).",
  "clockify.CLOCKIFY_ACCESS_MODE":
    "full pour autoriser les modifications (par défaut : lecture seule).",
  "clockify.CLOCKIFY_REGION":
    "Région de données de votre espace, si ce n’est pas la région globale (ex. euc1).",
  "woocommerce.WOOCOMMERCE_URL": "URL de votre boutique, ex. https://shop.example.com.",
  "woocommerce.WOOCOMMERCE_KEY":
    "Clé client, commençant par ck_ (WooCommerce → Réglages → Avancé → API REST).",
  "woocommerce.WOOCOMMERCE_SECRET": "Secret client, commençant par cs_.",
  "freshrss.FRESHRSS_URL": "URL de votre FreshRSS, ex. https://rss.example.com.",
  "freshrss.FRESHRSS_EMAIL": "Votre nom d’utilisateur FreshRSS.",
  "freshrss.FRESHRSS_API_PASSWORD":
    "Mot de passe d’API (Réglages → Profil → Gestion de l’API), pas votre mot de passe de connexion.",
  "prefect.PREFECT_API_URL":
    "URL de l’API Prefect, ex. https://prefect.example.com/api ou l’URL d’API de votre espace Prefect Cloud.",
  "prefect.PREFECT_API_KEY": "Clé API, pour Prefect Cloud.",
  "toggl.TOGGL_API_TOKEN": "Jeton API Toggl (Profile settings → API Token).",
  "toggl.TOGGL_WORKSPACE_ID": "ID de l’espace de travail par défaut, si vous en avez plusieurs.",
  "superset.SUPERSET_BASE_URL": "URL de votre Superset, ex. https://superset.example.com.",
  "superset.SUPERSET_USERNAME": "Nom d’utilisateur Superset.",
  "superset.SUPERSET_PASSWORD": "Mot de passe de cet utilisateur.",
  "superset.SUPERSET_AUTH_PROVIDER": "db (par défaut) ou ldap.",
  "mattermost.MATTERMOST_URL": "URL de votre Mattermost, ex. https://chat.example.com.",
  "mattermost.MATTERMOST_TOKEN":
    "Jeton de bot ou d’accès personnel (Profil → Sécurité → Jetons d’accès personnels).",
  "cockroachdb.CRDB_HOST": "Hôte du cluster, ex. my-cluster.cockroachlabs.cloud.",
  "cockroachdb.CRDB_USER": "Nom de l’utilisateur SQL.",
  "cockroachdb.CRDB_PASSWORD": "Mot de passe de l’utilisateur SQL.",
  "cockroachdb.CRDB_DATABASE": "Base à laquelle se connecter, ex. defaultdb.",
  "cockroachdb.CRDB_CLUSTER": "Identifiant du cluster, pour CockroachDB Cloud serverless.",
  "cockroachdb.CRDB_PORT": "Port SQL (par défaut 26257).",
  "cockroachdb.CRDB_READ_ONLY":
    "true (par défaut) pour la lecture seule, false pour autoriser les écritures.",
  "jenkins.JENKINS_URL": "URL de Jenkins joignable depuis Internet, ex. https://ci.example.com.",
  "jenkins.JENKINS_USERNAME": "Nom d’utilisateur Jenkins.",
  "jenkins.JENKINS_API_TOKEN": "Jeton API (votre utilisateur → Security → API Token).",
  "hetzner.HCLOUD_TOKEN": "Jeton API Hetzner Cloud (projet → Security → API tokens).",
  "hetzner.HETZNER_DNS_TOKEN": "Jeton API Hetzner DNS, seulement pour les outils DNS.",
  "traefik.TRAEFIK_API_URL":
    "URL de l’API Traefik joignable depuis Internet, ex. https://traefik.example.com.",
  "traefik.TRAEFIK_API_BASE_PATH":
    "Valeur de l’option api.basePath de Traefik, si elle est définie.",
  "traefik.TRAEFIK_API_TOKEN": "Jeton Bearer pour l’API.",
  "traefik.TRAEFIK_API_USERNAME": "Nom d’utilisateur pour l’authentification basique.",
  "traefik.TRAEFIK_API_PASSWORD": "Mot de passe pour l’authentification basique.",
  "vultr.VULTR_API_KEY": "Clé API Vultr (Account → API).",
  "semantic-scholar.SEMANTIC_SCHOLAR_API_KEY":
    "Clé API facultative, pour des limites de débit plus hautes.",
  "rocket-chat.ROCKETCHAT_SERVER_URL": "URL de votre espace, ex. https://chat.example.com.",
  "rocket-chat.ROCKETCHAT_USER_ID":
    "Votre identifiant utilisateur (affiché à la création d’un jeton d’accès personnel).",
  "rocket-chat.ROCKETCHAT_AUTH_TOKEN":
    "Jeton d’accès personnel (Mon compte → Jetons d’accès personnels).",
  "wikijs.WIKIJS_URL": "URL de votre Wiki.js, ex. https://wiki.example.com.",
  "wikijs.WIKIJS_API_KEY": "Clé API (Administration → API Access).",
  "octoprint.PRINTER_TYPE": "octoprint, klipper, duet, repetier ou prusa.",
  "octoprint.PRINTER_HOST": "Adresse ou URL de l’imprimante, ex. https://printer.example.com.",
  "octoprint.PRINTER_PORT": "Port, si ce n’est pas celui par défaut (ex. 7125 pour Moonraker).",
  "octoprint.API_KEY": "Clé API du logiciel de l’imprimante, ex. OctoPrint → Settings → API.",
  "gumroad.GUMROAD_ACCESS_TOKEN":
    "Jeton d’accès d’une application Gumroad (Settings → Advanced → Applications).",
  "wolfram-alpha.WOLFRAM_APP_ID":
    "App ID du portail développeur Wolfram|Alpha (developer.wolframalpha.com).",
  "firefly-iii.FIREFLY_III_BASE_URL": "URL de votre Firefly III, ex. https://money.example.com.",
  "firefly-iii.FIREFLY_III_PAT":
    "Jeton d’accès personnel (Options → Profil → OAuth → Jetons d’accès personnels).",
  "firefly-iii.FIREFLY_III_PRESET": "Jeu d’outils : default, full, basic, budget ou reporting.",
  "calendly.CALENDLY_API_KEY": "Jeton d’accès personnel (Integrations → API & Webhooks).",
  "ntfy.NTFY_TOPIC":
    "Nom du topic auquel vous êtes abonné dans l’appli ntfy ; choisissez-en un difficile à deviner.",
  "ntfy.NTFY_SERVER_URL": "Serveur ntfy (par défaut : https://ntfy.sh).",
  "ollama.OLLAMA_HOST":
    "Serveur Ollama joignable depuis Internet, ou https://ollama.com pour Ollama Cloud.",
  "ollama.OLLAMA_API_KEY": "Clé API, pour Ollama Cloud.",
  "consul.CONSUL_HOST": "URL de Consul joignable depuis Internet, ex. https://consul.example.com.",
  "matomo.MATOMO_URL": "URL de votre Matomo, ex. https://analytics.example.com.",
  "matomo.MATOMO_API_KEY":
    "Jeton d’authentification (Administration → Personnel → Sécurité → Jetons d’authentification).",
  "matomo.MATOMO_SITE_ID": "Identifiant du site à analyser (Administration → Sites Web → Gérer).",
  "graylog.GRAYLOG_BASE_URL_INSTANCE_1":
    "URL de Graylog joignable depuis Internet, ex. https://graylog.example.com.",
  "graylog.GRAYLOG_API_TOKEN_INSTANCE_1": "Jeton API (votre profil → Edit tokens).",
  "upstash.UPSTASH_EMAIL": "E-mail de votre compte Upstash.",
  "upstash.UPSTASH_API_KEY": "Clé API de gestion (Console → Account → Management API).",
  "sncf.SNCF_API_KEY": "Clé API gratuite sur numerique.sncf.com (Open data → API).",
  "pexels.PEXELS_API_KEY": "Clé API gratuite sur pexels.com/api.",
  "sonarr.SONARR_URL": "URL de Sonarr joignable depuis Internet, ex. https://sonarr.example.com.",
  "sonarr.SONARR_API_KEY": "Clé API (Settings → General → Security).",
  "radarr.RADARR_URL": "URL de Radarr joignable depuis Internet, ex. https://radarr.example.com.",
  "radarr.RADARR_API_KEY": "Clé API (Settings → General → Security).",
  "openproject.OPENPROJECT_URL": "URL de votre OpenProject, ex. https://projects.example.com.",
  "openproject.OPENPROJECT_API_KEY": "Clé API (Mon compte → Jetons d’accès → API).",
  "teamcity.TEAMCITY_URL": "URL de TeamCity joignable depuis Internet, ex. https://ci.example.com.",
  "teamcity.TEAMCITY_TOKEN": "Jeton d’accès (Profile → Access Tokens).",
  "teamcity.MCP_MODE":
    "dev (par défaut, moins d’outils) ou full (ajoute les outils d’admin et de file).",
  "octopus-deploy.OCTOPUS_SERVER_URL": "URL de votre Octopus, ex. https://example.octopus.app.",
  "octopus-deploy.OCTOPUS_API_KEY": "Clé API (votre profil → My API keys).",
  "opsgenie.OPSGENIE_API_KEY":
    "Clé API d’une intégration API Opsgenie (Settings → Integrations → API).",
  "new-relic.NEW_RELIC_API_KEY": "Clé API utilisateur, commençant par NRAK- (page API keys).",
  "new-relic.NEW_RELIC_ACCOUNT_ID": "Identifiant de votre compte New Relic.",
  "new-relic.NEW_RELIC_REGION": "US (par défaut) ou EU.",
  "jaeger.JAEGER_URL":
    "URL de l’API de requête Jaeger joignable depuis Internet, ex. https://jaeger.example.com.",
  "jaeger.JAEGER_PROTOCOL": "GRPC (par défaut) ou HTTP.",
  "jaeger.JAEGER_PORT": "Port de l’API (par défaut 16685 en gRPC, 16686 en HTTP).",
  "jaeger.JAEGER_AUTHORIZATION_HEADER": "En-tête Authorization à envoyer, ex. Basic … ou Bearer ….",
  "rancher.RANCHER_SERVER_URL": "URL de votre Rancher, ex. https://rancher.example.com.",
  "rancher.RANCHER_TOKEN": "Jeton API (avatar → Account & API Keys).",
  "loops.LOOPS_API_KEY": "Clé API (Settings → API).",
  "telegram.TELEGRAM_BOT_TOKEN": "Jeton du bot fourni par @BotFather.",
  "mistral.MISTRAL_API_KEY": "Clé API sur console.mistral.ai.",
  "mistral.MISTRAL_DEFAULT_MODEL": "Modèle par défaut, ex. mistral-large-latest.",
  "emby.EMBY_SERVER_URL": "URL d’Emby joignable depuis Internet, ex. https://emby.example.com.",
  "emby.EMBY_API_KEY": "Clé API (Tableau de bord → Clés API).",
  "dynatrace.DT_ENVIRONMENT":
    "URL de la plateforme, ex. https://abc12345.apps.dynatrace.com (pas une URL classique live).",
  "dynatrace.DT_PLATFORM_TOKEN":
    "Jeton de plateforme avec les droits nécessaires (Account Management → Platform tokens).",
  "vonage.VONAGE_API_KEY": "Clé API (tableau de bord Vonage → API settings).",
  "vonage.VONAGE_API_SECRET": "Secret API.",
  "vonage.VONAGE_APPLICATION_ID": "Identifiant d’application, pour l’API Messages.",
  "vonage.VONAGE_PRIVATE_KEY64": "Clé privée de l’application, encodée en base64.",
  "vonage.VONAGE_VIRTUAL_NUMBER": "Votre numéro Vonage d’envoi.",
  "pusher.PUSHER_APP_ID": "ID de l’application (page App Keys).",
  "pusher.PUSHER_KEY": "Clé de l’application.",
  "pusher.PUSHER_SECRET": "Secret de l’application.",
  "pusher.PUSHER_CLUSTER": "Cluster, ex. eu, us2 ou ap1.",
  "shortcut.SHORTCUT_API_TOKEN": "Jeton API (Settings → API Tokens).",
  "canvas-lms.CANVAS_BASE_URL": "URL de votre Canvas, ex. https://ecole.instructure.com.",
  "canvas-lms.CANVAS_API_TOKEN": "Jeton d’accès (Compte → Paramètres → Nouveau jeton d’accès).",
  "canvas-lms.CANVAS_ALLOW_WRITES":
    "Mettre true pour autoriser les modifications, comme les remises de devoirs.",
  "langsmith.LANGSMITH_API_KEY": "Clé API (Settings → API Keys).",
  "langsmith.LANGSMITH_WORKSPACE_ID":
    "Identifiant de l’espace de travail, si la clé en couvre plusieurs.",
  "langsmith.LANGSMITH_ENDPOINT":
    "URL de l’API, ex. https://eu.api.smith.langchain.com pour la région UE.",
  "tripadvisor.TRIPADVISOR_API_KEY": "Clé API Content sur tripadvisor.com/developers.",
  "surrealdb.SURREALDB_URL":
    "Point d’accès joignable depuis Internet, ex. wss://db.example.com/rpc.",
  "surrealdb.SURREALDB_NS": "Espace de noms.",
  "surrealdb.SURREALDB_DB": "Base de données.",
  "surrealdb.SURREALDB_USER": "Nom d’utilisateur.",
  "surrealdb.SURREALDB_PASS": "Mot de passe.",
  "gitbook.GITBOOK_API_TOKEN": "Jeton d’accès personnel (Settings → Developer settings).",
  "gitbook.GITBOOK_ORGANIZATION_ID": "Identifiant de l’organisation par défaut.",
  "gitbook.GITBOOK_SPACE_ID": "Identifiant de l’espace par défaut.",
  "accuweather.ACCUWEATHER_API_KEY": "Clé API gratuite sur developer.accuweather.com.",
  "okta.OKTA_DOMAIN": "Votre domaine Okta, ex. example.okta.com.",
  "okta.OKTA_API_TOKEN": "Jeton API (Security → API → Tokens).",
  "okta.READ_ONLY_MODE": "true (par défaut) ou false pour autoriser les modifications.",
  "arangodb.ARANGO_URL": "URL joignable depuis Internet, ex. https://arango.example.com:8529.",
  "arangodb.ARANGO_DB": "Nom de la base.",
  "arangodb.ARANGO_USERNAME": "Nom d’utilisateur.",
  "arangodb.ARANGO_PASSWORD": "Mot de passe.",
  "trino.TRINO_HOST": "Hôte joignable depuis Internet, ex. trino.example.com.",
  "trino.TRINO_USER": "Nom d’utilisateur.",
  "trino.TRINO_PASSWORD":
    "Mot de passe (authentification par mot de passe en HTTPS, le mode par défaut).",
  "trino.TRINO_PORT": "Port (443 par défaut).",
  "trino.AUTH_METHOD": "PASSWORD (par défaut) ou NONE pour un cluster sans authentification.",
  "trino.TRINO_HTTP_SCHEME": "https (par défaut) ou http.",
  "trino.TRINO_CATALOG": "Catalogue par défaut.",
  "trino.TRINO_SCHEMA": "Schéma par défaut.",
  "timescaledb.TIMESCALEDB_HOST": "Hôte joignable depuis Internet.",
  "timescaledb.TIMESCALEDB_DATABASE": "Nom de la base.",
  "timescaledb.TIMESCALEDB_USER": "Nom d’utilisateur.",
  "timescaledb.TIMESCALEDB_PASSWORD": "Mot de passe.",
  "timescaledb.TIMESCALEDB_PORT": "Port (5432 par défaut).",
  "moodle.MOODLE_URL":
    "URL du service web, ex. https://moodle.example.com/webservice/rest/server.php.",
  "moodle.MOODLE_TOKEN": "Jeton du service web (Préférences → Clés de sécurité).",
  "hasura.HASURA_GRAPHQL_ENDPOINT":
    "Point d’accès GraphQL, ex. https://example.hasura.app/v1/graphql.",
  "hasura.HASURA_ADMIN_SECRET": "Secret admin (x-hasura-admin-secret).",
  "pocketbase.POCKETBASE_URL": "URL de PocketBase, ex. https://pb.example.com.",
  "pocketbase.POCKETBASE_ADMIN_EMAIL": "E-mail du superutilisateur.",
  "pocketbase.POCKETBASE_ADMIN_PASSWORD": "Mot de passe du superutilisateur.",
  "pocketbase.POCKETBASE_TOKEN":
    "Jeton d’authentification, à la place de l’e-mail et du mot de passe.",
  "strapi.STRAPI_URL": "URL de Strapi, ex. https://cms.example.com.",
  "strapi.STRAPI_API_TOKEN": "Jeton API (Settings → API Tokens).",
  "deepseek.DEEPSEEK_API_KEY": "Clé API sur platform.deepseek.com.",
  "redmine.REDMINE_URL": "URL de votre Redmine, ex. https://redmine.example.com.",
  "redmine.REDMINE_API_KEY": "Clé API (Mon compte → Clé d’accès API).",
  "codecov.CODECOV_API_KEY": "Clé API (Settings → Access → Generate token).",
  "codecov.CODECOV_GIT_URL": "URL du dépôt, ex. https://github.com/owner/repo.",
  "x-twitter.API_KEY": "Clé API (portail développeur → votre app → Keys and tokens).",
  "x-twitter.API_SECRET_KEY": "Secret de la clé API.",
  "x-twitter.ACCESS_TOKEN": "Jeton d’accès, avec droits de lecture et d’écriture.",
  "x-twitter.ACCESS_TOKEN_SECRET": "Secret du jeton d’accès.",
  "forgejo.FORGEJO_URL": "URL de l’instance, ex. https://codeberg.org.",
  "forgejo.FORGEJO_TOKEN": "Jeton d’accès (Paramètres → Applications → Générer un jeton).",
  "producthunt.PRODUCTHUNT_ACCESS_TOKEN":
    "Jeton développeur (API dashboard → votre app → Developer token).",
  "better-stack.BETTERSTACK_API_TOKEN": "Jeton API Telemetry (Integrations → API tokens).",
  "better-stack.BETTERSTACK_CLICKHOUSE_USERNAME":
    "Nom d’utilisateur ClickHouse (Logs → Dashboards → Connect remotely).",
  "better-stack.BETTERSTACK_CLICKHOUSE_PASSWORD": "Mot de passe ClickHouse.",
  "better-stack.BETTERSTACK_CLICKHOUSE_QUERY_ENDPOINT":
    "Point d’accès ClickHouse (Logs → Dashboards → Connect remotely).",
  "square.ACCESS_TOKEN": "Jeton d’accès (Developer Console → votre app → Credentials).",
  "square.SANDBOX": "true pour utiliser le bac à sable Square.",
  "square.DISALLOW_WRITES": "true (par défaut) ou false pour autoriser les modifications.",
  "make.MAKE_API_KEY": "Clé API (Profil → API access), avec scenarios:read et scenarios:run.",
  "make.MAKE_ZONE": "Votre zone, ex. eu1.make.com ou us1.make.com.",
  "make.MAKE_TEAM": "ID d’équipe (dans l’URL de la page Équipe).",
  "zulip.ZULIP_REALM": "URL de votre Zulip, ex. https://example.zulipchat.com.",
  "zulip.ZULIP_EMAIL": "E-mail du bot ou de l’utilisateur.",
  "zulip.ZULIP_API_KEY": "Clé API (Paramètres → Compte et confidentialité, ou réglages du bot).",
  "terraform-registry.TFC_TOKEN":
    "Jeton HCP Terraform, seulement pour les outils d’espaces de travail et d’exécutions.",
  "sonarqube.SONARQUBE_URL":
    "URL du serveur, ex. https://sonarcloud.io ou https://sonar.example.com.",
  "sonarqube.SONARQUBE_TOKEN": "Jeton utilisateur (My Account → Security).",
  "sonarqube.SONARQUBE_ORGANIZATION": "Clé de l’organisation, pour SonarCloud.",
  "gemini.GEMINI_API_KEY": "Clé API sur aistudio.google.com.",
  "gemini.GEMINI_DEFAULT_MODEL": "Modèle par défaut, ex. gemini-2.5-flash.",
  "lemon-squeezy.LEMONSQUEEZY_API_KEY": "Clé API (Settings → API).",
  "databricks.DATABRICKS_HOST":
    "URL de l’espace de travail, ex. https://adb-123.azuredatabricks.net.",
  "databricks.DATABRICKS_TOKEN": "Jeton d’accès personnel (Settings → Developer → Access tokens).",
  "databricks.DATABRICKS_WAREHOUSE_ID": "ID de l’entrepôt SQL, pour les requêtes SQL.",
  "lastfm.LASTFM_API_KEY": "Clé API gratuite sur last.fm/api/account/create.",
  "pi-hole.PIHOLE_URL": "URL de Pi-hole joignable depuis Internet, ex. https://pihole.example.com.",
  "pi-hole.PIHOLE_PASSWORD": "Mot de passe d’application (Settings → Web interface / API).",
  "opnsense.OPNSENSE_URL": "URL d’OPNsense joignable depuis Internet, ex. https://fw.example.com.",
  "opnsense.OPNSENSE_API_KEY": "Clé API (System → Access → Users → API keys).",
  "opnsense.OPNSENSE_API_SECRET": "Secret API.",
  "opnsense.OPNSENSE_VERIFY_SSL": "false pour un certificat auto-signé.",
  "giphy.GIPHY_API_KEY": "Clé API gratuite sur developers.giphy.com.",
  "cal-com.CAL_API_KEY": "Clé API (Settings → Developer → API keys).",
  "myanimelist.MAL_CLIENT_ID": "Client ID (Compte → API → Create ID).",
  "myanimelist.MAL_CLIENT_SECRET": "Secret du client, pour vos listes.",
  "myanimelist.MAL_REFRESH_TOKEN": "Jeton de rafraîchissement, pour vos listes.",
  "typeform.TYPEFORM_ACCESS_TOKEN":
    "Jeton d’accès personnel (Compte → Vos réglages → Personal tokens).",
  "uptime-kuma.KUMA_URL":
    "URL d’Uptime Kuma joignable depuis Internet, ex. https://status.example.com.",
  "uptime-kuma.KUMA_USERNAME": "Nom d’utilisateur.",
  "uptime-kuma.KUMA_PASSWORD": "Mot de passe.",
  "mixpanel.MIXPANEL_API_SECRET": "Secret API du projet (Paramètres du projet).",
  "mixpanel.MIXPANEL_PROJECT_ID": "ID du projet.",
  "pixabay.PIXABAY_API_KEY": "Clé API gratuite sur pixabay.com/api/docs.",
  "flightaware.AEROAPI_API_KEY": "Clé AeroAPI (flightaware.com/aeroapi → Portal → API keys).",
  "koyeb.KOYEB_TOKEN": "Jeton API (Settings → API).",
  "wallabag.WALLABAG_BASE_URL": "URL de votre wallabag, ex. https://app.wallabag.it.",
  "wallabag.WALLABAG_CLIENT_ID": "ID du client API (Gestion des clients API).",
  "wallabag.WALLABAG_CLIENT_SECRET": "Secret du client API.",
  "wallabag.WALLABAG_USERNAME": "Nom d’utilisateur.",
  "wallabag.WALLABAG_PASSWORD": "Mot de passe.",
  "stack-overflow.STACK_EXCHANGE_API_KEY":
    "Clé gratuite sur stackapps.com, pour une limite de requêtes plus haute.",
  "pubmed.PUBMED_API_KEY": "Clé API NCBI (compte NCBI → API Key Management).",
  "pubmed.PUBMED_EMAIL": "Votre e-mail, comme le demande le NCBI.",
  "mendeley.MENDELEY_CLIENT_ID": "ID de l’application (dev.mendeley.com → My Apps).",
  "mendeley.MENDELEY_CLIENT_SECRET": "Secret de l’application.",
  "mendeley.MENDELEY_REFRESH_TOKEN":
    "Jeton de rafraîchissement, obtenu une fois avec mendeley-auth.",
  "malt.MALT_API_TOKEN": "Jeton API (Mon compte → Clés API).",
  "malt.MALT_ALLOW_WRITES": "Mettre true pour autoriser les modifications.",
  "malt.MALT_TOOLSETS":
    "Liste séparée par des virgules parmi invoices, payments, fee-invoices, scim, ou all. Par défaut : invoices,payments,fee-invoices.",
  "dropbox.DROPBOX_APP_KEY": "Clé de l’application (dropbox.com/developers → App Console).",
  "dropbox.DROPBOX_APP_SECRET": "Secret de l’application.",
  "dropbox.DROPBOX_REFRESH_TOKEN":
    "Jeton de rafraîchissement pour votre compte (accès hors ligne).",
  "airbyte.AIRBYTE_API_URL":
    "URL de l’API, ex. https://api.airbyte.com/v1 ou https://airbyte.example.com/api/public/v1.",
  "airbyte.AIRBYTE_CLIENT_ID": "ID client de l’application (Settings → Applications).",
  "airbyte.AIRBYTE_CLIENT_SECRET": "Secret client de l’application.",
  "wise.WISE_API_TOKEN":
    "Jeton API personnel (Paramètres → Jetons API) ; un jeton en lecture seule suffit.",
  "wise.WRITES_ENABLED":
    "false (par défaut) ou true pour préparer devis, bénéficiaires et virements.",
  "pinboard.PINBOARD_TOKEN":
    "Jeton API, sous la forme utilisateur:JETON (pinboard.in/settings/password).",
  "gerrit.GERRIT_URL": "URL de Gerrit, ex. https://gerrit.example.com.",
  "gerrit.GERRIT_USER": "Identifiant.",
  "gerrit.GERRIT_TOKEN": "Mot de passe HTTP (Settings → HTTP Credentials).",
  "gerrit.GERRIT_ALLOW_WRITE": "Mettre true pour autoriser revues, votes et autres modifications.",
  "audiobookshelf.AUDIOBOOKSHELF_URL": "URL de votre Audiobookshelf, ex. https://abs.example.com.",
  "audiobookshelf.AUDIOBOOKSHELF_TOKEN": "Jeton API (Settings → Users → votre utilisateur).",
  "audiobookshelf.AUDIOBOOKSHELF_TOOLSETS":
    "Liste de jeux d’outils séparés par des virgules ; par défaut libraries,items,playback.",
  "caddy.CADDY_ADMIN_URL":
    "URL de l’API d’administration, ex. https://caddy-admin.example.com (Caddy écoute sur localhost:2019 par défaut).",
  "caddy.CADDY_API_TOKEN": "Jeton Bearer, si votre point d’administration en demande un.",
  "codacy.CODACY_ACCOUNT_TOKEN": "Jeton API du compte (My account → Access management).",
  "unsplash.UNSPLASH_ACCESS_KEY": "Clé d’accès (unsplash.com/oauth/applications).",
  "unsplash.UNSPLASH_APP_NAME": "Nom de votre application, utilisé dans les liens d’attribution.",
  "mainwp.MAINWP_URL": "URL du tableau de bord MainWP, ex. https://dashboard.example.com.",
  "mainwp.MAINWP_USER": "Nom d’utilisateur WordPress.",
  "mainwp.MAINWP_APP_PASSWORD": "Mot de passe d’application (Comptes → Profil).",
  "mainwp.MAINWP_SAFE_MODE": "true (par défaut) ou false pour autoriser les actions destructrices.",
  "onlyoffice-docspace.DOCSPACE_BASE_URL": "URL de DocSpace, ex. https://example.onlyoffice.com.",
  "onlyoffice-docspace.DOCSPACE_API_KEY": "Clé API (Outils de développement → Clés API).",
  "kibana.KIBANA_URL": "URL de Kibana, ex. https://kibana.example.com.",
  "kibana.KIBANA_API_KEY":
    "Clé API (Stack Management → API keys). Ses droits fixent ce que le serveur peut modifier.",
  "kibana.KIBANA_DEFAULT_SPACE": "Espace par défaut.",
  "appsignal.APPSIGNAL_API_KEY": "Clé API personnelle (Account settings → API).",
  "appsignal.APPSIGNAL_APP_ID": "ID de l’application, visible dans son URL sur AppSignal.",
  "pagespeed-insights.GOOGLE_API_KEY":
    "Clé API Google Cloud avec l’API PageSpeed Insights activée.",
  "cratedb.CRATEDB_CLUSTER_URL":
    "URL du cluster avec identifiants, ex. https://utilisateur:motdepasse@example.cratedb.net:4200.",
  "ghostfolio.GHOSTFOLIO_URL": "URL de Ghostfolio, ex. https://ghostfol.io.",
  "ghostfolio.GHOSTFOLIO_TOKEN": "Votre jeton de sécurité.",
  "ghostfolio.READ_ONLY_MODE": "true (par défaut) ou false pour autoriser les modifications.",
  "greptimedb.GREPTIMEDB_HOST": "Nom d’hôte.",
  "greptimedb.GREPTIMEDB_PORT": "Port du protocole MySQL (4002 par défaut).",
  "greptimedb.GREPTIMEDB_HTTP_PORT": "Port de l’API HTTP (4000 par défaut).",
  "greptimedb.GREPTIMEDB_USER": "Nom d’utilisateur.",
  "greptimedb.GREPTIMEDB_PASSWORD": "Mot de passe.",
  "greptimedb.GREPTIMEDB_DATABASE": "Base de données (public par défaut).",
  "limesurvey.LIMESURVEY_URL":
    "URL RemoteControl, ex. https://enquete.example.com/index.php/admin/remotecontrol.",
  "limesurvey.LIMESURVEY_USERNAME": "Nom d’utilisateur.",
  "limesurvey.LIMESURVEY_PASSWORD": "Mot de passe.",
  "mastodon.MASTODON_INSTANCE": "URL de l’instance, ex. https://mastodon.social.",
  "mastodon.MASTODON_ACCESS_TOKEN":
    "Jeton d’accès (Préférences → Développement → votre application).",
  "mastodon.READ_ONLY": "true (par défaut) ou false pour autoriser publications et modifications.",
  "nextcloud.NEXTCLOUD_HOST": "URL de Nextcloud, ex. https://cloud.example.com.",
  "nextcloud.NEXTCLOUD_USERNAME": "Nom d’utilisateur.",
  "nextcloud.NEXTCLOUD_PASSWORD": "Mot de passe d’application (Paramètres → Sécurité).",
  "porkbun.PORKBUN_API_KEY":
    "Clé API (porkbun.com/account/api) ; activez l’accès API pour chaque domaine.",
  "porkbun.PORKBUN_SECRET_KEY": "Clé secrète.",
  "porkbun.PORKBUN_GET_MUDDY": "Mettre true pour autoriser les modifications.",
  "scaleway.SCW_ACCESS_KEY": "Clé d’accès (IAM → Clés API).",
  "scaleway.SCW_SECRET_KEY": "Clé secrète.",
  "scaleway.SCW_DEFAULT_PROJECT_ID": "ID du projet.",
  "scaleway.SCW_DEFAULT_REGION": "Région, ex. fr-par.",
  "scaleway.SCW_ENABLED_PRODUCTS":
    "Liste de produits séparés par des virgules ; par défaut instance,k8s,rdb,object_storage,container,domain,billing.",
  "scaleway.SCW_ENABLE_DELETE":
    "Mettre true pour autoriser les suppressions, uniquement des ressources créées par ce serveur.",
  "migadu.MIGADU_EMAIL": "E-mail du compte d’administration.",
  "migadu.MIGADU_API_KEY": "Clé API (admin.migadu.com → My Account → API Keys).",
  "migadu.MIGADU_DOMAIN": "Domaine par défaut.",
  "orcid.ORCID_CLIENT_ID": "ID client de l’API publique (orcid.org/developer-tools).",
  "orcid.ORCID_CLIENT_SECRET": "Secret client de l’API publique.",
  "changedetection.CHANGEDETECTION_BASE_URL":
    "URL de changedetection.io, ex. https://veille.example.com.",
  "changedetection.CHANGEDETECTION_API_KEY": "Clé API (Settings → API).",
  "vuetify.VUETIFY_API_KEY":
    "Clé API Vuetify, seulement pour gérer vos propres bins et playgrounds.",
  "chakra-ui.CHAKRA_PRO_API_KEY": "Clé Chakra UI Pro, seulement pour les modèles Pro.",
  "shadcn-ui.GITHUB_PERSONAL_ACCESS_TOKEN": "Jeton GitHub, sans aucune permission.",
  "tailscale.TAILSCALE_API_KEY": "Jeton d’accès API (Settings → Keys).",
  "tailscale.TAILSCALE_READONLY": "1 (par défaut), ou 0 pour autoriser les modifications.",
  "tailscale.TAILSCALE_PROFILE": "Jeu d’outils : minimal, core (par défaut) ou full.",
  "google-tag-manager.GOOGLE_SERVICE_ACCOUNT_KEY":
    "Contenu de la clé JSON du compte de service. Ses droits GTM fixent ce que le serveur peut modifier.",
  "testrail.TESTRAIL_INSTANCE_URL": "URL de TestRail, ex. https://example.testrail.io.",
  "testrail.TESTRAIL_USERNAME": "E-mail du compte.",
  "testrail.TESTRAIL_API_KEY": "Clé API (My Settings → API Keys).",
  "testrail.TESTRAIL_ALLOW_WRITE_OPERATIONS":
    "true (par défaut) ou false pour un accès en lecture seule.",
  "testrail.TESTRAIL_ALLOW_DELETE_OPERATIONS": "Mettre true pour autoriser les suppressions.",
  "hashnode.HASHNODE_API_TOKEN": "Jeton d’accès personnel (Settings → Developer).",
  "sumo-logic.SUMOLOGIC_ACCESS_ID": "Identifiant d’accès (Preferences → My Access Keys).",
  "sumo-logic.SUMOLOGIC_ACCESS_KEY": "Clé d’accès. Son rôle fixe ce que le serveur peut modifier.",
  "sumo-logic.SUMOLOGIC_ENDPOINT":
    "Point d’accès API de votre région, ex. https://api.eu.sumologic.com.",
  "codemagic.CODEMAGIC_API_KEY": "Jeton API (User settings → Integrations → Codemagic API).",
  "codemagic.CODEMAGIC_DEFAULT_APP_ID": "ID de l’application par défaut.",
  "pythonanywhere.PYTHONANYWHERE_USERNAME": "Nom d’utilisateur.",
  "pythonanywhere.API_TOKEN": "Jeton API (Account → API token).",
  "pythonanywhere.PYTHONANYWHERE_SITE": "eu.pythonanywhere.com pour un compte européen.",
  "roboflow.ROBOFLOW_API_KEY": "Clé API privée (Settings → API Keys).",
  "roboflow.ROBOFLOW_WORKSPACE": "Espace de travail par défaut.",
  "roboflow.ROBOFLOW_MCP_MODE":
    "readonly (par défaut) bloque suppressions et remplacements ; curate ou full les autorisent.",
  "srg-ssr.SRGSSR_CONSUMER_KEY": "Consumer key (developer.srgssr.ch).",
  "srg-ssr.SRGSSR_CONSUMER_SECRET": "Consumer secret.",
  "favro.FAVRO_EMAIL": "E-mail du compte.",
  "favro.FAVRO_API_TOKEN": "Jeton API (Mon profil → API Tokens).",
  "transmission.TRANSMISSION_URL": "URL de Transmission, ex. https://transmission.example.com.",
  "transmission.TRANSMISSION_USER": "Nom d’utilisateur.",
  "transmission.TRANSMISSION_PASS": "Mot de passe.",
  "simplenote.SIMPLENOTE_EMAIL": "E-mail du compte.",
  "simplenote.SIMPLENOTE_PASSWORD": "Mot de passe.",
  "simplenote.SIMPLENOTE_WRITE_MODE": "Mettre true pour autoriser l’écriture.",
  "nginx-proxy-manager.NPM_URL": "URL d’administration, ex. https://npm.example.com.",
  "nginx-proxy-manager.NPM_EMAIL": "E-mail du compte.",
  "nginx-proxy-manager.NPM_PASSWORD": "Mot de passe.",
  "nginx-proxy-manager.NPM_READ_ONLY":
    "true (par défaut) ou false pour autoriser les modifications.",
  "hevy.HEVY_API_KEY": "Clé API (hevy.com/settings?developer).",
  "curseforge.CURSEFORGE_API_KEY": "Clé API (console.curseforge.com).",
  "grocy.GROCY_URL": "URL de Grocy, ex. https://grocy.example.com.",
  "grocy.GROCY_KEY": "Clé API (Settings → Manage API keys).",
  "qualys.QUALYS_USERNAME": "Nom d’utilisateur API.",
  "qualys.QUALYS_PASSWORD": "Mot de passe.",
  "qualys.QUALYS_POD": "Votre plateforme, ex. US2, EU1 ou EU2.",
  "mikrotik.MIKROTIK_HOST": "Adresse du routeur.",
  "mikrotik.MIKROTIK_USERNAME":
    "Utilisateur RouterOS avec la policy api. Un groupe en lecture seule empêche toute modification.",
  "mikrotik.MIKROTIK_PASSWORD": "Mot de passe.",
  "mikrotik.MIKROTIK_PORT": "Port de l’API, 8729 par défaut (TLS).",
  "mikrotik.MIKROTIK_TLS_FINGERPRINT": "SHA-256 du certificat du routeur, pour l’épingler.",
  "temporal.TEMPORAL_HOST": "Adresse et port, ex. temporal.example.com:7233.",
  "temporal.TEMPORAL_NAMESPACE": "Namespace, default si vide.",
  "temporal.TEMPORAL_API_KEY": "Clé API Temporal Cloud.",
  "temporal.TEMPORAL_TLS_ENABLED": "true pour une connexion TLS.",
  "siyuan.SIYUAN_API_URL": "URL de SiYuan, ex. https://siyuan.example.com.",
  "siyuan.SIYUAN_API_TOKEN": "Jeton API (Settings → About).",
  "teamspeak.TEAMSPEAK_HOST": "Adresse du serveur.",
  "teamspeak.TEAMSPEAK_USER": "Utilisateur ServerQuery.",
  "teamspeak.TEAMSPEAK_PASSWORD": "Mot de passe ServerQuery.",
  "teamspeak.TEAMSPEAK_PORT": "Port ServerQuery, 10011 par défaut.",
  "teamspeak.TEAMSPEAK_SERVER_ID": "ID du serveur virtuel, 1 par défaut.",
  "matrix.MATRIX_HOMESERVER": "URL du homeserver, ex. https://matrix.org.",
  "matrix.MATRIX_USER": "Identifiant complet, ex. @bot:matrix.org.",
  "matrix.MATRIX_ACCESS_TOKEN": "Jeton d’accès.",
  "mqtt.MQTT_HOST": "Adresse du broker.",
  "mqtt.MQTT_PORT": "Port, 1883 par défaut.",
  "mqtt.MQTT_USERNAME": "Nom d’utilisateur.",
  "mqtt.MQTT_PASSWORD": "Mot de passe.",
  "valorant.HENRIK_API_KEY": "Clé API HenrikDev.",
  "valorant.VALORANT_REGION": "na (par défaut), eu, ap, kr, latam ou br.",
  "scopus.SCOPUS_API_KEY": "Clé API (dev.elsevier.com).",
  "scopus.SCOPUS_INST_TOKEN":
    "Jeton d’établissement, pour un accès complet hors du réseau de votre établissement.",
  "duplicati.DUPLICATI_URL": "URL de Duplicati, ex. https://duplicati.example.com.",
  "duplicati.DUPLICATI_PASSWORD": "Mot de passe de l’interface web.",
  "duplicati.DUPLICATI_READONLY": "true (par défaut) ou false pour autoriser les modifications.",
  "hostinger.HOSTINGER_API_TOKEN": "Jeton API (hPanel → Compte → API).",
  "faceit.FACEIT_API_KEY": "Clé API côté serveur (developers.faceit.com).",
  "tangled.TANGLED_HANDLE": "Identifiant, ex. nom.bsky.social.",
  "tangled.TANGLED_PASSWORD": "Mot de passe d’application.",
  "keenetic.KEENETIC_HOST": "Adresse du routeur.",
  "keenetic.KEENETIC_USER": "Nom d’utilisateur, admin par défaut.",
  "keenetic.KEENETIC_PASS": "Mot de passe.",
  "keenetic.KEENETIC_SAFE_MODE": "true (par défaut) ou false pour autoriser les modifications.",
  "kiwix.KIWIX_BASE_URL": "URL de Kiwix, ex. https://kiwix.example.com.",
  "openwrt.OPENWRT_HOST": "URL du routeur, ex. https://routeur.example.com.",
  "openwrt.OPENWRT_USERNAME": "Nom d’utilisateur, root par défaut.",
  "openwrt.OPENWRT_PASSWORD": "Mot de passe.",
  "asana.ASANA_ACCESS_TOKEN": "Jeton d’accès personnel, depuis app.asana.com/0/my-apps.",
  "asana.READ_ONLY_MODE": "Mettez true pour désactiver tous les outils qui modifient Asana.",
  "posthog.POSTHOG_BASE_URL":
    "URL PostHog : https://eu.posthog.com, https://us.posthog.com ou la vôtre.",
  "posthog.POSTHOG_API_KEY": "Clé API personnelle (phx_…), avec les seules permissions utiles.",
  "posthog.POSTHOG_PROJECT_ID": "ID du projet, 1 par défaut. À renseigner sur PostHog Cloud.",
  "railway.RAILWAY_API_TOKEN":
    "Jeton API. Préférez un jeton d’espace de travail à un jeton de compte.",
  "leetcode.LEETCODE_SITE": "global (par défaut) pour leetcode.com, ou cn pour leetcode.cn.",
  "zoom.ZOOM_ACCOUNT_ID": "ID de compte de l’app OAuth Server-to-Server.",
  "zoom.ZOOM_CLIENT_ID": "Client ID de l’app.",
  "zoom.ZOOM_CLIENT_SECRET": "Client secret de l’app.",
  "zoom.ZOOM_MODE":
    "readonly (par défaut), ou readwrite pour gérer les réunions et envoyer des messages.",
  "ticktick.TICKTICK_ACCESS_TOKEN":
    "Jeton d’accès d’une app créée sur developer.ticktick.com. À obtenir sur votre ordinateur avec : npx @oceanchen/ticktick-mcp auth.",
  "ticktick.TICKTICK_BASE_URL": "Uniquement pour Dida365 : https://api.dida365.com/open/v1.",
  "phabricator.PHABRICATOR_URL": "URL du serveur, ex. https://phabricator.example.com.",
  "phabricator.PHABRICATOR_API_TOKEN": "Jeton API Conduit, depuis les réglages.",
  "modrinth.MODRINTH_TOKEN":
    "Jeton d’accès personnel, facultatif. Avec des droits d’écriture, il peut créer et modifier des projets.",
  "osu.OSU_CLIENT_ID":
    "Client ID de votre app OAuth, un nombre, depuis osu.ppy.sh/home/account/edit.",
  "osu.OSU_CLIENT_SECRET": "Client secret de l’app.",
  "splunk.SPLUNK_HOST": "Nom d’hôte seul, ex. splunk.example.com.",
  "splunk.SPLUNK_PORT": "Port de gestion, 8089 par défaut.",
  "splunk.SPLUNK_TOKEN": "Jeton d’authentification. À défaut, un identifiant et un mot de passe.",
  "splunk.SPLUNK_USERNAME": "Identifiant, si vous n’avez pas de jeton.",
  "splunk.SPLUNK_PASSWORD": "Mot de passe, si vous n’avez pas de jeton.",
  "coinmarketcap.COINMARKETCAP_API_KEY": "Clé API, depuis pro.coinmarketcap.com.",
  "godaddy.GODADDY_API_KEY": "Clé API de production, depuis developer.godaddy.com/keys.",
  "godaddy.GODADDY_API_SECRET": "Secret API.",
  "kaggle.KAGGLE_API_TOKEN": "Jeton API (KGAT_…), depuis kaggle.com/settings.",
  "hackmd.HACKMD_API_TOKEN": "Jeton API, depuis hackmd.io/settings#api.",
  "syncthing.SYNCTHING_URL":
    "URL de l’instance avec un certificat valide, ex. https://sync.example.com.",
  "syncthing.SYNCTHING_API_KEY": "Clé API, depuis Actions > Configuration > Général.",
  "syncthing.SYNCTHING_WRITE_ENABLED":
    "Mettez true pour mettre en pause, analyser, partager et modifier les dossiers.",
  "hackerone.H1_USERNAME": "Votre identifiant HackerOne.",
  "hackerone.H1_API_TOKEN": "Jeton API, depuis hackerone.com/settings/api_token.",
  "devto.DEVTO_API_KEY": "Clé API, depuis dev.to/settings/extensions.",
  "cloudflare.CLOUDFLARE_API_TOKEN":
    "Jeton API limité aux zones et droits utiles, depuis dash.cloudflare.com/profile/api-tokens.",
  "cloudflare.CLOUDFLARE_ACCOUNT_ID":
    "ID du compte, seulement si le jeton couvre plusieurs comptes.",
  "cloudflare.CLOUDFLARE_READ_ONLY": "Mettez true pour ne garder que les outils de lecture.",
  "cloudflare.CLOUDFLARE_ALLOW_DESTRUCTIVE":
    "Mettez true pour autoriser les suppressions et la purge complète du cache.",
  "brandfetch.BRANDFETCH_API_KEY": "Clé de la Brand API, depuis developers.brandfetch.com.",
  "brandfetch.BRANDFETCH_CLIENT_ID":
    "Client ID, nécessaire pour la recherche de marques et les liens de logos.",
  "buffer.BUFFER_ACCESS_TOKEN": "Jeton d’accès API, depuis developers.buffer.com.",
  "bunny.BUNNY_API_KEY": "Clé API du compte, depuis les réglages du compte.",
  "bunny.BUNNY_READONLY": "Mettez 1 pour ne garder que les outils de lecture.",
  "civicrm.CIVICRM_BASE_URL": "URL du site, ex. https://crm.example.org.",
  "civicrm.CIVICRM_CMS": "drupal, wordpress, standalone ou backdrop.",
  "civicrm.CIVICRM_API_KEY": "Clé API d’un contact CiviCRM.",
  "civicrm.CIVICRM_SITE_KEY": "Clé de site, seulement si votre site la demande.",
  "civicrm.CIVICRM_ALLOW_WRITES": "Mettez true pour autoriser la création et la modification.",
  "civicrm.CIVICRM_ALLOW_DELETES": "Mettez true pour autoriser les suppressions.",
  "civo.CIVO_API_KEY": "Clé API, depuis dashboard.civo.com/security.",
  "cloudron.CLOUDRON_BASE_URL": "URL du tableau de bord, ex. https://my.example.com.",
  "cloudron.CLOUDRON_API_TOKEN": "Jeton API, depuis votre profil Cloudron.",
  "dataiku.DATAIKU_URL": "URL DSS, ex. https://dss.example.com.",
  "dataiku.DATAIKU_API_KEY": "Clé API, avec les seuls droits utiles.",
  "dataiku.DATAIKU_PROJECT_KEY": "Clé du projet par défaut.",
  "drone.DRONE_SERVER": "URL du serveur, ex. https://drone.example.com.",
  "drone.DRONE_TOKEN": "Jeton personnel, depuis la page de compte de Drone.",
  "drone.DRONE_DEFAULT_REPO": "Dépôt par défaut, au format propriétaire/nom.",
  "gocd.GOCD_BASE_URL": "URL du serveur se terminant par /go, ex. https://gocd.example.com/go.",
  "gocd.GOCD_ACCESS_TOKEN": "Jeton d’accès personnel.",
  "gocd.GOCD_READONLY": "Mettez 1 pour retirer les outils qui agissent sur les pipelines.",
  "grav.GRAV_API_URL": "URL de l’API, ex. https://example.com/api.",
  "grav.GRAV_API_KEY": "Clé API (grav_…).",
  "grav.GRAV_MCP_CORE_TOOLS": "Groupes d’outils à charger, ex. pages,media. Tous par défaut.",
  "instatus.INSTATUS_API_KEY": "Clé API, depuis les réglages développeur d’Instatus.",
  "invoice-ninja.INVOICENINJA_BASE_URL":
    "URL de l’instance sans /api/v1, ex. https://factures.example.com.",
  "invoice-ninja.INVOICENINJA_API_TOKEN":
    "Jeton API, depuis Réglages > Gestion du compte > Intégrations.",
  "languagetool.LT_USERNAME": "E-mail de votre compte LanguageTool.",
  "languagetool.LT_API_KEY": "Clé API, depuis les réglages du compte.",
  "mercado-pago.MP_ACCESS_TOKEN": "Jeton d’accès (APP_USR-…). Commencez avec un jeton de test.",
  "mercado-pago.MP_WEBHOOK_SECRET": "Secret du webhook, pour vérifier les signatures.",
  "mercado-pago.MP_ALLOW_WRITES":
    "Mettez true pour autoriser la création de préférences de paiement.",
  "nats.NATS_URL": "URL du serveur, ex. tls://nats.example.com:4222.",
  "nats.NATS_TOKEN": "Jeton. À défaut, un identifiant et un mot de passe.",
  "nats.NATS_USER": "Identifiant, si vous n’avez pas de jeton.",
  "nats.NATS_PASS": "Mot de passe, si vous n’avez pas de jeton.",
  "personio.PERSONIO_CLIENT_ID":
    "Client ID de l’API, depuis Paramètres > Intégrations > Identifiants API.",
  "personio.PERSONIO_CLIENT_SECRET": "Client secret de l’API.",
  "personio.PERSONIO_COMPANY_ID": "ID de l’entreprise, recommandé.",
  "personio.PERSONIO_RECRUITING_TOKEN":
    "Jeton de l’API de recrutement, uniquement pour créer des candidatures.",
  "pterodactyl.PTERODACTYL_URL": "URL du panel, ex. https://panel.example.com.",
  "pterodactyl.PTERODACTYL_CLIENT_KEY": "Clé API client (ptlc_…).",
  "pterodactyl.PTERODACTYL_APP_KEY":
    "Clé API application (ptla_…), uniquement pour les outils admin.",
  "ravelry.RAVELRY_ACCESS_KEY":
    "Clé d’accès d’une app « Basic Auth (read/write) », depuis ravelry.com/pro/developer.",
  "ravelry.RAVELRY_PERSONAL_KEY": "Clé personnelle de l’app.",
  "rundeck.RUNDECK_URL": "URL du serveur, ex. https://rundeck.example.com.",
  "rundeck.RUNDECK_API_TOKEN": "Jeton API, depuis votre profil Rundeck.",
  "rundeck.RUNDECK_API_VERSION": "Version de l’API, 41 par défaut.",
  "simplelocalize.SIMPLELOCALIZE_API_KEY": "Clé API du projet.",
  "aftership.AFTERSHIP_API_KEY": "Clé API, depuis les réglages d’AfterShip.",
  "airbrake.AIRBRAKE_USER_TOKEN": "Jeton utilisateur, depuis votre profil Airbrake.",
  "airbrake.AIRBRAKE_READ_ONLY": "Mettez 1 pour bloquer toute modification.",
  "airbrake.AIRBRAKE_HOST":
    "Adresse de l’API, uniquement pour un Airbrake ou un Errbit auto-hébergé.",
  "apache-druid.DRUID_URL": "URL du routeur, ex. https://druid.example.com.",
  "apache-druid.DRUID_USERNAME": "Identifiant, si votre cluster en demande un.",
  "apache-druid.DRUID_PASSWORD": "Mot de passe, si votre cluster en demande un.",
  "buy-me-a-coffee.BMAC_TOKEN": "Jeton d’accès, depuis developers.buymeacoffee.com.",
  "campaign-monitor.CM_API_KEY": "Clé API, depuis Account settings > API keys.",
  "campaign-monitor.CM_ENABLED_CATEGORIES":
    "Groupes d’outils à charger, ex. campaigns,lists,subscribers. Tous par défaut.",
  "google-ads.GOOGLE_ADS_DEVELOPER_TOKEN":
    "Jeton développeur, depuis le Centre API d’un compte administrateur.",
  "google-ads.GOOGLE_ADS_CLIENT_ID": "Client ID OAuth, depuis Google Cloud.",
  "google-ads.GOOGLE_ADS_CLIENT_SECRET": "Client secret OAuth.",
  "google-ads.GOOGLE_ADS_REFRESH_TOKEN": "Jeton d’actualisation OAuth.",
  "google-ads.GOOGLE_ADS_READ_ONLY":
    "Mettez true pour retirer l’outil qui modifie les campagnes. Recommandé pour commencer.",
  "google-ads.GOOGLE_ADS_LOGIN_CUSTOMER_ID":
    "ID du compte administrateur, 10 chiffres sans tirets.",
  "google-ads.GOOGLE_ADS_DEFAULT_CUSTOMER_ID": "ID du compte par défaut, 10 chiffres sans tirets.",
  "hibob.HIBOB_SERVICE_USER_ID":
    "ID de l’utilisateur de service, depuis Settings > Integrations > Automation.",
  "hibob.HIBOB_SERVICE_USER_TOKEN": "Jeton de l’utilisateur de service.",
  "intercom.INTERCOM_ACCESS_TOKEN": "Jeton d’accès d’une app, depuis l’Intercom Developer Hub.",
  "noun-project.NOUN_PROJECT_API_KEY": "Clé API, depuis thenounproject.com/developers.",
  "noun-project.NOUN_PROJECT_API_SECRET": "Secret de l’API.",
  "opencritic.RAPIDAPI_KEY": "Clé RapidAPI abonnée à l’API OpenCritic.",
  "penpot.PENPOT_ACCESS_TOKEN": "Jeton d’accès, depuis votre compte Penpot.",
  "penpot.PENPOT_API_URL":
    "URL de l’API, uniquement pour un Penpot auto-hébergé. https://design.penpot.app/api par défaut.",
  "prestashop.PRESTASHOP_API_URL": "URL de la boutique, ex. https://boutique.example.com.",
  "prestashop.PRESTASHOP_API_KEY": "Clé webservice, depuis Paramètres avancés > Webservice.",
  "qiita.QIITA_ACCESS_TOKEN": "Jeton d’accès, depuis vos réglages Qiita.",
  "qiita.QIITA_ENABLED_GROUPS":
    "Groupes d’outils à charger, ex. items:read,tags:read. Tous par défaut.",
  "sonatype-nexus.NEXUS_BASE_URL": "URL du serveur, ex. https://nexus.example.com.",
  "sonatype-nexus.NEXUS_USERNAME": "Identifiant.",
  "sonatype-nexus.NEXUS_PASSWORD": "Mot de passe.",
  "sonatype-nexus.READ_ONLY_MODE": "Mettez true pour refuser toute modification.",
  "start-gg.STARTGG_TOKEN": "Jeton API, depuis les réglages développeur de start.gg.",
  "ticketmaster.TICKETMASTER_API_KEY": "Consumer key, depuis developer.ticketmaster.com.",
  "turso.TURSO_DATABASE_URL": "URL de la base, ex. libsql://ma-base-moi.turso.io.",
  "turso.TURSO_AUTH_TOKEN": "Jeton de la base. Créez-en un en lecture seule.",
  "opentelemetry.BACKEND_TYPE": "Système de traces : jaeger, tempo ou traceloop.",
  "opentelemetry.BACKEND_URL":
    "Adresse publique du système de traces, par ex. https://jaeger.example.com.",
  "opentelemetry.BACKEND_API_KEY": "Clé API, nécessaire pour Traceloop.",
  "protocols-io.PROTOCOLS_IO_CLIENT_ACCESS_TOKEN":
    "Jeton d’accès client, depuis protocols.io/developers.",
  "facebook-pages.FB_PAGE_ID": "Identifiant de votre page Facebook.",
  "facebook-pages.FB_PAGE_ACCESS_TOKEN":
    "Jeton d’accès de la page, depuis les outils développeur de Meta.",
  "facebook-pages.FB_APP_SECRET":
    "Clé secrète de l’app, si votre app Meta exige des appels signés.",
  "coze.COZE_API_TOKEN": "Jeton d’accès personnel, depuis les réglages de Coze.",
  "coze.COZE_API_BASE": "https://api.coze.com, ou https://api.coze.cn pour la plateforme chinoise.",
  "camunda.CAMUNDA_BASE_URL":
    "Adresse publique de l’API REST, par ex. https://camunda.example.com/engine-rest.",
  "camunda.CAMUNDA_USERNAME": "Nom d’utilisateur, si l’API utilise l’authentification basique.",
  "camunda.CAMUNDA_PASSWORD": "Mot de passe de cet utilisateur.",
  "camunda.CAMUNDA_TOKEN": "Jeton Bearer, à la place du nom d’utilisateur et du mot de passe.",
  "camunda.CAMUNDA_ALLOW_WRITE":
    "Mettez true pour autoriser les modifications, comme démarrer un processus ou terminer une tâche.",
  "dovetail.DOVETAIL_API_TOKEN":
    "Clé API personnelle, depuis les réglages de votre compte Dovetail.",
  "firewalla.FIREWALLA_MSP_TOKEN":
    "Jeton d’accès, depuis les réglages de votre compte Firewalla MSP.",
  "firewalla.FIREWALLA_MSP_ID": "Votre domaine MSP, par ex. votredomaine.firewalla.net.",
  "firewalla.FIREWALLA_BOX_ID":
    "Identifiant d’un boîtier Firewalla, pour ne regarder que celui-ci.",
  "firewalla.FIREWALLA_ENABLE_WRITE_TOOLS":
    "Mettez true pour autoriser les modifications des règles, alertes et listes.",
  "eraser.ERASER_API_TOKEN": "Jeton API, depuis les réglages d’Eraser.",
  "blogger.BLOGGER_API_KEY": "Clé API Google avec l’API Blogger activée.",
  "blogger.GOOGLE_CLIENT_ID": "Identifiant client OAuth, seulement pour écrire des articles.",
  "blogger.GOOGLE_CLIENT_SECRET": "Clé secrète OAuth, seulement pour écrire des articles.",
  "blogger.GOOGLE_REFRESH_TOKEN":
    "Jeton d’actualisation OAuth, seulement pour écrire des articles.",
  "untappd.UNTAPPD_CLIENT_ID": "Identifiant client de votre app API Untappd.",
  "untappd.UNTAPPD_CLIENT_SECRET": "Clé secrète de la même app.",
  "untappd.UNTAPPD_ACCESS_TOKEN": "Jeton d’accès, seulement pour le fil de vos amis.",
  "untappd.UNTAPPD_USERNAME": "Nom d’utilisateur à utiliser par défaut.",
  "semrush.SEMRUSH_API_KEY": "Clé API, depuis la page d’abonnement de Semrush.",
  "checkmarx.CHECKMARX_API_KEY": "Clé API, depuis la page de gestion des accès de Checkmarx One.",
  "checkmarx.CHECKMARX_TENANT": "Nom de votre tenant.",
  "checkmarx.CHECKMARX_BASE_URL": "Adresse de l’API, si vous n’êtes pas dans la région US.",
  "checkmarx.CHECKMARX_IAM_URL": "Adresse de connexion de la même région.",
  "freelancer.FREELANCER_OAUTH_TOKEN":
    "Jeton d’accès personnel, depuis la page développeur de Freelancer.com.",
  "fish-audio.FISH_API_KEY": "Clé API, depuis votre compte Fish Audio.",
  "fish-audio.FISH_REFERENCE_ID": "Identifiant de la voix à utiliser par défaut.",
  "fish-audio.FISH_MODEL_ID": "Modèle de voix, par ex. s1.",
  "gravatar.GRAVATAR_API_KEY":
    "Clé API, pour des limites plus hautes et des profils plus complets.",
  "google-forms.GOOGLE_CLIENT_ID": "Identifiant client OAuth, depuis la console Google Cloud.",
  "google-forms.GOOGLE_CLIENT_SECRET": "Clé secrète OAuth.",
  "google-forms.GOOGLE_REFRESH_TOKEN": "Jeton d’actualisation OAuth de votre compte Google.",
  "google-classroom.GOOGLE_CLIENT_ID": "Identifiant client OAuth, depuis la console Google Cloud.",
  "google-classroom.GOOGLE_CLIENT_SECRET": "Clé secrète OAuth.",
  "google-classroom.GOOGLE_REFRESH_TOKEN": "Jeton d’actualisation OAuth de votre compte Google.",
  "google-jules.JULES_API_KEY": "Clé API, depuis les réglages de Jules.",
  "honeybadger.HONEYBADGER_API_KEY":
    "Jeton personnel, depuis les réglages utilisateur de Honeybadger.",
  "honeybadger.HONEYBADGER_PROJECT_ID": "Identifiant du projet à utiliser par défaut.",
  "langflow.LANGFLOW_BASE_URL":
    "Adresse publique de votre Langflow, par ex. https://langflow.example.com.",
  "langflow.LANGFLOW_API_KEY": "Clé API, depuis les réglages de Langflow.",
  "medusa.MEDUSA_BACKEND_URL":
    "Adresse publique de votre serveur Medusa, par ex. https://api.example.com.",
  "medusa.MEDUSA_API_KEY": "Clé API secrète, depuis l’administration de Medusa.",
  "medusa.MEDUSA_READ_ONLY": "Mettez true pour n’autoriser que la lecture.",
  "postiz.POSTIZ_URL": "Adresse publique de votre Postiz, par ex. https://postiz.example.com.",
  "postiz.POSTIZ_API_KEY": "Clé API, depuis les réglages de Postiz.",
  "postiz.POSTIZ_ENABLE_WRITE":
    "Mettez true pour autoriser la création et la modification de posts.",
  "postiz.POSTIZ_ENABLE_DELETE":
    "Mettez true, avec l’écriture activée, pour autoriser la suppression de posts.",
  "rakuten.RAKUTEN_APP_ID": "Identifiant d’application, depuis Rakuten Web Service.",
  "rakuten.RAKUTEN_ACCESS_KEY": "Clé d’accès de la même app, commençant par pk_.",
  "rakuten.RAKUTEN_AFFILIATE_ID": "Identifiant d’affiliation à ajouter aux liens.",
  "openstreetmap.OSM_ACCESS_TOKEN": "Jeton d’accès OAuth 2, seulement pour modifier la carte.",
  "sketchfab.SKETCHFAB_API_KEY":
    "Jeton API, depuis les réglages de mot de passe et d’API de Sketchfab.",
  "snowflake.SNOWFLAKE_ACCOUNT": "Identifiant de compte, par ex. monorg-moncompte.",
  "snowflake.SNOWFLAKE_USERNAME": "Nom d’utilisateur.",
  "snowflake.SNOWFLAKE_PASSWORD": "Mot de passe de cet utilisateur.",
  "snowflake.SNOWFLAKE_AUTHENTICATOR":
    "Saisissez snowflake pour vous connecter avec le mot de passe.",
  "snowflake.SNOWFLAKE_READONLY":
    "Mettez true pour bloquer les requêtes INSERT, UPDATE, DELETE et similaires.",
  "snowflake.SNOWFLAKE_WAREHOUSE": "Entrepôt à utiliser.",
  "snowflake.SNOWFLAKE_ROLE":
    "Rôle à utiliser. Choisissez-en un limité à la lecture si vous ne voulez aucune modification.",
  "squarespace.SQUARESPACE_API_KEY":
    "Clé API, depuis les outils développeur de votre site Squarespace.",
  "squarespace.SQUARESPACE_MCP_READ_ONLY": "Mettez false pour autoriser les modifications.",
  "threads.THREADS_ACCESS_TOKEN": "Jeton d’accès longue durée, depuis votre app Meta.",
  "threads.THREADS_USER_ID": "Identifiant numérique, si ce n’est pas le compte du jeton.",
  "trakt.MCP_TRAKT_CLIENT_ID": "Identifiant client de votre app API Trakt.",
  "trakt.MCP_TRAKT_ACCESS_TOKEN": "Jeton d’accès de votre compte Trakt.",
  "ultralytics.ULTRALYTICS_API_KEY":
    "Clé API, commençant par ul_, depuis les réglages d’Ultralytics.",
  "activitypub.ACTIVITYPUB_DEFAULT_INSTANCE": "Votre instance, par ex. mastodon.social.",
  "activitypub.ACTIVITYPUB_DEFAULT_TOKEN":
    "Jeton d’accès de votre compte, seulement pour agir en votre nom.",
  "activitypub.ACTIVITYPUB_ENABLE_WRITES":
    "Mettez true pour autoriser à publier, répondre, suivre et supprimer.",
  "etsy.ETSY_KEYSTRING": "Clé API (keystring) de votre app Etsy.",
  "etsy.ETSY_SHARED_SECRET": "Secret partagé de la même app.",
  "google-tasks.GOOGLE_CLIENT_ID": "Identifiant client OAuth, depuis la console Google Cloud.",
  "google-tasks.GOOGLE_CLIENT_SECRET": "Clé secrète OAuth.",
  "google-tasks.GOOGLE_REFRESH_TOKEN": "Jeton d’actualisation OAuth de votre compte Google.",
  "google-chat.GOOGLE_CHAT_CREDENTIALS_JSON":
    "Contenu complet de la clé JSON du compte de service.",
  "google-chat.GOOGLE_CHAT_USER_EMAIL":
    "E-mail de l’utilisateur au nom duquel agir, avec la délégation au niveau du domaine.",
  "viber.VIBER_AUTH_TOKEN": "Jeton du bot, depuis l’administration Viber.",
  "viber.VIBER_SENDER_NAME": "Nom affiché comme expéditeur.",
  "vtex.VTEX_ACCOUNT_NAME": "Nom du compte, par ex. maboutique.",
  "vtex.VTEX_API_KEY": "Clé d’application, depuis l’administration VTEX.",
  "vtex.VTEX_API_TOKEN": "Jeton d’application associé à la clé.",
  "vtex.VTEX_ENVIRONMENT": "En général vtexcommercestable.",
  "salla.SALLA_ACCESS_TOKEN": "Jeton d’accès de votre app Salla.",
  "brex.BREX_API_KEY": "Jeton utilisateur, depuis les réglages développeur de Brex.",
  "snapchat-ads.SNAPCHAT_AD_ACCOUNT_ID": "Identifiant du compte publicitaire.",
  "snapchat-ads.SNAPCHAT_APP_ID":
    "Identifiant de l’app, pour une connexion qui se renouvelle seule.",
  "snapchat-ads.SNAPCHAT_APP_SECRET": "Secret de l’app, avec l’identifiant.",
  "snapchat-ads.SNAPCHAT_REFRESH_TOKEN": "Jeton d’actualisation, avec l’identifiant et le secret.",
  "snapchat-ads.SNAPCHAT_ACCESS_TOKEN":
    "Jeton d’accès, si vous n’utilisez pas les trois champs précédents. Il expire vite.",
  "snapchat-ads.SNAPCHAT_ORG_ID":
    "Identifiant de l’organisation, pour lister ses comptes publicitaires.",
  "ifood.IFOOD_CLIENT_ID": "Identifiant client, depuis le portail développeur iFood.",
  "ifood.IFOOD_CLIENT_SECRET": "Secret client de la même app.",
  "gmail.GMAIL_MCP_CLIENT_ID": "Identifiant client OAuth, depuis la console Google Cloud.",
  "gmail.GMAIL_MCP_CLIENT_SECRET": "Clé secrète OAuth.",
  "gmail.GMAIL_MCP_REFRESH_TOKEN":
    "Jeton d’actualisation OAuth avec accès à Gmail. Il expire après 7 jours tant que votre app Google est en mode test.",
  "gmail.GMAIL_MCP_ALLOW_SEND": "Mettez true pour autoriser l’envoi d’e-mails.",
  "google-drive.GDRIVE_MCP_CLIENT_ID": "Identifiant client OAuth, depuis la console Google Cloud.",
  "google-drive.GDRIVE_MCP_CLIENT_SECRET": "Clé secrète OAuth.",
  "google-drive.GDRIVE_MCP_REFRESH_TOKEN":
    "Jeton d’actualisation OAuth avec accès à Drive. Il expire après 7 jours tant que votre app Google est en mode test.",
  "google-drive.GDRIVE_MCP_ALLOW_SHARE": "Mettez true pour autoriser le partage de fichiers.",
  "google-drive.GDRIVE_MCP_ALLOW_PERMANENT_DELETE":
    "Mettez true pour autoriser la suppression définitive.",
  "google-sheets.CREDENTIALS_CONFIG": "Clé JSON d’un compte de service Google, encodée en base64.",
  "google-sheets.DRIVE_FOLDER_ID": "Identifiant du dossier Drive où travailler.",
  "instagram.INSTAGRAM_ACCESS_TOKEN": "Jeton d’accès Meta longue durée. Il expire après 60 jours.",
  "instagram.INSTAGRAM_ACCOUNT_ID": "Identifiant du compte Instagram professionnel.",
  "pinterest-ads.PINTEREST_AD_ACCOUNT_ID": "Identifiant du compte publicitaire.",
  "pinterest-ads.PINTEREST_APP_ID":
    "Identifiant de l’app, pour une connexion qui se renouvelle seule.",
  "pinterest-ads.PINTEREST_APP_SECRET": "Secret de l’app, avec l’identifiant.",
  "pinterest-ads.PINTEREST_REFRESH_TOKEN":
    "Jeton d’actualisation, avec l’identifiant et le secret.",
  "pinterest-ads.PINTEREST_ACCESS_TOKEN":
    "Jeton d’accès, si vous n’utilisez pas les trois champs précédents.",
  "tiktok-ads.TIKTOK_ACCESS_TOKEN": "Jeton d’accès de TikTok API for Business.",
  "tiktok-ads.TIKTOK_ADVERTISER_ID": "Identifiant de l’annonceur.",
  "tiktok-ads.TIKTOK_APP_ID": "Identifiant de l’app, seulement pour lister vos comptes annonceurs.",
  "tiktok-ads.TIKTOK_APP_SECRET": "Secret de l’app, avec l’identifiant.",
  "graphql.ENDPOINT": "Adresse de l’API, par ex. https://api.example.com/graphql.",
  "graphql.HEADERS": 'En-têtes en JSON, par ex. {"Authorization":"Bearer votre-jeton"}.',
  "graphql.ALLOW_MUTATIONS": "Mettez true pour autoriser les modifications.",
  "bluesky.BLUESKY_IDENTIFIER": "Votre identifiant, par ex. vous.bsky.social.",
  "bluesky.BLUESKY_APP_PASSWORD":
    "Mot de passe d’application, depuis les réglages Bluesky. Jamais votre mot de passe principal.",
  "addy-io.ADDY_API_KEY": "Clé API addy.io, depuis Settings → API Keys.",
  "addy-io.ADDY_READ_ONLY": "Mettez true pour n’autoriser que la lecture.",
  "addy-io.ADDY_BASE_URL": "Adresse de votre propre instance addy.io, si vous en hébergez une.",
  "swarm.FOURSQUARE_TOKEN": "Jeton d’accès OAuth Foursquare de votre compte.",
  "imdb.OMDB_API_KEY": "Clé API OMDb, gratuite sur omdbapi.com.",
  "modal.MODAL_TOKEN_ID": "Identifiant du jeton, depuis les réglages Modal → API Tokens.",
  "modal.MODAL_TOKEN_SECRET": "Secret du jeton.",
  "modal.MODAL_ENVIRONMENT": "Environnement Modal, si ce n’est pas celui par défaut.",
  "frappe.FRAPPE_URL": "Adresse du site, en https.",
  "frappe.FRAPPE_API_KEY": "Clé API d’un utilisateur Frappe.",
  "frappe.FRAPPE_API_SECRET": "Secret API du même utilisateur.",
  "frappe.FRAPPE_MCP_READ_ONLY": "Mettez NO pour autoriser les modifications.",
  "patreon.PATREON_ACCESS_TOKEN": "Jeton d’accès créateur, depuis le portail développeur Patreon.",
  "swagger.API_BASE_URL": "Adresse de l’API, par ex. https://api.example.com/v1.",
  "swagger.API_DOCS_URL": "Adresse du fichier Swagger ou OpenAPI, s’il n’est pas trouvé tout seul.",
  "swagger.API_BEARER_TOKEN": "Jeton Bearer, si l’API en demande un.",
  "swagger.API_KEY": "Clé API, si l’API en demande une.",
  "meta-ads.META_ACCESS_TOKEN":
    "Jeton d’accès Meta. Donnez-lui seulement ads_read pour empêcher les modifications.",
  "meta-ads.META_APP_ID":
    "Identifiant de l’app, pour échanger le jeton contre un jeton longue durée.",
  "meta-ads.META_APP_SECRET": "Clé secrète de l’app, utilisée avec son identifiant.",
  "display-video-360.DV360_SERVICE_ACCOUNT_JSON":
    "Clé JSON du compte de service, encodée en base64.",
  "tidb.TIDB_HOST": "Adresse de la base, accessible depuis Internet.",
  "tidb.TIDB_PORT": "Port, 4000 par défaut.",
  "tidb.TIDB_USER": "Utilisateur de la base. Préférez un compte en lecture seule.",
  "tidb.TIDB_PASSWORD": "Mot de passe de cet utilisateur.",
  "tidb.TIDB_DATABASE": "Nom de la base, test par défaut.",
  "tidb.TIDB_SSL": "Mettez true pour TiDB Cloud.",
  "tidb.MCP_PERMISSIONS": "Ce qui est permis, par exemple read,write. Lecture seule par défaut.",
  "xendit.XENDIT_API_KEY": "Clé secrète Xendit. Les clés de test marchent tout de suite.",
  "xendit.XENDIT_ALLOW_LIVE": "Mettez true pour accepter une clé de production.",
  "xendit.XENDIT_ENABLE_INVOICE_MUTATIONS": "Mettez true pour créer et faire expirer des factures.",
  "phonepe.PHONEPE_CLIENT_ID": "Identifiant client, depuis le tableau de bord PhonePe Business.",
  "phonepe.PHONEPE_CLIENT_SECRET": "Clé secrète client, depuis la même page.",
  "phonepe.PHONEPE_CLIENT_VERSION": "Version du client, en général 1.",
  "phonepe.PHONEPE_ENV": "sandbox par défaut, ou production pour de vrais paiements.",
  "vk.VK_ACCESS_TOKEN": "Jeton d’accès VK, depuis votre app sur vk.com/dev.",
  "kakaotalk.KAKAO_REST_API_KEY": "Clé API REST de votre app Kakao.",
  "kakaotalk.KAKAO_REFRESH_TOKEN":
    "Jeton d’actualisation de votre compte Kakao, avec l’autorisation talk_message. Il dure environ deux mois.",
  "kakaotalk.KAKAO_CLIENT_SECRET": "Clé secrète client, si votre app en utilise une.",
  "apple-podcasts.APPLE_PODCASTS_ACCESS_TOKEN":
    "Jeton d’accès, créé avec l’outil Reporter d’Apple.",
  "apple-podcasts.APPLE_PODCASTS_VENDOR_ID": "Votre numéro de fournisseur, en chiffres.",
  "apple-podcasts.APPLE_PODCASTS_ACCOUNT_ID": "Seulement si votre jeton couvre plusieurs comptes.",
  "openrouter.OPENROUTER_API_KEY": "Clé API, depuis openrouter.ai/keys.",
  "openrouter.OPENROUTER_ALLOWED_MODELS":
    "Identifiants des modèles autorisés, séparés par des virgules.",
  "openrouter.OPENROUTER_SYSTEM_PROMPT": "Consignes envoyées avec chaque question.",
  "drupal.DRUPAL_BASE_URL": "Adresse de votre site, par exemple https://example.com.",
  "drupal.DRUPAL_API_TOKEN": "Jeton API d’un compte Drupal aux droits limités.",
  "1password.OP_SERVICE_ACCOUNT_TOKEN":
    "Jeton de compte de service, limité aux coffres à partager.",
  "1password.OP_MCP_ALLOWED_VAULTS": "Noms des coffres autorisés, séparés par des virgules.",
  "bilibili.BILIBILI_SESSDATA":
    "Cookie SESSDATA de votre navigateur. Il donne accès à votre compte.",
  "bilibili.BILIBILI_BILI_JCT": "Cookie bili_jct, avec SESSDATA.",
  "bilibili.BILIBILI_DEDEUSERID": "Cookie DedeUserID, avec SESSDATA.",
  "dailymotion.APIFY_TOKEN": "Jeton API, depuis les réglages de votre compte Apify.",
  "tomtom.TOMTOM_API_KEY": "Clé API, depuis le portail développeur TomTom.",
  "mui.MUI_RECIPES_API_KEY":
    "Clé MUI Recipes. Utile seulement pour générer des composants à partir d’une demande.",
  "alchemy.ALCHEMY_API_KEY": "Clé API, depuis le tableau de bord Alchemy.",
  "apifox.APIFOX_ACCESS_TOKEN": "Jeton d’accès, depuis les réglages de votre compte Apifox.",
  "atomgit.ATOMGIT_TOKEN": "Jeton d’accès personnel, depuis vos réglages AtomGit.",
  "socket.SOCKET_API_KEY": "Clé API avec le droit packages:list, depuis le tableau de bord Socket.",
  "icloud.IMAP_USER": "Votre adresse e-mail iCloud.",
  "icloud.IMAP_PASSWORD":
    "Mot de passe d’app créé sur account.apple.com, pas votre mot de passe Apple.",
  "icloud.ICLOUD_MCP_SEND_MODE":
    "on (par défaut) envoie les mails, drafts enregistre seulement des brouillons, off refuse.",
  "minio.MINIO_ENDPOINT": "Adresse du serveur sans https://, par exemple minio.exemple.fr.",
  "minio.MINIO_PORT": "Port. 9000 par défaut, souvent 443 avec SSL.",
  "minio.MINIO_SSL": "Mettez true pour vous connecter en https.",
  "minio.MINIO_ACCESS_KEY": "Clé d’accès. Une clé limitée aux bons compartiments est plus sûre.",
  "minio.MINIO_SECRET_KEY": "Clé secrète associée à la clé d’accès.",
  "radix-ui.GITHUB_PERSONAL_ACCESS_TOKEN":
    "Jeton GitHub sans aucun droit, pour passer de 60 à 5 000 requêtes par heure.",
  "retool.RETOOL_URL": "Adresse de votre Retool, par exemple https://exemple.retool.com.",
  "retool.RETOOL_API_KEY":
    "Jeton API depuis Settings > API. Donnez-lui seulement la lecture pour empêcher les modifications.",
  "ups.UPS_CLIENT_ID": "Identifiant client de votre app sur developer.ups.com.",
  "ups.UPS_CLIENT_SECRET": "Clé secrète de la même app.",
  "ups.UPS_ACCOUNT_NUMBER": "Numéro de compte UPS, nécessaire pour les tarifs et les envois.",
  "ups.UPS_ENVIRONMENT":
    "sandbox (par défaut) ou production. En production, étiquettes et enlèvements sont facturés.",
  "vercel.VERCEL_TOKEN": "Jeton d’accès, depuis les réglages de votre compte Vercel.",
  "vercel.VERCEL_TEAM_ID": "Identifiant d’équipe, pour travailler sur les projets d’une équipe.",
  "apache-doris.DORIS_HOST": "Adresse du frontend Doris.",
  "apache-doris.DORIS_PORT": "Port MySQL du frontend. 9030 par défaut.",
  "apache-doris.DORIS_USER": "Nom d’utilisateur. Un compte en lecture seule est plus sûr.",
  "apache-doris.DORIS_PASSWORD": "Mot de passe de cet utilisateur.",
  "apache-doris.DORIS_DATABASE": "Base par défaut.",
  "league-of-legends.RIOT_API_KEY": "Clé API, depuis developer.riotgames.com.",
  "teradata.DATABASE_URI":
    "Adresse avec utilisateur et mot de passe : teradata://utilisateur:motdepasse@hote:1025/utilisateur.",
  "basecamp.BASECAMP_CLIENT_ID":
    "Identifiant client de votre application Basecamp, depuis launchpad.37signals.com/integrations.",
  "basecamp.BASECAMP_CLIENT_SECRET": "Secret client de la même application.",
  "basecamp.BASECAMP_REFRESH_TOKEN":
    "Jeton d’actualisation obtenu quand vous autorisez l’application sur votre compte.",
  "basecamp.BASECAMP_ACCOUNT_ID":
    "Numéro de compte : les chiffres après 3.basecamp.com/ dans la barre d’adresse.",
  "basecamp.BASECAMP_USER_AGENT":
    "Nom et contact demandés par Basecamp, par exemple Mon app (moi@exemple.com).",
  "cardano.FETCH_API_TOKEN":
    "Clé partenaire Fetch gratuite. Utile seulement pour des limites plus hautes.",
  "apache-kafka.KAFKA_BROKERS":
    "Adresses des serveurs séparées par des virgules, par exemple broker1.exemple.com:9092.",
  "apache-kafka.KAFKA_USERNAME": "Nom d’utilisateur SASL, si votre cluster en demande un.",
  "apache-kafka.KAFKA_PASSWORD": "Mot de passe SASL.",
  "apache-kafka.KAFKA_SASL_MECHANISM": "plain (par défaut), scram-sha-256 ou scram-sha-512.",
  "apache-kafka.KAFKA_SSL": "Mettez true pour une connexion chiffrée.",
  "igdb.IGDB_CLIENT_ID":
    "Identifiant client de votre application Twitch, depuis dev.twitch.tv/console.",
  "igdb.IGDB_CLIENT_SECRET": "Secret client de la même application Twitch.",
  "line.CHANNEL_ACCESS_TOKEN":
    "Jeton d’accès de votre canal Messaging API, depuis la LINE Developers Console.",
  "line.DESTINATION_USER_ID":
    "Identifiant de la personne qui reçoit les messages quand aucun n’est précisé.",
  "looker.LOOKER_BASE_URL":
    "Adresse de votre Looker, par exemple https://monentreprise.looker.com.",
  "looker.LOOKER_CLIENT_ID":
    "Identifiant client API, depuis les clés API de votre utilisateur Looker.",
  "looker.LOOKER_CLIENT_SECRET": "Secret client API qui va avec.",
  "solana.SOLANA_RPC_URL":
    "Votre propre adresse RPC. Sinon, l’adresse publique gratuite est utilisée, avec des limites basses.",
  "spinnaker.GATE_URL":
    "Adresse de votre Spinnaker Gate, par exemple https://spin-gate.exemple.com.",
  "spinnaker.GATE_TOKEN": "Jeton d’accès à Gate, s’il en demande un.",
  "spinnaker.TOOLSETS":
    "Laissez vide pour la lecture seule. Mettez all pour laisser l’IA lancer, arrêter et modifier des pipelines.",
  "starling-bank.STARLING_BANK_ACCESS_TOKEN":
    "Jeton d’accès personnel, depuis developer.starlingbank.com. Ne cochez que les droits utiles.",
  "steamdb.STEAM_API_KEY":
    "Clé API Web Steam. Utile seulement pour lire la bibliothèque d’un joueur.",
  "storyblok.STORYBLOK_PERSONAL_ACCESS_TOKEN":
    "Jeton d’accès personnel, depuis les réglages de votre compte Storyblok.",
  "storyblok.STORYBLOK_SPACE_ID": "Numéro de votre espace, depuis ses réglages.",
  "storyblok.STORYBLOK_REGION": "Région de votre espace : eu (par défaut), us, ca ou ap.",
  "tidal.TIDAL_CLIENT_ID": "Identifiant client de votre application, depuis developer.tidal.com.",
  "tidal.TIDAL_CLIENT_SECRET": "Secret client de la même application.",
  "tidal.TIDAL_DEFAULT_COUNTRY": "Code pays à deux lettres, par exemple FR. US par défaut.",
  "wakatime.WAKATIME_API_KEY": "Clé API secrète, depuis vos réglages WakaTime.",
  "wasabi.WASABI_ACCESS_KEY_ID":
    "Clé d’accès, depuis la console Wasabi. Une clé limitée aux espaces utiles est plus sûre.",
  "wasabi.WASABI_SECRET_ACCESS_KEY": "Clé secrète qui va avec.",
  "wasabi.WASABI_REGION": "Région de vos espaces, par exemple eu-central-2.",
  "wasabi.WASABI_ENDPOINT":
    "Adresse de cette région sans https, par exemple s3.eu-central-2.wasabisys.com.",
  "apache-flink.FLINK_REST_URL":
    "Adresse de l’API REST de Flink, par exemple https://flink.exemple.com.",
  "apache-flink.FLINK_REST_TOKEN": "Jeton d’accès, si l’adresse de votre Flink est protégée ainsi.",
  "groupme.GROUPME_ACCESS_TOKEN":
    "Jeton d’accès, affiché sur dev.groupme.com après connexion, en cliquant sur Access Token.",
  "mixcloud.MIXCLOUD_TOKEN": "Jeton d’accès Mixcloud. Utile seulement pour agir sur votre compte.",
  "modelscope.MODELSCOPE_API_TOKEN":
    "Jeton gratuit depuis modelscope.cn/my/myaccesstoken. Nécessaire pour créer des images.",
  "pastebin.PASTEBIN_DEV_KEY":
    "Clé développeur, affichée sur pastebin.com/doc_api une fois connecté.",
  "pastebin.PASTEBIN_USER_KEY":
    "Clé utilisateur. Utile seulement pour les pastes privés, et pour lister ou supprimer les vôtres.",
  "stack-exchange.STACKEXCHANGE_KEY":
    "Clé gratuite depuis stackapps.com. Fait passer la limite de 300 à 10 000 requêtes par jour.",
  "stack-exchange.SE_DEFAULT_SITE":
    "Site consulté par défaut, par exemple stackoverflow ou serverfault.",
  "tablecheck.TABLECHECK_API_KEY": "Clé API fournie par TableCheck pour votre restaurant.",
  "unity.UNITY_VERSION":
    "Votre version d’Unity : 2022, 2023, 6 ou une version précise comme 6000.3.",
  "mariadb.MARIADB_HOST": "Adresse du serveur de base de données.",
  "mariadb.MARIADB_PORT": "Port, 3306 par défaut.",
  "mariadb.MARIADB_USER": "Nom d’utilisateur. Un utilisateur en lecture seule est plus sûr.",
  "mariadb.MARIADB_PASSWORD": "Mot de passe de cet utilisateur.",
  "mariadb.MARIADB_DATABASE": "Nom de la base de données.",
  "mariadb.MCP_PERMISSIONS":
    "Ce qu’il peut faire : read (par défaut), ou une liste comme read,write. Aussi delete et ddl.",
  "picnic.PICNIC_AUTH_KEY":
    "Clé affichée par la commande npx picnic-mcp login, lancée une fois sur votre ordinateur.",
  "picnic.PICNIC_COUNTRY_CODE": "NL (par défaut), DE ou FR.",
  "padlet.PADLET_API_KEY": "Clé API depuis la section Développeur de vos réglages Padlet.",
  "overleaf.OVERLEAF_PROJECT_ID":
    "Identifiant du projet : la dernière partie de son adresse sur overleaf.com.",
  "overleaf.OVERLEAF_GIT_TOKEN":
    "Jeton d’authentification Git, depuis les réglages du compte Overleaf.",
  "akamai-cloud.LINODE_TOKEN":
    "Jeton d’accès personnel en lecture seule, depuis cloud.linode.com. Inutile pour les prix.",
  "celery.CELERY_BROKER_URL":
    "Adresse de votre courtier Redis ou RabbitMQ, avec son mot de passe, par exemple rediss://:motdepasse@hote:6379/0.",
  "blazemeter.BASE_URL": "Adresse de BlazeMeter : https://a.blazemeter.com.",
  "blazemeter.BZM_USERNAME":
    "Identifiant de la clé API, depuis la page API Keys de vos réglages BlazeMeter.",
  "blazemeter.BZM_PASSWORD": "Secret de la clé API qui va avec.",
  "blazemeter.BZM_WORKSPACE_ID": "Espace de travail utilisé par défaut pour lister les projets.",
  "blazemeter.BZM_ACCOUNT_ID": "Compte utilisé par défaut pour lister les espaces de travail.",
  "plurk.PLURK_CONSUMER_KEY":
    "Clé de l’application, depuis plurk.com/PlurkApp une fois l’application créée.",
  "plurk.PLURK_CONSUMER_SECRET": "Secret de l’application, depuis la même page.",
  "plurk.PLURK_ACCESS_TOKEN":
    "Jeton d’accès, créé avec le lien de console de test de votre application.",
  "plurk.PLURK_ACCESS_TOKEN_SECRET": "Secret du jeton d’accès qui va avec.",
};

/** The server's description in a locale (French falls back to the seed's English). */
export function localizedDescription(entry: ServerEntry, locale: "en" | "fr"): string {
  return (locale === "fr" && FR_DESCRIPTIONS[entry.slug]) || entry.seed.description;
}

/** A config field's hint in a locale (French falls back to the seed's English). */
export function localizedFieldDescription(
  entry: ServerEntry,
  field: string,
  locale: "en" | "fr"
): string {
  const en = entry.seed.configSchema.properties[field]?.description ?? "";
  return (locale === "fr" && FR_FIELD_DESCRIPTIONS[`${entry.slug}.${field}`]) || en;
}
