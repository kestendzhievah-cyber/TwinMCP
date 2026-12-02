// Curated packs of catalog MCPs an admin can deploy onto a client's server in
// one click ("adapter les serveurs MCP pour eux"). Pure data — imported by both
// the bundle-install API route and the admin UI, so no server-only deps here.
//
// Slugs must match seed-mcps.ts. The install endpoint is defensive: any slug
// that is missing, non-public, host-mode "local", already installed, over the
// box capacity, or that requires per-user config (e.g. an API key) is skipped
// with a reason — so a bundle never half-fails. Packs favour zero-config tools
// so they work out of the box; ones needing a key are installed individually.

export interface McpBundle {
  id: string;
  label: string;
  description: string;
  slugs: string[];
}

export const MCP_BUNDLES: McpBundle[] = [
  {
    id: "essentiel",
    label: "Essentiel",
    description: "Recherche web, heure, mémoire, raisonnement — prêt à l'emploi.",
    slugs: ["fetch", "time", "sequential-thinking", "memory"],
  },
  {
    id: "dev",
    label: "Développeur",
    description: "Git, système de fichiers et base SQLite locale.",
    slugs: ["git", "filesystem", "sqlite"],
  },
  {
    id: "recherche",
    label: "Recherche",
    description: "DuckDuckGo, Wikipédia et arXiv.",
    slugs: ["duckduckgo", "wikipedia", "arxiv"],
  },
  {
    id: "data",
    label: "Data",
    description: "DuckDB en local + Postgres (clé de connexion à renseigner ensuite).",
    slugs: ["duckdb", "postgres"],
  },
  {
    id: "finance",
    label: "Finance",
    description: "Yahoo Finance, CoinGecko et calculatrice.",
    slugs: ["yahoo-finance", "coingecko", "calculator"],
  },
  // ─────────────────────────── Docker MCP Bundles ───────────────────────────
  // These bundles use MCPs with Docker images (mcp/* from Docker Hub).
  // They require Docker to be available in the target runtime (Box or VPS).
  // See docs/adr/0001-mcp-runtime.md: Docker not in Upstash Box by default.
  // Recommended: run docker/mcp-gateway on VPS for production Docker MCPs.
  //
  // Note: Bundle install only works for zero-config MCPs (empty config validates).
  // MCPs requiring API keys/connection strings are SKIPPED by the bundle installer
  // and must be installed individually via the MCP dialog with config provided.
  {
    id: "docker-starter",
    label: "Docker Starter",
    description:
      "Zero-config Docker MCPs to get started: Chroma (vector DB) + Kubernetes (optional kubeconfig). Requires Docker runtime.",
    slugs: ["chroma", "kubernetes"],
  },
  {
    id: "docker-dev",
    label: "Dev (Docker) — requires config",
    description:
      "GitHub, GitLab, Kubernetes via official Docker MCP images. ALL REQUIRE API KEYS/CONFIG — install individually after bundle or use MCP dialog.",
    slugs: ["github", "gitlab", "kubernetes"],
  },
  {
    id: "docker-data",
    label: "Data (Docker) — requires config",
    description:
      "PostgreSQL, MongoDB, Redis, Elasticsearch via official Docker MCP images. ALL REQUIRE CONNECTION STRINGS — install individually with config.",
    slugs: ["postgres", "mongodb", "redis", "elasticsearch"],
  },
  {
    id: "docker-ai",
    label: "AI/ML (Docker) — requires config",
    description:
      "Vector databases via Docker. ALL REQUIRE CONFIG (URLs, API keys) — install individually with config.",
    slugs: ["qdrant", "pinecone", "chroma", "milvus"],
  },
  {
    id: "docker-web",
    label: "Web (Docker) — requires config",
    description:
      "Search and scraping tools via Docker. ALL REQUIRE API KEYS/URLS — install individually with config.",
    slugs: ["firecrawl", "browserbase", "searxng"],
  },
];

export function getBundle(id: string): McpBundle | undefined {
  return MCP_BUNDLES.find((b) => b.id === id);
}
