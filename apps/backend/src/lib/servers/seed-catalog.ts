// The TwinMCP MCP catalogue: every official MCP a user can install, exactly as
// `pnpm seed:mcps` (scripts/seed-mcps.ts) upserts it into mcp_servers.
//
// Pure data, no I/O and no runtime imports, so it is shared by the seed script
// (which writes it to the database) and by the public site (the /servers pages,
// lib/servers/catalog.ts, lib/seo/server-pages.ts), which read it at build time.
// Edit the catalogue here; re-run `pnpm seed:mcps` to apply it.

import type { McpRuntime } from "../../db/schema/platform";

export type SeedEntry = {
  slug: string;
  name: string;
  description: string;
  repoUrl?: string;
  runtime: McpRuntime;
  installCmd: string;
  startCmd: string;
  version: string;
  // "local" = runs on the user's machine via `ctx7 connect` (default "box").
  hostMode?: "box" | "local";
  // Marketplace grouping; falls back to the CATEGORY map below, else null.
  category?: string;
  configSchema: {
    properties: Record<
      string,
      {
        type: "string" | "number" | "boolean";
        required?: boolean;
        description?: string;
        secret?: boolean;
      }
    >;
  };
};

// First-party, actively-maintained servers. Node servers run via `npx`; the
// official Python `fetch` server runs via `uvx` — the box ships python3 and we
// bootstrap uv with the curl installer (proven end-to-end against a real box).
// npm versions are PINNED so a regressed/compromised publish can't auto-roll-in.
// github (Go/Docker-only, no docker in the box) stays unpublished below.
export const OFFICIAL_MCPS: SeedEntry[] = [
  {
    slug: "twinmcp-docs",
    name: "TwinMCP Docs",
    description:
      "Official TwinMCP documentation retrieval. Auto-installed for every server. Wraps /api/v2/context.",
    repoUrl: "https://twinmcp.fr/docs",
    runtime: "node",
    installCmd: "true",
    startCmd: "twinmcp-docs-proxy",
    version: "1.0.0",
    configSchema: { properties: {} },
  },
  {
    slug: "filesystem",
    name: "Filesystem",
    description: "Read/write access to a sandboxed directory inside the box.",
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @modelcontextprotocol/server-filesystem@2026.1.14 $FILESYSTEM_PATH",
    version: "2026.1.14",
    configSchema: {
      properties: {
        FILESYSTEM_PATH: {
          type: "string",
          required: true,
          description: "Absolute path to expose, e.g. /workspace/home (box user's writable home)",
        },
      },
    },
  },
  {
    slug: "memory",
    name: "Memory",
    description: "Persistent knowledge-graph memory the model can read and write across turns.",
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/memory",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @modelcontextprotocol/server-memory@2026.1.26",
    version: "2026.1.26",
    configSchema: { properties: {} },
  },
  {
    slug: "sequential-thinking",
    name: "Sequential Thinking",
    description: "Structured step-by-step reasoning tool for breaking down complex problems.",
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/sequentialthinking",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @modelcontextprotocol/server-sequential-thinking@2025.12.18",
    version: "2025.12.18",
    configSchema: { properties: {} },
  },
  {
    slug: "everything",
    name: "Everything",
    description:
      "Reference MCP server exercising the full protocol — echo, add, long-running progress, env, images. Great for testing a connection end-to-end.",
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/everything",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @modelcontextprotocol/server-everything@2026.7.4",
    version: "2026.7.4",
    configSchema: { properties: {} },
  },
  {
    // Official fetch server is Python-only; the box has python3 + we bootstrap uv
    // (curl installer) so it runs via `uvx`. Proven end-to-end against a real box.
    slug: "fetch",
    name: "Fetch",
    description: "Fetch a URL and return its content as markdown (official MCP fetch server).",
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/fetch",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-server-fetch",
    version: "latest",
    configSchema: { properties: {} },
  },
  {
    // Python server (PyPI: mcp-server-time), run via uvx like fetch. Zero config;
    // returns the current time / converts between IANA timezones.
    slug: "time",
    name: "Time",
    description:
      "Current time and timezone conversion. Ask for the time anywhere or convert between IANA timezones.",
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/time",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-server-time",
    version: "latest",
    configSchema: { properties: {} },
  },
  {
    // Python server (PyPI: mcp-server-git), run via uvx. Reads a Git repo inside
    // the box (status/log/diff/show/branch). The user points GIT_REPOSITORY at a
    // repo they've cloned into their box.
    slug: "git",
    name: "Git",
    description:
      "Inspect a Git repository inside your box — status, log, diff, show, branches. Point it at a repo you've cloned in.",
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/git",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-server-git --repository $GIT_REPOSITORY",
    version: "latest",
    configSchema: {
      properties: {
        GIT_REPOSITORY: {
          type: "string",
          required: true,
          description: "Absolute path to a Git repo inside the box, e.g. /workspace/home/myrepo",
        },
      },
    },
  },
  {
    // Python server (PyPI: mcp-server-sqlite), run via uvx. Zero-config: the DB
    // file is created on first use. SQLITE_DB_PATH overrides the default via a
    // shell default in the launcher (${VAR:-default}); proven end-to-end.
    slug: "sqlite",
    name: "SQLite",
    description:
      "Query and manage a SQLite database inside your box — run SQL, create tables, read and write rows. A database file is created automatically; no setup required.",
    repoUrl: "https://pypi.org/project/mcp-server-sqlite/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-server-sqlite --db-path ${SQLITE_DB_PATH:-/workspace/home/twinmcp.db}",
    version: "latest",
    configSchema: {
      properties: {
        SQLITE_DB_PATH: {
          type: "string",
          description:
            "Optional. Absolute path to the SQLite file inside your box. Defaults to /workspace/home/twinmcp.db.",
        },
      },
    },
  },
  {
    // Python server (PyPI: duckduckgo-mcp-server), run via uvx. Web search with
    // NO API key — DuckDuckGo. Proven end-to-end (returned live results).
    slug: "duckduckgo",
    name: "DuckDuckGo Search",
    description:
      "Search the web via DuckDuckGo and fetch page content as clean text. No API key — works out of the box.",
    repoUrl: "https://github.com/nickclyde/duckduckgo-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx duckduckgo-mcp-server",
    version: "latest",
    configSchema: { properties: {} },
  },
  {
    // Python server (PyPI: wikipedia-mcp), run via uvx. Public Wikipedia API, no
    // key. Proven end-to-end (search returned live results).
    slug: "wikipedia",
    name: "Wikipedia",
    description:
      "Search Wikipedia and pull article summaries, sections, and links for grounded facts. No API key required.",
    repoUrl: "https://pypi.org/project/wikipedia-mcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx wikipedia-mcp",
    version: "latest",
    configSchema: { properties: {} },
  },
  {
    // Python server (PyPI: mcp-server-calculator), run via uvx. Precise math the
    // model can trust. Zero config. Proven end-to-end (6*7 → 42).
    slug: "calculator",
    name: "Calculator",
    description:
      "Evaluate precise mathematical expressions — arithmetic the model can rely on instead of guessing.",
    repoUrl: "https://pypi.org/project/mcp-server-calculator/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-server-calculator",
    version: "latest",
    configSchema: { properties: {} },
  },
  {
    // Python server (PyPI: markitdown-mcp, Microsoft), run via uvx. Converts a
    // URL / PDF / Office doc / data URI to Markdown. Proven end-to-end.
    slug: "markitdown",
    name: "MarkItDown",
    description:
      "Convert a URL, PDF, Office document, or data URI to clean Markdown (Microsoft MarkItDown). Great for feeding documents to the model.",
    repoUrl: "https://github.com/microsoft/markitdown/tree/main/packages/markitdown-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx markitdown-mcp",
    version: "latest",
    configSchema: { properties: {} },
  },
  {
    // Node server (npm: mcp-server-commands). Runs shell commands / scripts inside
    // the user's OWN isolated box (their sandbox). npm version PINNED. Proven E2E.
    slug: "shell",
    name: "Shell Commands",
    description:
      "Run shell commands and scripts inside your own isolated box — the model can execute code, inspect files, and use the CLI. Runs only in your sandboxed runtime, nowhere else.",
    repoUrl: "https://github.com/g0t4/mcp-server-commands",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-server-commands@0.8.2",
    version: "0.8.2",
    configSchema: { properties: {} },
  },
  {
    // Python server (PyPI: mcp-server-duckdb), run via uvx. Analytical SQL over a
    // fast in-box DuckDB; db file auto-created. DUCKDB_DB_PATH overrides via a
    // shell default in the launcher. Proven end-to-end.
    slug: "duckdb",
    name: "DuckDB",
    description:
      "Run analytical SQL over a fast in-box DuckDB database — query CSV/Parquet/JSON files directly, aggregate, and analyze. A database file is created automatically.",
    repoUrl: "https://pypi.org/project/mcp-server-duckdb/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-server-duckdb --db-path ${DUCKDB_DB_PATH:-/workspace/home/twin.duckdb}",
    version: "latest",
    configSchema: {
      properties: {
        DUCKDB_DB_PATH: {
          type: "string",
          description:
            "Optional. Absolute path to the DuckDB file inside your box. Defaults to /workspace/home/twin.duckdb.",
        },
      },
    },
  },
  {
    // Python server (PyPI: arxiv-mcp-server), run via uvx. Search + read arXiv
    // papers; downloads land in ARXIV_STORAGE_PATH (shell default). Proven E2E.
    slug: "arxiv",
    name: "arXiv",
    description:
      "Search and read arXiv research papers — full-text search with filters, fetch abstracts, and download papers as Markdown for the model to read. No API key.",
    repoUrl: "https://pypi.org/project/arxiv-mcp-server/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx arxiv-mcp-server --storage-path ${ARXIV_STORAGE_PATH:-/workspace/home/arxiv}",
    version: "latest",
    configSchema: {
      properties: {
        ARXIV_STORAGE_PATH: {
          type: "string",
          description:
            "Optional. Absolute path where downloaded papers are stored in your box. Defaults to /workspace/home/arxiv.",
        },
      },
    },
  },
  {
    // Node server (npm: @sinco-lab/mcp-youtube-transcript). Fetches YouTube
    // transcripts by URL — no API key. npm version PINNED. Proven end-to-end.
    slug: "youtube",
    name: "YouTube Transcript",
    description:
      "Fetch the transcript/subtitles of any YouTube video by URL — perfect for summarizing or searching video content. No API key required.",
    repoUrl: "https://github.com/sinco-lab/mcp-youtube-transcript",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @sinco-lab/mcp-youtube-transcript@0.0.12",
    version: "0.0.12",
    configSchema: { properties: {} },
  },
  {
    // Node server (npm: @antv/mcp-server-chart, AntV). Generates chart images
    // from data and returns a URL. npm version PINNED. Proven end-to-end.
    slug: "chart",
    name: "Charts",
    description:
      "Generate 25+ chart types (line, bar, pie, area, scatter, maps, and more) from your data and get a rendered image URL — data visualization for the model (AntV).",
    repoUrl: "https://github.com/antvis/mcp-server-chart",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @antv/mcp-server-chart@0.9.10",
    version: "0.9.10",
    configSchema: { properties: {} },
  },

  // ─────────────────────────── Connectors (need an API key/token) ───────────────────────────
  // These run in a box exactly like the servers above (npx / uvx). They use
  // `@latest` because their published versions weren't box-verified here — pin an
  // exact version once you've confirmed a working install (matches the npm entries
  // above). Secrets are entered per-user at install and injected as box env vars.
  {
    // Node server (npm: @upstash/context7-mcp, by Upstash). Injects up-to-date,
    // version-specific library docs + code examples into context. No API key.
    slug: "context7",
    name: "Context7",
    description:
      "Pull up-to-date, version-specific documentation and code examples for any library straight into the model's context. No API key — works out of the box.",
    repoUrl: "https://github.com/upstash/context7",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @upstash/context7-mcp@4.0.4",
    version: "4.0.4",
    configSchema: { properties: {} },
  },
  {
    // Node server (npm: @modelcontextprotocol/server-brave-search). Web + local
    // search via the Brave Search API. Needs a free Brave API key.
    slug: "brave-search",
    name: "Brave Search",
    description:
      "Search the web and local businesses via the Brave Search API — fast, privacy-first results for the model. Requires a free Brave Search API key.",
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/brave-search",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @modelcontextprotocol/server-brave-search@0.6.2",
    version: "0.6.2",
    configSchema: {
      properties: {
        BRAVE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Your Brave Search API key (free tier at brave.com/search/api).",
        },
      },
    },
  },
  {
    // Node server (npm: @modelcontextprotocol/server-google-maps). Places,
    // geocoding, directions, distance matrix. Needs a Google Maps API key.
    slug: "google-maps",
    name: "Google Maps",
    description:
      "Geocode addresses, search places, get directions and distances, and look up place details via the Google Maps API. Requires a Google Maps API key.",
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/google-maps",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @modelcontextprotocol/server-google-maps@0.6.2",
    version: "0.6.2",
    configSchema: {
      properties: {
        GOOGLE_MAPS_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Google Maps Platform API key (with Places + Directions enabled).",
        },
      },
    },
  },
  {
    // Node server (npm: @modelcontextprotocol/server-slack). Read/post to Slack.
    // Needs a Slack bot token + workspace/team ID.
    slug: "slack",
    name: "Slack",
    description:
      "Read and post to Slack — list channels, fetch history, send messages and replies, add reactions, and look up users. Requires a Slack bot token.",
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/slack",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @modelcontextprotocol/server-slack@2025.4.25",
    version: "2025.4.25",
    configSchema: {
      properties: {
        SLACK_BOT_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Slack bot token (xoxb-…) with the channels/chat scopes.",
        },
        SLACK_TEAM_ID: {
          type: "string",
          required: true,
          description: "Your Slack workspace/team ID (starts with T…).",
        },
      },
    },
  },
  {
    // Node server (npm: @modelcontextprotocol/server-gitlab). Projects, files,
    // issues, merge requests. Needs a GitLab personal access token.
    slug: "gitlab",
    name: "GitLab",
    description:
      "Work with GitLab from the model — search and read projects, browse files, create issues and merge requests, and push changes. Requires a GitLab access token.",
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/gitlab",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @modelcontextprotocol/server-gitlab@2025.4.25",
    version: "2025.4.25",
    configSchema: {
      properties: {
        GITLAB_PERSONAL_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "GitLab personal access token with the api scope.",
        },
        GITLAB_API_URL: {
          type: "string",
          description:
            "Optional. Self-hosted GitLab API URL. Defaults to https://gitlab.com/api/v4.",
        },
      },
    },
  },
  {
    // Python server (PyPI: mcp-server-sentry), run via uvx like fetch. Pulls a
    // Sentry issue's stack trace + metadata into context. Needs an auth token.
    slug: "sentry",
    name: "Sentry",
    description:
      "Pull Sentry issue and error details into the model's context — fetch a stack trace and metadata by issue ID or URL to debug faster. Requires a Sentry auth token.",
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/sentry",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-server-sentry --auth-token $SENTRY_AUTH_TOKEN",
    version: "latest",
    configSchema: {
      properties: {
        SENTRY_AUTH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Sentry auth token (Settings → Account → API → Auth Tokens).",
        },
      },
    },
  },
  {
    // Node server (npm: @notionhq/notion-mcp-server, official Notion). Search,
    // read, create and update pages/databases. Auth via OPENAPI_MCP_HEADERS (a
    // JSON blob with the integration token + Notion-Version).
    slug: "notion",
    name: "Notion",
    description:
      "Search, read, create and update Notion pages and databases from the model. Requires a Notion integration token (share the pages with your integration first).",
    repoUrl: "https://github.com/makenotion/notion-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @notionhq/notion-mcp-server@2.5.1",
    version: "2.5.1",
    configSchema: {
      properties: {
        OPENAPI_MCP_HEADERS: {
          type: "string",
          required: true,
          secret: true,
          description:
            'JSON headers, e.g. {"Authorization":"Bearer ntn_your_token","Notion-Version":"2022-06-28"}',
        },
      },
    },
  },
  {
    // Node server (npm: airtable-mcp-server). List/read/create/update records and
    // inspect base schema. Needs an Airtable personal access token.
    slug: "airtable",
    name: "Airtable",
    description:
      "Read and write Airtable — list bases and tables, query, create and update records, and inspect schema. Requires an Airtable personal access token.",
    repoUrl: "https://github.com/domdomegg/airtable-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y airtable-mcp-server@1.14.0",
    version: "1.14.0",
    configSchema: {
      properties: {
        AIRTABLE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Airtable personal access token (pat…) with the needed scopes.",
        },
      },
    },
  },
  {
    // Node server (npm: @abhiz123/todoist-mcp-server). Create/list/update/complete
    // Todoist tasks with natural language. Needs a Todoist API token.
    slug: "todoist",
    name: "Todoist",
    description:
      "Manage Todoist tasks from the model — create, list, update and complete tasks and projects with natural language. Requires a Todoist API token.",
    repoUrl: "https://github.com/abhiz123/todoist-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @abhiz123/todoist-mcp-server@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        TODOIST_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Todoist API token (Todoist → Settings → Integrations → Developer).",
        },
      },
    },
  },
  {
    // Node server (npm: exa-mcp-server, by Exa Labs). AI-optimized web search +
    // content retrieval. Needs an Exa API key.
    slug: "exa",
    name: "Exa Search",
    description:
      "AI-optimized web search and content retrieval via Exa — semantic search, find similar pages, and pull clean page contents for the model. Requires an Exa API key.",
    repoUrl: "https://github.com/exa-labs/exa-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y exa-mcp-server@3.4.1",
    version: "3.4.1",
    configSchema: {
      properties: {
        EXA_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Your Exa API key (dashboard.exa.ai).",
        },
      },
    },
  },
  {
    // Node server (npm: tavily-mcp, by Tavily). Web search + extract optimized
    // for LLMs. Needs a Tavily API key.
    slug: "tavily",
    name: "Tavily Search",
    description:
      "LLM-optimized web search and content extraction via Tavily — search, get direct answers, and pull clean page content. Requires a Tavily API key.",
    repoUrl: "https://github.com/tavily-ai/tavily-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y tavily-mcp@0.2.22",
    version: "0.2.22",
    configSchema: {
      properties: {
        TAVILY_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Your Tavily API key (app.tavily.com).",
        },
      },
    },
  },
  {
    // Node server (npm: firecrawl-mcp, by Firecrawl). Scrape, crawl, map and
    // extract structured data from websites. Needs a Firecrawl API key.
    slug: "firecrawl",
    name: "Firecrawl",
    description:
      "Scrape, crawl and map websites into clean markdown or structured data via Firecrawl — turn any site into model-ready content. Requires a Firecrawl API key.",
    repoUrl: "https://github.com/mendableai/firecrawl-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y firecrawl-mcp@3.24.0",
    version: "3.24.0",
    configSchema: {
      properties: {
        FIRECRAWL_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Your Firecrawl API key (firecrawl.dev).",
        },
      },
    },
  },
  {
    // Node server (npm: @tacticlaunch/mcp-linear). Issues, projects, comments and
    // cycles in Linear. Needs a Linear API token.
    slug: "linear",
    name: "Linear",
    description:
      "Work with Linear from the model — search, create and update issues, projects, comments and cycles. Requires a Linear API token.",
    repoUrl: "https://github.com/tacticlaunch/mcp-linear",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @tacticlaunch/mcp-linear@1.4.3",
    version: "1.4.3",
    configSchema: {
      properties: {
        LINEAR_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Linear API token (Linear → Settings → API → Personal API keys).",
        },
      },
    },
  },
  {
    // Node server (npm: @stripe/mcp, official Stripe). Customers, payments,
    // invoices, products, etc. Pass a RESTRICTED key for safety.
    slug: "stripe",
    name: "Stripe",
    description:
      "Manage Stripe from the model — customers, payments, invoices, products, prices and refunds. Use a restricted API key. Requires a Stripe secret/restricted key.",
    repoUrl: "https://github.com/stripe/agent-toolkit",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @stripe/mcp@0.3.3 --tools=all --api-key=$STRIPE_SECRET_KEY",
    version: "0.3.3",
    configSchema: {
      properties: {
        STRIPE_SECRET_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Stripe secret or restricted key (rk_… recommended for least privilege).",
        },
      },
    },
  },
  {
    // Python server (PyPI: postgres-mcp, by Crystal DBA), run via uvx. Query +
    // inspect a Postgres DB; restricted access-mode is read-only-ish. Needs a
    // connection string. (Distinct from the retired official server.)
    slug: "postgres",
    name: "PostgreSQL",
    description:
      "Query and inspect a PostgreSQL database — run SQL, explore schema, and analyze indexes/health. Runs in restricted mode by default. Requires a connection string.",
    repoUrl: "https://github.com/crystaldba/postgres-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx postgres-mcp --access-mode=restricted",
    version: "latest",
    configSchema: {
      properties: {
        DATABASE_URI: {
          type: "string",
          required: true,
          secret: true,
          description: "Postgres connection string, e.g. postgresql://user:pass@host:5432/dbname",
        },
      },
    },
  },
  {
    // Node server (npm: mongodb-mcp-server, official MongoDB). Query collections,
    // run aggregations, inspect schema. Needs a connection string.
    slug: "mongodb",
    name: "MongoDB",
    description:
      "Query and manage MongoDB — find and aggregate documents, inspect collections and schema, and run admin operations. Requires a connection string.",
    repoUrl: "https://github.com/mongodb-js/mongodb-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mongodb-mcp-server@2.1.0",
    version: "2.1.0",
    configSchema: {
      properties: {
        MDB_MCP_CONNECTION_STRING: {
          type: "string",
          required: true,
          secret: true,
          description: "MongoDB connection string, e.g. mongodb+srv://user:pass@cluster/db",
        },
      },
    },
  },
  {
    // Node server (npm: @negokaz/excel-mcp-server). Read/write .xlsx files inside
    // the box — no API key. Point it at spreadsheet paths in your box.
    slug: "excel",
    name: "Excel",
    description:
      "Read and write Excel (.xlsx) spreadsheets inside your box — read ranges, write cells and formulas, create sheets. No API key; works on files in your box.",
    repoUrl: "https://github.com/negokaz/excel-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @negokaz/excel-mcp-server@0.12.0",
    version: "0.12.0",
    configSchema: { properties: {} },
  },
  {
    // Node server (npm: server-perplexity-ask, by Perplexity). Ask Perplexity a
    // question and get a cited, web-grounded answer. Needs a Perplexity API key.
    slug: "perplexity",
    name: "Perplexity",
    description:
      "Ask Perplexity from the model — get web-grounded, cited answers to real-time questions. Requires a Perplexity API key.",
    repoUrl: "https://github.com/ppl-ai/modelcontextprotocol",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y server-perplexity-ask@0.1.3",
    version: "0.1.3",
    configSchema: {
      properties: {
        PERPLEXITY_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Your Perplexity API key (perplexity.ai → Settings → API).",
        },
      },
    },
  },
  {
    // Node server (npm: figma-developer-mcp, Framelink). Reads Figma file data +
    // layout for the model. Runs in stdio mode with --stdio. Needs a Figma token.
    slug: "figma",
    name: "Figma",
    description:
      "Give the model your Figma designs — read file layout, components, styles and content to generate accurate UI code. Requires a Figma API token.",
    repoUrl: "https://github.com/GLips/Figma-Context-MCP",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y figma-developer-mcp@0.13.2 --stdio",
    version: "0.13.2",
    configSchema: {
      properties: {
        FIGMA_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Figma personal access token (Figma → Settings → Account → Personal access tokens).",
        },
      },
    },
  },
  {
    // Node server (npm: @apify/actors-mcp-server). Run Apify Actors to scrape the
    // web, crawl sites and extract data. Needs an Apify API token.
    slug: "apify",
    name: "Apify",
    description:
      "Run Apify Actors from the model — scrape websites, crawl pages, and extract structured data at scale. Requires an Apify API token.",
    repoUrl: "https://github.com/apify/actors-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @apify/actors-mcp-server@0.15.3",
    version: "0.15.3",
    configSchema: {
      properties: {
        APIFY_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Your Apify API token (console.apify.com → Settings → Integrations).",
        },
      },
    },
  },
  {
    // Node server (npm: @elastic/mcp-server-elasticsearch, official Elastic).
    // Search + inspect Elasticsearch indices. Needs a cluster URL + API key.
    slug: "elasticsearch",
    name: "Elasticsearch",
    description:
      "Query and inspect Elasticsearch from the model — search indices, run aggregations, and read mappings. Requires a cluster URL and API key.",
    repoUrl: "https://github.com/elastic/mcp-server-elasticsearch",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @elastic/mcp-server-elasticsearch@0.3.1",
    version: "0.3.1",
    configSchema: {
      properties: {
        ES_URL: {
          type: "string",
          required: true,
          description: "Elasticsearch endpoint, e.g. https://my-cluster.es.io:9243",
        },
        ES_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Elasticsearch API key (base64) with read access.",
        },
      },
    },
  },
  {
    // Node server (npm: @modelcontextprotocol/server-redis). Read/write a Redis
    // instance. The connection URL is passed as an argument.
    slug: "redis",
    name: "Redis",
    description:
      "Read and write a Redis instance from the model — get/set keys, manage lists, hashes and sets, and inspect the store. Requires a Redis connection URL.",
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/redis",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @modelcontextprotocol/server-redis@2025.4.25 $REDIS_URL",
    version: "2025.4.25",
    configSchema: {
      properties: {
        REDIS_URL: {
          type: "string",
          required: true,
          secret: true,
          description: "Redis connection URL, e.g. redis://user:pass@host:6379",
        },
      },
    },
  },
  {
    // Node server (npm: @openbnb/mcp-server-airbnb). Search Airbnb listings +
    // details. No API key. --ignore-robots-txt lets it fetch listing pages.
    slug: "airbnb",
    name: "Airbnb",
    description:
      "Search Airbnb listings and fetch details from the model — filter by location, dates and guests, and read a listing's specifics. No API key required.",
    repoUrl: "https://github.com/openbnb-org/mcp-server-airbnb",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @openbnb/mcp-server-airbnb@0.3.0 --ignore-robots-txt",
    version: "0.3.0",
    configSchema: { properties: {} },
  },
  {
    // Node server (npm: @e2b/mcp-server, by E2B). Runs the model's code in a
    // secure remote sandbox. Needs an E2B API key.
    slug: "e2b",
    name: "E2B Code Interpreter",
    description:
      "Let the model run code in a secure remote sandbox via E2B — execute Python/JS, install packages, and read the output. Requires an E2B API key.",
    repoUrl: "https://github.com/e2b-dev/mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @e2b/mcp-server@0.2.3",
    version: "0.2.3",
    configSchema: {
      properties: {
        E2B_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Your E2B API key (e2b.dev → Dashboard → API Keys).",
        },
      },
    },
  },
  {
    // Python server (PyPI: mcp-hn), run via uvx like fetch. Search + read Hacker
    // News stories and comments. No API key.
    slug: "hackernews",
    name: "Hacker News",
    description:
      "Search and read Hacker News from the model — top/new stories, a story's comments, and user profiles. No API key required.",
    repoUrl: "https://github.com/erithwik/mcp-hn",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-hn",
    version: "latest",
    configSchema: { properties: {} },
  },
  {
    // Node server (npm: @supabase/mcp-server-supabase, official). Manage a
    // Supabase project — tables, SQL, edge functions, logs. --read-only by
    // default here for safety. Needs a Supabase access token.
    slug: "supabase",
    name: "Supabase",
    description:
      "Work with your Supabase project from the model — browse tables, run SQL, read logs and manage schema (read-only by default). Requires a Supabase access token.",
    repoUrl: "https://github.com/supabase-community/supabase-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @supabase/mcp-server-supabase@0.11.0 --read-only",
    version: "0.11.0",
    configSchema: {
      properties: {
        SUPABASE_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Supabase personal access token (supabase.com → Account → Access Tokens).",
        },
      },
    },
  },
  {
    // Node server (npm: @neondatabase/mcp-server-neon, official). Manage Neon
    // serverless Postgres — projects, branches, SQL. Needs a Neon API key.
    slug: "neon",
    name: "Neon",
    description:
      "Manage Neon serverless Postgres from the model — create projects and branches, run SQL, and inspect databases. Requires a Neon API key.",
    repoUrl: "https://github.com/neondatabase-labs/mcp-server-neon",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @neondatabase/mcp-server-neon@0.6.5 start $NEON_API_KEY",
    version: "0.6.5",
    configSchema: {
      properties: {
        NEON_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Your Neon API key (console.neon.tech → Account settings → API keys).",
        },
      },
    },
  },
  {
    // Node server (npm: @bytebase/dbhub). Universal database gateway — connect to
    // Postgres/MySQL/SQL Server/SQLite/MariaDB via a DSN. Runs in stdio transport.
    slug: "dbhub",
    name: "DBHub",
    description:
      "Universal database connector — query and inspect Postgres, MySQL, SQL Server, MariaDB or SQLite through one server via a connection string (DSN).",
    repoUrl: "https://github.com/bytebase/dbhub",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @bytebase/dbhub@1.2.1 --transport stdio --dsn $DSN",
    version: "1.2.1",
    configSchema: {
      properties: {
        DSN: {
          type: "string",
          required: true,
          secret: true,
          description: "Database connection string, e.g. postgres://user:pass@host:5432/db",
        },
      },
    },
  },
  {
    // Node server (npm: @browserbasehq/mcp, by Browserbase). Cloud browser
    // automation — navigate, click, extract, screenshot (no local Chromium).
    // Needs a Browserbase API key + project ID.
    slug: "browserbase",
    name: "Browserbase",
    description:
      "Drive a cloud browser from the model — navigate pages, click, fill forms, extract content and screenshot, all in Browserbase's managed browsers. Requires a Browserbase API key + project ID.",
    repoUrl: "https://github.com/browserbase/mcp-server-browserbase",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @browserbasehq/mcp@3.0.0",
    version: "3.0.0",
    configSchema: {
      properties: {
        BROWSERBASE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Your Browserbase API key (browserbase.com → Settings).",
        },
        BROWSERBASE_PROJECT_ID: {
          type: "string",
          required: true,
          description: "Your Browserbase project ID.",
        },
      },
    },
  },
  {
    // Node server (npm: youtube-data-mcp-server). Search videos, read metadata,
    // stats and captions via the YouTube Data API. Needs a YouTube API key.
    slug: "youtube-data",
    name: "YouTube Data",
    description:
      "Search YouTube and read video/channel metadata, statistics and captions via the YouTube Data API. Requires a YouTube Data API key.",
    repoUrl: "https://github.com/icraft2170/youtube-data-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y youtube-data-mcp-server@1.0.16",
    version: "1.0.16",
    configSchema: {
      properties: {
        YOUTUBE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "YouTube Data API v3 key (Google Cloud console).",
        },
      },
    },
  },
  {
    // Python server (PyPI: mcp-server-qdrant, official Qdrant), run via uvx.
    // Store + semantically search memories in a Qdrant vector DB.
    slug: "qdrant",
    name: "Qdrant",
    description:
      "Store and semantically search text in a Qdrant vector database — give the model a long-term, searchable memory. Requires a Qdrant URL and collection name.",
    repoUrl: "https://github.com/qdrant/mcp-server-qdrant",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-server-qdrant",
    version: "latest",
    configSchema: {
      properties: {
        QDRANT_URL: {
          type: "string",
          required: true,
          description: "Qdrant endpoint, e.g. https://xyz.cloud.qdrant.io:6333",
        },
        QDRANT_API_KEY: {
          type: "string",
          secret: true,
          description: "Optional. Qdrant API key (for Qdrant Cloud).",
        },
        COLLECTION_NAME: {
          type: "string",
          required: true,
          description: "Collection to read/write, e.g. twinmcp-memory.",
        },
      },
    },
  },
  {
    // Python server (PyPI: chroma-mcp, official Chroma), run via uvx. Vector
    // search over an in-box ephemeral Chroma DB — no API key.
    slug: "chroma",
    name: "Chroma",
    description:
      "Embed and semantically search documents in a Chroma vector database inside your box — add documents and query by meaning. Runs ephemerally; no API key.",
    repoUrl: "https://github.com/chroma-core/chroma-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx chroma-mcp --client-type ephemeral",
    version: "latest",
    configSchema: { properties: {} },
  },
  {
    // Python server (PyPI: mcp-yahoo-finance), run via uvx. Stock quotes,
    // history, and company info via Yahoo Finance. No API key.
    slug: "yahoo-finance",
    name: "Yahoo Finance",
    description:
      "Look up stock prices, historical data, and company information via Yahoo Finance — market data the model can reason over. No API key required.",
    repoUrl: "https://github.com/maxscheijen/mcp-yahoo-finance",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-yahoo-finance",
    version: "latest",
    configSchema: { properties: {} },
  },
  {
    // Python server (PyPI: elevenlabs-mcp, official ElevenLabs), run via uvx.
    // Text-to-speech, voice cloning, speech-to-text. Needs an ElevenLabs API key.
    slug: "elevenlabs",
    name: "ElevenLabs",
    description:
      "Generate speech, clone voices and transcribe audio via ElevenLabs — give the model a voice and audio tools. Requires an ElevenLabs API key.",
    repoUrl: "https://github.com/elevenlabs/elevenlabs-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx elevenlabs-mcp",
    version: "latest",
    configSchema: {
      properties: {
        ELEVENLABS_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Your ElevenLabs API key (elevenlabs.io → Profile → API key).",
        },
      },
    },
  },
  {
    // Node server (npm: mcp-replicate). Run any Replicate model — image, video,
    // audio, and other ML models. Needs a Replicate API token.
    slug: "replicate",
    name: "Replicate",
    description:
      "Run image, video, audio and other ML models on Replicate from the model — generate media and poll predictions to completion. Requires a Replicate API token.",
    repoUrl: "https://github.com/deepfates/mcp-replicate",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-replicate@0.1.1",
    version: "0.1.1",
    configSchema: {
      properties: {
        REPLICATE_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Your Replicate API token (replicate.com → Account → API tokens).",
        },
      },
    },
  },
  {
    // Python server (PyPI: mcp-clickhouse, official ClickHouse), run via uvx.
    // Run read-only analytical SQL against a ClickHouse cluster. Needs host + creds.
    slug: "clickhouse",
    name: "ClickHouse",
    description:
      "Run fast analytical SQL against a ClickHouse cluster from the model — explore databases and tables and query billions of rows. Requires host and credentials.",
    repoUrl: "https://github.com/ClickHouse/mcp-clickhouse",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-clickhouse",
    version: "latest",
    configSchema: {
      properties: {
        CLICKHOUSE_HOST: {
          type: "string",
          required: true,
          description: "ClickHouse host, e.g. my-cluster.clickhouse.cloud",
        },
        CLICKHOUSE_USER: {
          type: "string",
          required: true,
          description: "ClickHouse username, e.g. default",
        },
        CLICKHOUSE_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "ClickHouse password.",
        },
      },
    },
  },
  {
    // Node server (npm: @delorenj/mcp-server-trello). Manage Trello boards, lists
    // and cards. Needs a Trello API key + token.
    slug: "trello",
    name: "Trello",
    description:
      "Manage Trello from the model — read boards and lists, create and move cards, add comments and checklists. Requires a Trello API key and token.",
    repoUrl: "https://github.com/delorenj/mcp-server-trello",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @delorenj/mcp-server-trello@1.8.1",
    version: "1.8.1",
    configSchema: {
      properties: {
        TRELLO_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Trello API key (trello.com/power-ups/admin → your key).",
        },
        TRELLO_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Trello token (generated from your API key).",
        },
      },
    },
  },
  {
    // Node server (npm: @shopify/dev-mcp, official Shopify). Search Shopify dev
    // docs and introspect the Admin GraphQL schema. No API key.
    slug: "shopify-dev",
    name: "Shopify Dev",
    description:
      "Search Shopify developer documentation and introspect the Admin GraphQL schema from the model — build Shopify apps faster. No API key required.",
    repoUrl: "https://github.com/Shopify/dev-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @shopify/dev-mcp@1.14.7",
    version: "1.14.7",
    configSchema: { properties: {} },
  },
  {
    // Node server (npm: mcp-server-kubernetes). Manage a Kubernetes cluster —
    // list/describe/apply resources, logs, exec. Uses the box's kubeconfig.
    slug: "kubernetes",
    name: "Kubernetes",
    description:
      "Operate a Kubernetes cluster from the model — list and describe resources, read logs, and apply manifests. Uses a kubeconfig available in your box.",
    repoUrl: "https://github.com/Flux159/mcp-server-kubernetes",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-server-kubernetes@4.1.4",
    version: "4.1.4",
    configSchema: {
      properties: {
        KUBECONFIG: {
          type: "string",
          description: "Optional. Path to a kubeconfig file inside your box.",
        },
      },
    },
  },
  {
    // Python server (PyPI: mcp-reddit), run via uvx. Read Reddit — hot posts,
    // post details and comment trees. No API key.
    slug: "reddit",
    name: "Reddit",
    description:
      "Browse Reddit from the model — fetch hot posts from a subreddit, read a post's details and its comment tree. No API key required.",
    repoUrl: "https://github.com/adhikasp/mcp-reddit",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-reddit",
    version: "latest",
    configSchema: { properties: {} },
  },
  {
    // Node server (npm: @hubspot/mcp-server, official HubSpot). CRM contacts,
    // companies, deals, tickets and engagements. Needs a private-app token.
    slug: "hubspot",
    name: "HubSpot",
    description:
      "Work with your HubSpot CRM from the model — read and update contacts, companies, deals, tickets and engagements. Requires a HubSpot private-app access token.",
    repoUrl: "https://github.com/HubSpot/mcp-server-hubspot",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @hubspot/mcp-server@0.4.0",
    version: "0.4.0",
    configSchema: {
      properties: {
        // The package reads PRIVATE_APP_ACCESS_TOKEN (its README documents only
        // this name) — HUBSPOT_ACCESS_TOKEN was never picked up by the server.
        PRIVATE_APP_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "HubSpot private-app access token (pat-…) with the needed CRM scopes.",
        },
      },
    },
  },
  {
    // Node server (npm: @taazkareem/clickup-mcp-server). Tasks, lists, folders and
    // docs in ClickUp. Needs an API key + team ID.
    slug: "clickup",
    name: "ClickUp",
    description:
      "Manage ClickUp from the model — create and update tasks, browse lists and folders, and manage docs. Requires a ClickUp API key and team ID.",
    repoUrl: "https://github.com/taazkareem/clickup-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @taazkareem/clickup-mcp-server@0.14.5",
    version: "0.14.5",
    configSchema: {
      properties: {
        CLICKUP_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "ClickUp API key (ClickUp → Settings → Apps).",
        },
        CLICKUP_TEAM_ID: {
          type: "string",
          required: true,
          description: "Your ClickUp team (workspace) ID.",
        },
      },
    },
  },
  {
    // Node server (npm: mcp-discord). Read/post to Discord — channels, messages,
    // reactions. Needs a Discord bot token.
    slug: "discord",
    name: "Discord",
    description:
      "Read and post to Discord from the model — list channels, fetch and send messages, and add reactions. Requires a Discord bot token.",
    repoUrl: "https://github.com/barryyip0625/mcp-discord",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-discord@1.3.4",
    version: "1.3.4",
    configSchema: {
      properties: {
        DISCORD_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Discord bot token (Discord Developer Portal → your app → Bot).",
        },
      },
    },
  },
  {
    // Python server (PyPI: prometheus-mcp-server), run via uvx. Query Prometheus —
    // instant + range PromQL, list metrics. Needs the Prometheus URL.
    slug: "prometheus",
    name: "Prometheus",
    description:
      "Query Prometheus from the model — run PromQL (instant and range), list metrics and inspect targets. Requires your Prometheus server URL.",
    repoUrl: "https://github.com/pab1it0/prometheus-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx prometheus-mcp-server",
    version: "latest",
    configSchema: {
      properties: {
        PROMETHEUS_URL: {
          type: "string",
          required: true,
          description: "Prometheus base URL, e.g. https://prometheus.mycompany.com",
        },
      },
    },
  },
  {
    // Python server (PyPI: kagimcp, official Kagi), run via uvx. High-quality web
    // search + FastGPT answers via Kagi. Needs a Kagi API key.
    slug: "kagi",
    name: "Kagi Search",
    description:
      "Search the web via Kagi and get FastGPT answers from the model — high-quality, ad-free results. Requires a Kagi API key.",
    repoUrl: "https://github.com/kagisearch/kagimcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx kagimcp",
    version: "latest",
    configSchema: {
      properties: {
        KAGI_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Your Kagi API key (kagi.com → Settings → API).",
        },
      },
    },
  },
  {
    // Node server (npm: @coingecko/coingecko-mcp, official). Live crypto prices,
    // market data, coins and exchanges. Public API — no key required.
    slug: "coingecko",
    name: "CoinGecko",
    description:
      "Live cryptocurrency prices and market data via CoinGecko — coins, exchanges, historical charts and trending. No API key required (public API).",
    repoUrl: "https://github.com/coingecko/coingecko-typescript",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @coingecko/coingecko-mcp@7.1.0",
    version: "7.1.0",
    configSchema: { properties: {} },
  },
  {
    // Node server (npm: @programcomputer/nasa-mcp-server). NASA open APIs — APOD,
    // Mars rover photos, NEO asteroids, EPIC imagery. Needs a (free) NASA API key.
    slug: "nasa",
    name: "NASA",
    description:
      "Access NASA's open APIs from the model — Astronomy Picture of the Day, Mars rover photos, near-Earth asteroids, and Earth imagery. Requires a free NASA API key.",
    repoUrl: "https://github.com/ProgramComputer/NASA-MCP-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @programcomputer/nasa-mcp-server@1.0.14",
    version: "1.0.14",
    configSchema: {
      properties: {
        NASA_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Your NASA API key (free at api.nasa.gov).",
        },
      },
    },
  },
  {
    // Node server (npm: @pinecone-database/mcp, official Pinecone). Upsert +
    // semantic search over a Pinecone vector index. Needs a Pinecone API key.
    slug: "pinecone",
    name: "Pinecone",
    description:
      "Store and semantically search vectors in Pinecone from the model — upsert records, query by meaning, and manage indexes for long-term memory/RAG. Requires a Pinecone API key.",
    repoUrl: "https://github.com/pinecone-io/pinecone-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @pinecone-database/mcp@0.3.0",
    version: "0.3.0",
    configSchema: {
      properties: {
        PINECONE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Your Pinecone API key (app.pinecone.io → API Keys).",
        },
      },
    },
  },
  {
    // Python server (PyPI: mcp-neo4j-cypher, official Neo4j), run via uvx. Read +
    // write a Neo4j graph with Cypher. Needs a Bolt URL + credentials.
    slug: "neo4j",
    name: "Neo4j",
    description:
      "Query and update a Neo4j graph database from the model — run read and write Cypher and inspect the schema. Requires a Bolt URL and credentials.",
    repoUrl: "https://github.com/neo4j-contrib/mcp-neo4j",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-neo4j-cypher",
    version: "latest",
    configSchema: {
      properties: {
        NEO4J_URI: {
          type: "string",
          required: true,
          description: "Neo4j Bolt URL, e.g. neo4j+s://xxxx.databases.neo4j.io",
        },
        NEO4J_USERNAME: {
          type: "string",
          required: true,
          description: "Neo4j username, e.g. neo4j",
        },
        NEO4J_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Neo4j password.",
        },
      },
    },
  },
  {
    // Python server (PyPI: mcp-server-milvus, by Zilliz), run via uvx. Vector
    // search + collection management on Milvus. Needs the Milvus URI.
    slug: "milvus",
    name: "Milvus",
    description:
      "Search and manage a Milvus vector database from the model — semantic + full-text search, collection management, and inserts. Requires a Milvus URI.",
    repoUrl: "https://github.com/zilliztech/mcp-server-milvus",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-server-milvus --milvus-uri $MILVUS_URI",
    version: "latest",
    configSchema: {
      properties: {
        MILVUS_URI: {
          type: "string",
          required: true,
          description: "Milvus endpoint, e.g. http://localhost:19530 or a Zilliz Cloud URI.",
        },
        MILVUS_TOKEN: {
          type: "string",
          secret: true,
          description: "Optional. Milvus/Zilliz auth token.",
        },
      },
    },
  },
  {
    // Node server (npm: @netlify/mcp, official Netlify). Manage Netlify sites,
    // deploys, env vars and functions. Needs a Netlify personal access token.
    slug: "netlify",
    name: "Netlify",
    description:
      "Manage Netlify from the model — list sites and deploys, read build logs, and manage environment variables. Requires a Netlify personal access token.",
    repoUrl: "https://github.com/netlify/netlify-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @netlify/mcp@1.15.1",
    version: "1.15.1",
    configSchema: {
      properties: {
        NETLIFY_AUTH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Netlify personal access token (app.netlify.com → User settings → Applications).",
        },
      },
    },
  },
  {
    // Node server (npm: @digitalocean/mcp, official DigitalOcean). Manage droplets,
    // apps, databases and more. Needs a DigitalOcean API token.
    slug: "digitalocean",
    name: "DigitalOcean",
    description:
      "Manage DigitalOcean from the model — droplets, App Platform apps, managed databases, and account resources. Requires a DigitalOcean API token.",
    repoUrl: "https://github.com/digitalocean/digitalocean-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @digitalocean/mcp@1.0.68",
    version: "1.0.68",
    configSchema: {
      properties: {
        DIGITALOCEAN_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "DigitalOcean API token (cloud.digitalocean.com → API → Tokens).",
        },
      },
    },
  },
  {
    // Node server (npm: mcp-searxng). Meta-search via a SearXNG instance — private,
    // aggregated results. No API key; you point it at a SearXNG URL.
    slug: "searxng",
    name: "SearXNG",
    description:
      "Private meta-search via a SearXNG instance — aggregate results from many engines with no tracking. No API key; requires a SearXNG instance URL.",
    repoUrl: "https://github.com/ihor-sokoliuk/mcp-searxng",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-searxng@2.1.0",
    version: "2.1.0",
    configSchema: {
      properties: {
        SEARXNG_URL: {
          type: "string",
          required: true,
          description: "Your SearXNG instance URL, e.g. https://searx.example.com",
        },
      },
    },
  },

  {
    // LOCAL tool: runs on the USER's machine via `ctx7 connect`, not in a box.
    // blender-mcp bridges to the BlenderMCP add-on socket (localhost:9876), which
    // only the user's own machine can reach — hence hostMode "local".
    slug: "blender",
    name: "Blender",
    description:
      "Drive Blender from your LLM — create/edit 3D scenes, objects, and materials, and run Python inside Blender. Runs locally via the TwinMCP agent; requires the BlenderMCP add-on installed and running in Blender.",
    repoUrl: "https://github.com/ahujasid/blender-mcp",
    runtime: "python",
    installCmd: "true",
    startCmd: "uvx blender-mcp",
    version: "latest",
    hostMode: "local",
    configSchema: { properties: {} },
  },
  {
    // LOCAL tool: runs on the USER's machine via `ctx7 connect`, where Revit is.
    // Bridges the LLM to a Revit BIM model; the model never leaves the machine.
    // Demo mode ships a built-in sample model (zero-config); live mode talks to
    // the pyRevit listener (see /revit-mcp).
    slug: "revit",
    name: "Revit",
    description:
      "Query your Revit BIM model from your LLM — element queries, quantities/take-offs, and fire-rating & accessibility checks. Runs locally via the TwinMCP agent, so your model never leaves your machine. Ships with a built-in demo model; set REVIT_MCP_MODE=live to connect a real Revit via the pyRevit listener.",
    repoUrl: "https://github.com/kestendzhievah-cyber/TwinMCP/tree/main/revit-mcp",
    runtime: "python",
    installCmd: "true",
    startCmd:
      "uvx --from git+https://github.com/kestendzhievah-cyber/TwinMCP.git@main#subdirectory=revit-mcp revit-mcp",
    version: "0.1.0",
    hostMode: "local",
    configSchema: {
      properties: {
        REVIT_MCP_MODE: {
          type: "string",
          description:
            '"demo" (built-in sample model, default) or "live" (real Revit via the pyRevit listener).',
        },
        REVIT_HOST: {
          type: "string",
          description: "Revit listener host for live mode (default 127.0.0.1).",
        },
        REVIT_PORT: {
          type: "string",
          description: "Revit listener port for live mode (default 8765).",
        },
      },
    },
  },

  // ——— Marketing stack (SEO / analytics / commerce / CMS) — box servers ———
  {
    // Node server (npm: shopify-mcp, community GeLi2001). Store DATA over the
    // Admin GraphQL API — products, orders, customers — complementing
    // shopify-dev (docs/schema only, no store access).
    slug: "shopify",
    name: "Shopify",
    description:
      "Work with your Shopify store from the model — search, create and update products and variants, read and update orders, and look up customers. Requires an Admin API access token.",
    repoUrl: "https://github.com/GeLi2001/shopify-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y shopify-mcp@1.0.8",
    version: "1.0.8",
    configSchema: {
      properties: {
        SHOPIFY_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Admin API access token of a custom app (shpat_…) with the product/order/customer scopes.",
        },
        MYSHOPIFY_DOMAIN: {
          type: "string",
          required: true,
          description: "Your store's myshopify domain, e.g. my-store.myshopify.com",
        },
      },
    },
  },
  {
    // Node server (npm: @automattic/mcp-wordpress-remote, official Automattic).
    // Proxy to a WordPress site over its REST API with an application password;
    // richer tools when the site runs Automattic's `wordpress-mcp` plugin.
    slug: "wordpress",
    name: "WordPress",
    description:
      "Manage a WordPress site from the model — read, create and update posts and pages, browse media and users. Works with an application password; richer tools with the WordPress MCP plugin installed.",
    repoUrl: "https://github.com/Automattic/mcp-wordpress-remote",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @automattic/mcp-wordpress-remote@0.5.4",
    version: "0.5.4",
    configSchema: {
      properties: {
        WP_API_URL: {
          type: "string",
          required: true,
          description: "Your WordPress site URL, e.g. https://www.example.com/",
        },
        WP_API_USERNAME: {
          type: "string",
          required: true,
          description: "WordPress username the server acts as.",
        },
        WP_API_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Application password for that user (WP admin → Users → Profile → Application Passwords).",
        },
      },
    },
  },
  {
    // Python server (PyPI: analytics-mcp, official Google). GA4 via the Data +
    // Admin APIs. Google's libs only accept a credentials FILE, so the pasted
    // JSON key is written to /tmp at start, then exported as
    // GOOGLE_APPLICATION_CREDENTIALS. NOTE: this write-then-start pattern is
    // new in the catalogue — smoke-test one install on a real box before
    // demoing to a client.
    slug: "google-analytics",
    name: "Google Analytics",
    description:
      "Query GA4 from the model — accounts and properties, core and realtime reports, funnels, custom dimensions. Requires a Google Cloud service-account key with read access to the property.",
    repoUrl: "https://github.com/googleanalytics/google-analytics-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd:
      "printf '%s' \"$GA_SERVICE_ACCOUNT_JSON\" > /tmp/ga-sa.json && GOOGLE_APPLICATION_CREDENTIALS=/tmp/ga-sa.json uvx analytics-mcp",
    version: "latest",
    configSchema: {
      properties: {
        GA_SERVICE_ACCOUNT_JSON: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Full JSON key of a Google Cloud service account added to your GA4 property (Viewer role).",
        },
        GOOGLE_CLOUD_PROJECT: {
          type: "string",
          required: true,
          description: "The Google Cloud project ID the service account belongs to.",
        },
      },
    },
  },
  {
    // Node server (npm: mcp-server-gsc, community). Search Console analytics —
    // clicks/impressions/CTR/position by query, page, country, device, with
    // regex filters and quick-wins detection. Same service-account file
    // pattern as google-analytics above (smoke-test before demoing).
    slug: "search-console",
    name: "Google Search Console",
    description:
      "Search Console analytics from the model — clicks, impressions, CTR and positions by query, page, country or device, with regex filters and quick-win detection. Requires a service-account key added to the property.",
    repoUrl: "https://github.com/ahonn/mcp-server-gsc",
    runtime: "node",
    installCmd: "true",
    startCmd:
      "printf '%s' \"$GSC_SERVICE_ACCOUNT_JSON\" > /tmp/gsc-sa.json && GOOGLE_APPLICATION_CREDENTIALS=/tmp/gsc-sa.json npx -y mcp-server-gsc@0.3.0",
    version: "0.3.0",
    configSchema: {
      properties: {
        GSC_SERVICE_ACCOUNT_JSON: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Full JSON key of a Google Cloud service account added as a user of the Search Console property.",
        },
      },
    },
  },
  {
    // Node server (npm: dataforseo-mcp-server, official DataForSEO). Live SERPs,
    // keyword volume, backlinks, on-page audits and domain analytics over the
    // DataForSEO API (pay-as-you-go credentials).
    slug: "dataforseo",
    name: "DataForSEO",
    description:
      "SEO data from the model — live SERPs, keyword search volume, backlinks, on-page audits and domain analytics via the DataForSEO API. Requires DataForSEO API credentials (pay-as-you-go).",
    repoUrl: "https://github.com/dataforseo/mcp-server-typescript",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y dataforseo-mcp-server@3.1.3",
    version: "3.1.3",
    configSchema: {
      properties: {
        DATAFORSEO_USERNAME: {
          type: "string",
          required: true,
          description: "DataForSEO API login (app.dataforseo.com → API Access).",
        },
        DATAFORSEO_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "DataForSEO API password (not your dashboard password).",
        },
      },
    },
  },
  // ── Added 2026-12-19: vendor-maintained servers with a brand mark ──
  {
    // Node server (npm: @mapbox/mcp-server, official Mapbox). Geocoding,
    // directions, isochrones, POI search and static maps over the Mapbox APIs.
    slug: "mapbox",
    name: "Mapbox",
    description:
      "Location tools from Mapbox — geocoding and reverse geocoding, directions and travel times, isochrones, points of interest and static map images. Requires a Mapbox access token.",
    repoUrl: "https://github.com/mapbox/mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @mapbox/mcp-server@0.20.0",
    version: "0.20.0",
    configSchema: {
      properties: {
        MAPBOX_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Mapbox access token (account.mapbox.com → Tokens).",
        },
      },
    },
  },
  {
    // Node server (npm: resend-mcp, official Resend). Send and schedule emails,
    // manage contacts, audiences and domains.
    slug: "resend",
    name: "Resend",
    description:
      "Send and schedule emails with Resend, and manage contacts, audiences, broadcasts and sending domains. Requires a Resend API key.",
    repoUrl: "https://github.com/resend/resend-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y resend-mcp@2.39.1",
    version: "2.39.1",
    configSchema: {
      properties: {
        RESEND_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Resend API key (resend.com → API Keys), starts with re_.",
        },
      },
    },
  },
  {
    // Node server (npm: @contentful/mcp-server, official Contentful). Content
    // types, entries and assets of a space, through the Management API.
    slug: "contentful",
    name: "Contentful",
    description:
      "Manage Contentful content — read and edit content types, entries and assets, and publish them, in one space and environment. Requires a Contentful management token.",
    repoUrl: "https://github.com/contentful/contentful-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @contentful/mcp-server@1.24.11",
    version: "1.24.11",
    configSchema: {
      properties: {
        CONTENTFUL_MANAGEMENT_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Contentful personal access token (Settings → CMA tokens).",
        },
        SPACE_ID: {
          type: "string",
          required: true,
          description: "Contentful space ID (Settings → General settings).",
        },
        ENVIRONMENT_ID: {
          type: "string",
          description: "Environment within the space (default: master).",
        },
      },
    },
  },
  {
    // Node server (npm: @postman/postman-mcp-server, official Postman).
    // Workspaces, collections, environments and APIs through the Postman API.
    slug: "postman",
    name: "Postman",
    description:
      "Work with Postman from the model — list and edit workspaces, collections, requests and environments through the Postman API. Requires a Postman API key.",
    repoUrl: "https://github.com/postmanlabs/postman-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @postman/postman-mcp-server@2.15.0",
    version: "2.15.0",
    configSchema: {
      properties: {
        POSTMAN_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Postman API key (postman.com → Settings → API keys), starts with PMAK-.",
        },
      },
    },
  },
  {
    // Node server (npm: @benborla29/mcp-server-mysql). Read-only SQL by
    // default: write operations stay off unless ALLOW_*_OPERATION is set.
    slug: "mysql",
    name: "MySQL",
    description:
      "Query a MySQL database — inspect schemas and run read-only SQL (writes are disabled). Requires a MySQL host the box can reach and a database user.",
    repoUrl: "https://github.com/benborla/mcp-server-mysql",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @benborla29/mcp-server-mysql@2.0.9",
    version: "2.0.9",
    configSchema: {
      properties: {
        MYSQL_HOST: {
          type: "string",
          required: true,
          description: "Database host reachable from the internet, e.g. db.example.com.",
        },
        MYSQL_PORT: { type: "string", description: "Port (default: 3306)." },
        MYSQL_USER: {
          type: "string",
          required: true,
          description: "Database user (a read-only user is best).",
        },
        MYSQL_PASS: {
          type: "string",
          required: true,
          secret: true,
          description: "Password of that database user.",
        },
        MYSQL_DB: {
          type: "string",
          description: "Database to use (all databases the user can see when empty).",
        },
      },
    },
  },
  {
    // Python server (PyPI: mcp-atlassian), run via uvx. Jira and Confluence,
    // Cloud or Server/Data Center; Confluence is enabled only when configured.
    slug: "atlassian",
    name: "Jira & Confluence",
    description:
      "Atlassian Jira and Confluence — search, create and update Jira issues, and search, read and edit Confluence pages. Requires an Atlassian API token.",
    repoUrl: "https://github.com/sooperset/mcp-atlassian",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-atlassian@0.24.10",
    version: "0.24.10",
    configSchema: {
      properties: {
        JIRA_URL: {
          type: "string",
          required: true,
          description: "Jira site URL, e.g. https://your-company.atlassian.net.",
        },
        JIRA_USERNAME: {
          type: "string",
          required: true,
          description: "Email of your Atlassian account.",
        },
        JIRA_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Atlassian API token (id.atlassian.com → Security → API tokens).",
        },
        CONFLUENCE_URL: {
          type: "string",
          description:
            "Confluence URL, e.g. https://your-company.atlassian.net/wiki (leave empty for Jira only).",
        },
        CONFLUENCE_USERNAME: {
          type: "string",
          description: "Email of your Atlassian account (for Confluence).",
        },
        CONFLUENCE_API_TOKEN: {
          type: "string",
          secret: true,
          description: "Atlassian API token for Confluence (the same token works).",
        },
      },
    },
  },
  {
    // Python server (PyPI: mcp-server-odoo), run via uvx. Search, read, create
    // and update Odoo records over XML-RPC; works on a standard Odoo instance,
    // the "MCP Server" Odoo module adds per-model access control.
    slug: "odoo",
    name: "Odoo",
    description:
      "Work with Odoo records — search and read customers, products, invoices and any other model, and create or update records. Requires an Odoo URL and an API key. On Odoo Online, the external API needs the Custom plan.",
    repoUrl: "https://github.com/ivnvxd/mcp-server-odoo",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-server-odoo@0.9.0",
    version: "0.9.0",
    configSchema: {
      properties: {
        ODOO_URL: {
          type: "string",
          required: true,
          description: "Odoo instance URL, e.g. https://your-company.odoo.com.",
        },
        ODOO_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Odoo API key (Preferences → Account Security → New API Key).",
        },
        ODOO_USER: {
          type: "string",
          description:
            "Login of the user the API key belongs to. Needed with ODOO_YOLO on Odoo 18 and older (XML-RPC); optional on Odoo 19+.",
        },
        ODOO_YOLO: {
          type: "string",
          description:
            'Only for Odoo Online, or any instance without the MCP Server module: "read" for read-only access, "true" for read and write. Leave empty when the module is installed: its per-model permissions then apply.',
        },
        ODOO_DB: {
          type: "string",
          description: "Database name (only when the instance hosts several).",
        },
      },
    },
  },
  {
    // Python server (PyPI: meilisearch-mcp, official Meilisearch), run via uvx.
    // Indexes, documents, search and settings of a Meilisearch instance.
    slug: "meilisearch",
    name: "Meilisearch",
    description:
      "Search and manage a Meilisearch instance — create indexes, add and search documents, and adjust settings and API keys. Requires a Meilisearch URL the box can reach.",
    repoUrl: "https://github.com/meilisearch/meilisearch-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx meilisearch-mcp@0.7.0",
    version: "0.7.0",
    configSchema: {
      properties: {
        MEILI_HTTP_ADDR: {
          type: "string",
          required: true,
          description: "Meilisearch URL, e.g. https://ms-xxxx.meilisearch.io.",
        },
        MEILI_MASTER_KEY: {
          type: "string",
          secret: true,
          description: "Master or admin API key (empty for an instance without a key).",
        },
      },
    },
  },
  // ── Added 2026-12-19 (second batch) ──
  {
    // npm: @llmindset/hf-mcp-server, the Hugging Face team's server.
    slug: "huggingface",
    name: "Hugging Face",
    description:
      "Search the Hugging Face Hub — models, datasets, Spaces and papers — read model and dataset cards, and search the Hugging Face docs. A token raises rate limits and unlocks private repos.",
    repoUrl: "https://github.com/evalstate/hf-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @llmindset/hf-mcp-server@0.5.8",
    version: "0.5.8",
    configSchema: {
      properties: {
        DEFAULT_HF_TOKEN: {
          type: "string",
          secret: true,
          description:
            "Hugging Face access token (huggingface.co → Settings → Access Tokens), read access is enough.",
        },
      },
    },
  },
  {
    // npm: @mailgun/mcp-server, official Mailgun.
    slug: "mailgun",
    name: "Mailgun",
    description:
      "Send emails through Mailgun and read delivery data — domains, events, logs, bounces and sending statistics. Requires a Mailgun API key.",
    repoUrl: "https://github.com/mailgun/mailgun-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @mailgun/mcp-server@2.5.0",
    version: "2.5.0",
    configSchema: {
      properties: {
        MAILGUN_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Mailgun API key (Mailgun → API Security).",
        },
        MAILGUN_API_REGION: {
          type: "string",
          description: "us (default) or eu, where your Mailgun account is hosted.",
        },
      },
    },
  },
  {
    // npm: @circleci/mcp-server-circleci, official CircleCI.
    slug: "circleci",
    name: "CircleCI",
    description:
      "Work with CircleCI pipelines — find why a build failed from its logs, spot flaky tests, check pipeline status and rerun workflows. Requires a CircleCI personal API token.",
    repoUrl: "https://github.com/CircleCI-Public/mcp-server-circleci",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @circleci/mcp-server-circleci@0.21.0",
    version: "0.21.0",
    configSchema: {
      properties: {
        CIRCLECI_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "CircleCI personal API token (User Settings → Personal API Tokens).",
        },
        CIRCLECI_BASE_URL: {
          type: "string",
          description:
            "Only for CircleCI server (self-hosted): its URL. Leave empty for circleci.com.",
        },
      },
    },
  },
  {
    // npm: @winor30/mcp-server-datadog.
    slug: "datadog",
    name: "Datadog",
    description:
      "Query Datadog — incidents, monitors, logs, metrics, traces, dashboards and hosts. Requires a Datadog API key and application key.",
    repoUrl: "https://github.com/winor30/mcp-server-datadog",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @winor30/mcp-server-datadog@1.8.0",
    version: "1.8.0",
    configSchema: {
      properties: {
        DATADOG_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Datadog API key (Organization Settings → API Keys).",
        },
        DATADOG_APP_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Datadog application key (Organization Settings → Application Keys).",
        },
        DATADOG_SITE: {
          type: "string",
          description: "Your Datadog site, e.g. datadoghq.eu (default: datadoghq.com).",
        },
      },
    },
  },
  {
    // npm: @influxdata/influxdb3-mcp-server, official InfluxData.
    slug: "influxdb",
    name: "InfluxDB",
    description:
      "Query and manage InfluxDB 3 — run SQL over time series, list databases and measurements, and write data. Requires an InfluxDB 3 Core or Enterprise URL and token.",
    repoUrl: "https://github.com/influxdata/influxdb3_mcp_server",
    runtime: "node",
    installCmd: "true",
    startCmd:
      "INFLUX_DB_PRODUCT_TYPE=${INFLUX_DB_PRODUCT_TYPE:-core} npx -y @influxdata/influxdb3-mcp-server@2.1.0",
    version: "2.1.0",
    configSchema: {
      properties: {
        INFLUX_DB_INSTANCE_URL: {
          type: "string",
          required: true,
          description: "URL of the InfluxDB 3 instance, reachable from the internet.",
        },
        INFLUX_DB_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "InfluxDB 3 token (influxdb3 create token).",
        },
        INFLUX_DB_PRODUCT_TYPE: { type: "string", description: "core (default) or enterprise." },
      },
    },
  },
  {
    // npm: @paddle/paddle-mcp, official Paddle; destructive tools left out.
    slug: "paddle",
    name: "Paddle",
    description:
      "Manage Paddle Billing — products, prices, customers, subscriptions, transactions and reports (no destructive tools). Requires a Paddle API key and the environment it belongs to.",
    repoUrl: "https://github.com/PaddleHQ/paddle-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @paddle/paddle-mcp@0.1.6 --tools=non-destructive",
    version: "0.1.6",
    configSchema: {
      properties: {
        PADDLE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Paddle API key (Paddle → Developer tools → Authentication).",
        },
        PADDLE_ENVIRONMENT: {
          type: "string",
          required: true,
          description: "sandbox to test, production for live data.",
        },
      },
    },
  },
  {
    // npm: @xeroapi/xero-mcp-server, official Xero.
    slug: "xero",
    name: "Xero",
    description:
      "Work with Xero accounting — contacts, invoices, quotes, payments, bank transactions, accounts and reports such as profit and loss. Requires a Xero Custom Connection.",
    repoUrl: "https://github.com/XeroAPI/xero-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @xeroapi/xero-mcp-server@0.0.18",
    version: "0.0.18",
    configSchema: {
      properties: {
        XERO_CLIENT_ID: {
          type: "string",
          required: true,
          description: "Client ID of your Xero Custom Connection (developer.xero.com → My Apps).",
        },
        XERO_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Client secret of that Custom Connection.",
        },
      },
    },
  },
  {
    // npm: argocd-mcp, from argoproj-labs.
    slug: "argocd",
    name: "Argo CD",
    description:
      "Manage Argo CD applications — list and inspect apps, see their resources, events and logs, and sync them. Requires an Argo CD URL and API token.",
    repoUrl: "https://github.com/argoproj-labs/mcp-for-argocd",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y argocd-mcp@0.9.0 stdio",
    version: "0.9.0",
    configSchema: {
      properties: {
        ARGOCD_BASE_URL: {
          type: "string",
          required: true,
          description: "Argo CD URL reachable from the internet, e.g. https://argocd.example.com.",
        },
        ARGOCD_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Argo CD API token (Settings → Accounts → Generate token).",
        },
      },
    },
  },
  {
    // npm: @cloudinary/asset-management-mcp, official Cloudinary.
    slug: "cloudinary",
    name: "Cloudinary",
    description:
      "Manage Cloudinary media — upload, search, tag, rename and delete images and videos, and organise folders. Requires your Cloudinary cloud name, API key and API secret.",
    repoUrl: "https://github.com/cloudinary/asset-management-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @cloudinary/asset-management-mcp@0.11.13 start",
    version: "0.11.13",
    configSchema: {
      properties: {
        CLOUDINARY_CLOUD_NAME: {
          type: "string",
          required: true,
          description: "Cloud name (Cloudinary console → Dashboard).",
        },
        CLOUDINARY_API_KEY: {
          type: "string",
          required: true,
          description: "API key (Settings → API Keys).",
        },
        CLOUDINARY_API_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "API secret (Settings → API Keys).",
        },
      },
    },
  },
  {
    // npm: @aashari/mcp-server-atlassian-bitbucket.
    slug: "bitbucket",
    name: "Bitbucket",
    description:
      "Work with Bitbucket Cloud — browse workspaces and repositories, read code and diffs, and review, comment on and create pull requests. Requires an Atlassian API token.",
    repoUrl: "https://github.com/aashari/mcp-server-atlassian-bitbucket",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @aashari/mcp-server-atlassian-bitbucket@3.1.0",
    version: "3.1.0",
    configSchema: {
      properties: {
        ATLASSIAN_USER_EMAIL: {
          type: "string",
          required: true,
          description: "Email of your Atlassian account.",
        },
        ATLASSIAN_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Atlassian API token with Bitbucket scopes (id.atlassian.com → Security → API tokens).",
        },
        BITBUCKET_DEFAULT_WORKSPACE: {
          type: "string",
          description: "Workspace used when none is given.",
        },
      },
    },
  },
  {
    // npm: mcp-mailtrap, official Mailtrap.
    slug: "mailtrap",
    name: "Mailtrap",
    description:
      "Send emails through Mailtrap, test them in a sandbox inbox, and manage templates, sending domains and statistics. Requires a Mailtrap API token.",
    repoUrl: "https://github.com/mailtrap/mailtrap-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-mailtrap@0.14.1",
    version: "0.14.1",
    configSchema: {
      properties: {
        MAILTRAP_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Mailtrap API token (Settings → API Tokens).",
        },
        DEFAULT_FROM_EMAIL: {
          type: "string",
          description: "Default sender address, on a domain verified in Mailtrap.",
        },
        MAILTRAP_ACCOUNT_ID: {
          type: "string",
          description: "Account ID, needed for templates, stats, logs and sandboxes.",
        },
        MAILTRAP_TEST_INBOX_ID: {
          type: "string",
          description: "Sandbox inbox ID, for sending test emails.",
        },
      },
    },
  },
  {
    // npm: @rollbar/mcp-server, official Rollbar.
    slug: "rollbar",
    name: "Rollbar",
    description:
      "Investigate errors in Rollbar — list top items, read occurrences with stack traces, check deploys and update item status. Requires a Rollbar access token.",
    repoUrl: "https://github.com/rollbar/rollbar-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @rollbar/mcp-server@0.10.0",
    version: "0.10.0",
    configSchema: {
      properties: {
        ROLLBAR_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Rollbar project access token with read scope (Project → Settings → Access Tokens).",
        },
      },
    },
  },
  {
    // PyPI: pagerduty-mcp, official PagerDuty; read-only unless write tools are enabled.
    slug: "pagerduty",
    name: "PagerDuty",
    description:
      "Look into PagerDuty — incidents, services, on-call schedules, escalation policies and teams (read-only). Requires a PagerDuty user API token.",
    repoUrl: "https://github.com/PagerDuty/pagerduty-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx pagerduty-mcp@1.1.0",
    version: "1.1.0",
    configSchema: {
      properties: {
        PAGERDUTY_USER_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description:
            "PagerDuty user API token (My Profile → User Settings → Create API User Token).",
        },
        PAGERDUTY_API_HOST: {
          type: "string",
          description: "https://api.eu.pagerduty.com for an EU account (default: the US API).",
        },
      },
    },
  },
  {
    // PyPI: couchbase-mcp-server, official Couchbase.
    slug: "couchbase",
    name: "Couchbase",
    description:
      "Query a Couchbase cluster — list buckets, scopes and collections, read documents and run SQL++ queries. Requires a connection string and database credentials.",
    repoUrl: "https://github.com/couchbase/mcp-server-couchbase",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx couchbase-mcp-server@1.1.1",
    version: "1.1.1",
    configSchema: {
      properties: {
        CB_CONNECTION_STRING: {
          type: "string",
          required: true,
          description: "Connection string, e.g. couchbases://cb.xxxx.cloud.couchbase.com.",
        },
        CB_USERNAME: { type: "string", required: true, description: "Database access username." },
        CB_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Password of that database user.",
        },
      },
    },
  },
  {
    // PyPI: opensearch-mcp-server-py, from the OpenSearch project.
    slug: "opensearch",
    name: "OpenSearch",
    description:
      "Search and inspect an OpenSearch cluster — list indices and mappings, run searches, and check cluster health and shards. Requires an OpenSearch URL the box can reach.",
    repoUrl: "https://github.com/opensearch-project/opensearch-mcp-server-py",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx opensearch-mcp-server-py@0.12.0",
    version: "0.12.0",
    configSchema: {
      properties: {
        OPENSEARCH_URL: {
          type: "string",
          required: true,
          description: "Cluster URL, e.g. https://search.example.com:9200.",
        },
        OPENSEARCH_USERNAME: { type: "string", description: "Username for basic auth." },
        OPENSEARCH_PASSWORD: {
          type: "string",
          secret: true,
          description: "Password for basic auth.",
        },
      },
    },
  },
  {
    // PyPI: mcp-server-appwrite, official Appwrite.
    slug: "appwrite",
    name: "Appwrite",
    description:
      "Manage an Appwrite project — databases and documents, users, teams, storage and functions. Requires an Appwrite project ID and API key.",
    repoUrl: "https://github.com/appwrite/mcp-for-api",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-server-appwrite@3.2.3",
    version: "3.2.3",
    configSchema: {
      properties: {
        APPWRITE_PROJECT_ID: {
          type: "string",
          required: true,
          description: "Project ID (Appwrite console → project → Settings).",
        },
        APPWRITE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Project API key with the scopes you need (Overview → API Keys).",
        },
        APPWRITE_ENDPOINT: {
          type: "string",
          description:
            "API endpoint, e.g. https://fra.cloud.appwrite.io/v1 or your self-hosted URL.",
        },
      },
    },
  },
  {
    // PyPI: zotero-mcp-server, through the Zotero web API.
    slug: "zotero",
    name: "Zotero",
    description:
      "Search your Zotero library — find papers, read metadata, notes, annotations and full text, and manage collections and tags. Requires a Zotero API key and your library ID.",
    repoUrl: "https://github.com/54yyyu/zotero-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx zotero-mcp-server@0.18.0 serve",
    version: "0.18.0",
    configSchema: {
      properties: {
        ZOTERO_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Zotero API key (zotero.org/settings/security → Applications).",
        },
        ZOTERO_LIBRARY_ID: {
          type: "string",
          required: true,
          description: "Your numeric userID, shown on that same page (or a group ID).",
        },
        ZOTERO_LIBRARY_TYPE: { type: "string", description: "user (default) or group." },
      },
    },
  },
  {
    // PyPI: jupyter-mcp-server, from Datalayer. 2.2.7 imports httpx without
    // declaring it, hence --with httpx.
    slug: "jupyter",
    name: "Jupyter",
    description:
      "Drive a Jupyter server — open notebooks, read and edit cells, run code and read the outputs. Requires a Jupyter server URL the box can reach.",
    repoUrl: "https://github.com/datalayer/jupyter-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with httpx jupyter-mcp-server@2.2.7",
    version: "2.2.7",
    configSchema: {
      properties: {
        JUPYTER_URL: {
          type: "string",
          required: true,
          description: "Jupyter server URL, e.g. https://jupyter.example.com.",
        },
        JUPYTER_TOKEN: { type: "string", secret: true, description: "Jupyter server token." },
      },
    },
  },
  {
    // PyPI: mcp-grafana, official Grafana.
    slug: "grafana",
    name: "Grafana",
    description:
      "Explore Grafana — search dashboards, query Prometheus and Loki data sources, read alerts and incidents, and look at on-call schedules. Requires a Grafana URL and service account token.",
    repoUrl: "https://github.com/grafana/mcp-grafana",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-grafana@2.10.0",
    version: "2.10.0",
    configSchema: {
      properties: {
        GRAFANA_URL: {
          type: "string",
          required: true,
          description: "Grafana URL, e.g. https://your-stack.grafana.net.",
        },
        GRAFANA_SERVICE_ACCOUNT_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Service account token (Administration → Service accounts).",
        },
      },
    },
  },
  // ── Added 2026-12-20 (niche batch) ──
  {
    // npm: @fanyangmeng/ghost-mcp, Ghost Admin API.
    slug: "ghost",
    name: "Ghost",
    description:
      "Run a Ghost publication from the model — posts, pages, tags, members, newsletters, tiers, offers and webhooks through the Ghost Admin API. Requires your site URL and an Admin API key.",
    repoUrl: "https://www.npmjs.com/package/@fanyangmeng/ghost-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @fanyangmeng/ghost-mcp@0.2.0",
    version: "0.2.0",
    configSchema: {
      properties: {
        GHOST_API_URL: {
          type: "string",
          required: true,
          description: "Your Ghost site URL, e.g. https://blog.example.com.",
        },
        GHOST_ADMIN_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Admin API key of a custom integration (Ghost Admin → Settings → Integrations).",
        },
        GHOST_API_VERSION: {
          type: "string",
          description: "Admin API version, e.g. v5.0 (default).",
        },
      },
    },
  },
  {
    // npm: @directus/content-mcp, official Directus.
    slug: "directus",
    name: "Directus",
    description:
      "Read and edit the content of a Directus project — collections, items, files, flows and the data model — with the permissions of the token you give it. Requires a Directus URL and token.",
    repoUrl: "https://github.com/directus/mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @directus/content-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        DIRECTUS_URL: {
          type: "string",
          required: true,
          description: "URL of your Directus project, reachable from the internet.",
        },
        DIRECTUS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Static token of a Directus user (User Directory → user → Token).",
        },
      },
    },
  },
  {
    // npm: plausible-mcp-server.
    slug: "plausible",
    name: "Plausible Analytics",
    description:
      "Ask Plausible Analytics about your traffic — visitors, pageviews, sources, pages, countries, devices and goals over any period, for Plausible Cloud or a self-hosted instance. Requires a Stats API key.",
    repoUrl: "https://github.com/friendlygeorge/plausible-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y plausible-mcp-server@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        PLAUSIBLE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Stats API key (Plausible → Account settings → API Keys).",
        },
        PLAUSIBLE_API_BASE: {
          type: "string",
          description: "Only for a self-hosted Plausible: its URL. Leave empty for plausible.io.",
        },
      },
    },
  },
  {
    // npm: deepl-mcp-server, official DeepL.
    slug: "deepl",
    name: "DeepL",
    description:
      "Translate and rephrase text with DeepL — choose source and target languages, formality and glossaries, and list supported languages. Requires a DeepL API key (Free or Pro).",
    repoUrl: "https://github.com/DeepL/deepl-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y deepl-mcp-server@1.3.16",
    version: "1.3.16",
    configSchema: {
      properties: {
        DEEPL_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "DeepL API key (deepl.com → Account → API Keys).",
        },
      },
    },
  },
  {
    // npm: webflow-mcp-server, official Webflow.
    slug: "webflow",
    name: "Webflow",
    description:
      "Manage Webflow sites — CMS collections and items, pages and their SEO settings, custom code and publishing. Requires a Webflow site API token.",
    repoUrl: "https://github.com/webflow/mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y webflow-mcp-server@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        WEBFLOW_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Site API token (Webflow → Site settings → Apps & integrations → API access).",
        },
      },
    },
  },
  {
    // npm: @makeplane/plane-mcp-server, official Plane.
    slug: "plane",
    name: "Plane",
    description:
      "Work in Plane, the open-source project tracker — projects, work items, cycles, modules, labels, states and comments, on Plane Cloud or self-hosted. Requires a Plane API key and workspace slug.",
    repoUrl: "https://github.com/makeplane/plane-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @makeplane/plane-mcp-server@0.1.5",
    version: "0.1.5",
    configSchema: {
      properties: {
        PLANE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Plane API token (Workspace settings → API tokens).",
        },
        PLANE_WORKSPACE_SLUG: {
          type: "string",
          required: true,
          description: "Workspace slug, as in app.plane.so/<slug>/.",
        },
        PLANE_API_HOST_URL: {
          type: "string",
          description: "Only for a self-hosted Plane: its API URL. Default https://api.plane.so/.",
        },
      },
    },
  },
  {
    // npm: @burtthecoder/mcp-virustotal.
    slug: "virustotal",
    name: "VirusTotal",
    description:
      "Check files, URLs, domains and IP addresses against VirusTotal — detection reports, relationships, sandbox behaviour and threat context. Requires a VirusTotal API key.",
    repoUrl: "https://github.com/w0h1v/mcp-virustotal",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @burtthecoder/mcp-virustotal@1.0.42",
    version: "1.0.42",
    configSchema: {
      properties: {
        VIRUSTOTAL_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "VirusTotal API key (virustotal.com → your profile → API key).",
        },
      },
    },
  },
  {
    // npm: tmdb-mcp-server.
    slug: "tmdb",
    name: "TMDB",
    description:
      "Search The Movie Database — films, TV shows and people, details, cast and crew, trending titles and recommendations. Requires a free TMDB read access token.",
    repoUrl: "https://github.com/tcehjaava/tmdb-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y tmdb-mcp-server@0.1.1",
    version: "0.1.1",
    configSchema: {
      properties: {
        TMDB_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API read access token (themoviedb.org → Settings → API).",
        },
      },
    },
  },
  {
    // npm: discogs-mcp-server.
    slug: "discogs",
    name: "Discogs",
    description:
      "Search the Discogs music database and manage your collection, wantlist and marketplace listings — releases, artists, labels and prices. Requires a Discogs personal access token.",
    repoUrl: "https://github.com/cswkim/discogs-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y discogs-mcp-server@0.6.0",
    version: "0.6.0",
    configSchema: {
      properties: {
        DISCOGS_PERSONAL_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal access token (discogs.com → Settings → Developers).",
        },
      },
    },
  },
  {
    // npm: strava-mcp-server.
    slug: "strava",
    name: "Strava",
    description:
      "Read your Strava training — activities with laps, streams and zones, segments, routes, clubs and athlete stats. Requires a Strava API application and a refresh token.",
    repoUrl: "https://github.com/r-huijts/strava-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y strava-mcp-server@1.2.0",
    version: "1.2.0",
    configSchema: {
      properties: {
        STRAVA_CLIENT_ID: {
          type: "string",
          required: true,
          description: "Client ID of your Strava API application (strava.com/settings/api).",
        },
        STRAVA_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Client secret of that application.",
        },
        STRAVA_REFRESH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "OAuth refresh token with activity:read_all scope.",
        },
        STRAVA_ACCESS_TOKEN: {
          type: "string",
          secret: true,
          description: "Current access token (optional, renewed from the refresh token).",
        },
      },
    },
  },
  {
    // PyPI: hass-mcp.
    slug: "home-assistant",
    name: "Home Assistant",
    description:
      "Control a Home Assistant home — read entity states, turn lights and switches on or off, run automations and scripts, and search entities and history. Requires your Home Assistant URL and a long-lived token.",
    repoUrl: "https://github.com/voska/hass-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx hass-mcp@0.6.4",
    version: "0.6.4",
    configSchema: {
      properties: {
        HA_URL: {
          type: "string",
          required: true,
          description:
            "Home Assistant URL reachable from the internet, e.g. https://home.example.com.",
        },
        HA_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Long-lived access token (your profile → Security → Long-lived access tokens).",
        },
      },
    },
  },
  {
    // npm: zendesk-mcp-server.
    slug: "zendesk",
    name: "Zendesk",
    description:
      "Work Zendesk Support tickets — search, read, create, update and comment on tickets, and look up users and organisations. Requires your Zendesk subdomain, an agent email and an API token.",
    repoUrl: "https://github.com/markusvankempen/zendesk-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y zendesk-mcp-server@1.2.2",
    version: "1.2.2",
    configSchema: {
      properties: {
        ZENDESK_SUBDOMAIN: {
          type: "string",
          required: true,
          description: "Your Zendesk subdomain: mycompany for mycompany.zendesk.com.",
        },
        ZENDESK_EMAIL: {
          type: "string",
          required: true,
          description: "Email of the agent the token belongs to.",
        },
        ZENDESK_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Zendesk API token (Admin Center → Apps and integrations → Zendesk API).",
        },
      },
    },
  },
  {
    // npm: @prismicio/mcp-server, official Prismic.
    slug: "prismic",
    name: "Prismic",
    description:
      "Build websites on Prismic with the model — slice and content-model guidance, Prismic documentation and code for Next.js, Nuxt and SvelteKit projects. No API key required.",
    repoUrl: "https://github.com/prismicio/prismic-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @prismicio/mcp-server@0.0.20",
    version: "0.0.20",
    configSchema: { properties: {} },
  },
  {
    // npm: musicbrainz-mcp.
    slug: "musicbrainz",
    name: "MusicBrainz",
    description:
      "Look things up in MusicBrainz, the open music encyclopedia — artists, releases, recordings, labels and works, with their identifiers and links. No API key required.",
    repoUrl: "https://github.com/chrischall/musicbrainz-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y musicbrainz-mcp@1.3.0",
    version: "1.3.0",
    configSchema: { properties: {} },
  },
  {
    // npm: jellyfin-mcp.
    slug: "jellyfin",
    name: "Jellyfin",
    description:
      "Browse and manage a Jellyfin media server — search the libraries, continue watching, playlists, sessions, missing metadata and server health. Requires your Jellyfin URL and an API key.",
    repoUrl: "https://github.com/lidless-labs/jellyctrl",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y jellyfin-mcp@0.5.2",
    version: "0.5.2",
    configSchema: {
      properties: {
        JELLYFIN_URL: {
          type: "string",
          required: true,
          description:
            "Jellyfin URL reachable from the internet, e.g. https://jellyfin.example.com.",
        },
        JELLYFIN_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Jellyfin Dashboard → API Keys).",
        },
      },
    },
  },
  {
    // npm: anilist-mcp.
    slug: "anilist",
    name: "AniList",
    description:
      "Search AniList for anime, manga, characters and staff, and read user lists and activity; with a token, update your own lists. No API key needed to read.",
    repoUrl: "https://github.com/yuna0x0/anilist-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y anilist-mcp@1.4.0",
    version: "1.4.0",
    configSchema: {
      properties: {
        ANILIST_TOKEN: {
          type: "string",
          secret: true,
          description: "AniList API token, only to change your own lists.",
        },
      },
    },
  },
  {
    // npm: umami-mcp-server.
    slug: "umami",
    name: "Umami",
    description:
      "Read Umami web analytics — visitors, pageviews, referrers, events, sessions and realtime data for your websites, read-only. Works with Umami Cloud (API key) or a self-hosted instance (URL and login).",
    repoUrl: "https://github.com/frontedu/umami-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y umami-mcp-server@2.0.0",
    version: "2.0.0",
    configSchema: {
      properties: {
        UMAMI_API_KEY: {
          type: "string",
          secret: true,
          description: "Umami Cloud API key (Settings → API Keys).",
        },
        UMAMI_URL: { type: "string", description: "Self-hosted only: your Umami URL." },
        UMAMI_USERNAME: { type: "string", description: "Self-hosted only: login username." },
        UMAMI_PASSWORD: {
          type: "string",
          secret: true,
          description: "Self-hosted only: login password.",
        },
      },
    },
  },
  {
    // npm: steam-mcp.
    slug: "steam",
    name: "Steam",
    description:
      "Explore a Steam library — owned and recently played games, playtime, achievements, friends and store details. Requires a Steam Web API key and your Steam ID.",
    repoUrl: "https://github.com/jkiley129/steam-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y steam-mcp@0.2.0",
    version: "0.2.0",
    configSchema: {
      properties: {
        STEAM_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Steam Web API key (steamcommunity.com/dev/apikey).",
        },
        STEAM_ID: {
          type: "string",
          required: true,
          description: "Your 64-bit Steam ID or the vanity name in your profile URL.",
        },
      },
    },
  },
  {
    // npm: @pulumi/mcp-server, official Pulumi.
    slug: "pulumi",
    name: "Pulumi",
    description:
      "Search the Pulumi Registry from the model — cloud resources and functions for every provider, with their schemas and code examples, to write infrastructure as code. No API key required.",
    repoUrl: "https://github.com/pulumi/mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @pulumi/mcp-server@0.2.0 stdio",
    version: "0.2.0",
    configSchema: { properties: {} },
  },
  {
    // npm: @karakeep/mcp, official Karakeep (replaces wikidata-mcp, a remote wrapper).
    slug: "karakeep",
    name: "Karakeep",
    description:
      "Search and organise a Karakeep bookmark library — find, read, create, tag and delete bookmarks, manage lists and highlights, on your own Karakeep instance. Requires your Karakeep URL and an API key.",
    repoUrl: "https://github.com/karakeep-app/karakeep",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @karakeep/mcp@0.36.0",
    version: "0.36.0",
    configSchema: {
      properties: {
        KARAKEEP_API_ADDR: {
          type: "string",
          required: true,
          description:
            "Your Karakeep URL, reachable from the internet, e.g. https://karakeep.example.com.",
        },
        KARAKEEP_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Karakeep API key (User settings → API Keys).",
        },
      },
    },
  },
  // ── Added 2026-12-21 (niche batch 2) ──
  {
    // npm: @adyen/mcp, official Adyen; TEST environment unless ADYEN_ENVIRONMENT=LIVE.
    slug: "adyen",
    name: "Adyen",
    description:
      "Work with Adyen payments — create payment links and sessions, look up payments and terminals, and manage merchant accounts and webhooks. Requires an Adyen API key; runs against the test environment by default.",
    repoUrl: "https://github.com/Adyen/adyen-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd:
      "npx -y @adyen/mcp@0.6.0 --env=${ADYEN_ENVIRONMENT:-TEST} ${ADYEN_LIVE_PREFIX:+--livePrefix=$ADYEN_LIVE_PREFIX}",
    version: "0.6.0",
    configSchema: {
      properties: {
        ADYEN_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Adyen API key (Customer Area → Developers → API credentials).",
        },
        ADYEN_ENVIRONMENT: { type: "string", description: "TEST (default) or LIVE." },
        ADYEN_LIVE_PREFIX: {
          type: "string",
          description: "LIVE only: your live URL prefix (Customer Area → Developers → API URLs).",
        },
      },
    },
  },
  {
    // npm: roam-research-mcp.
    slug: "roam-research",
    name: "Roam Research",
    description:
      "Read and write a Roam Research graph — search pages and blocks, follow references, add blocks, outlines and to-dos, and manage daily notes. Requires a Roam graph API token.",
    repoUrl: "https://github.com/2b3pro/roam-research-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y roam-research-mcp@6.5.0",
    version: "6.5.0",
    configSchema: {
      properties: {
        ROAM_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Graph API token (Roam → Settings → Graph → API tokens).",
        },
        ROAM_GRAPH_NAME: {
          type: "string",
          required: true,
          description: "Name of the graph, as in roamresearch.com/#/app/<name>.",
        },
      },
    },
  },
  {
    // npm: coda-mcp.
    slug: "coda",
    name: "Coda",
    description:
      "Work in Coda docs — list docs and pages, read page content, create, rename and replace pages, and peek at tables. Requires a Coda API token.",
    repoUrl: "https://github.com/orellazri/coda-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y coda-mcp@1.7.1",
    version: "1.7.1",
    configSchema: {
      properties: {
        API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Coda API token (coda.io/account → API settings).",
        },
      },
    },
  },
  {
    // npm: help-scout-mcp-server; read-only unless HELPSCOUT_ENABLE_WRITES.
    slug: "help-scout",
    name: "Help Scout",
    description:
      "Search Help Scout conversations, customers and mailboxes, read threads, and search your Docs knowledge base. Read-only by default. Requires a Help Scout OAuth app.",
    repoUrl: "https://github.com/drewburchfield/help-scout-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y help-scout-mcp-server@2.1.0",
    version: "2.1.0",
    configSchema: {
      properties: {
        HELPSCOUT_APP_ID: {
          type: "string",
          required: true,
          description: "App ID of a Help Scout OAuth app (Your Profile → My Apps).",
        },
        HELPSCOUT_APP_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "App secret of that app.",
        },
        HELPSCOUT_DOCS_API_KEY: {
          type: "string",
          secret: true,
          description: "Docs API key, only to search your knowledge base.",
        },
      },
    },
  },
  {
    // npm: @masonator/coolify-mcp.
    slug: "coolify",
    name: "Coolify",
    description:
      "Run a Coolify instance from the model — servers, projects, applications, databases and services: deploy, restart, read logs and manage environment variables. Requires your Coolify URL and an API token.",
    repoUrl: "https://github.com/StuMason/coolify-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @masonator/coolify-mcp@3.10.2",
    version: "3.10.2",
    configSchema: {
      properties: {
        COOLIFY_BASE_URL: {
          type: "string",
          required: true,
          description: "Your Coolify URL, e.g. https://coolify.example.com.",
        },
        COOLIFY_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Coolify API token (Keys & Tokens → API tokens).",
        },
      },
    },
  },
  {
    // npm: bookstack-mcp; read-only unless BOOKSTACK_ENABLE_WRITE=true.
    slug: "bookstack",
    name: "BookStack",
    description:
      "Search and read a BookStack wiki — shelves, books, chapters and pages, with full-text search. Read-only by default; set BOOKSTACK_ENABLE_WRITE to create and edit pages. Requires your BookStack URL and an API token.",
    repoUrl: "https://github.com/ttpears/bookstack-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y bookstack-mcp@5.10.0",
    version: "5.10.0",
    configSchema: {
      properties: {
        BOOKSTACK_BASE_URL: {
          type: "string",
          required: true,
          description: "Your BookStack URL, e.g. https://wiki.example.com.",
        },
        BOOKSTACK_TOKEN_ID: {
          type: "string",
          required: true,
          description: "API token ID (your profile → API Tokens).",
        },
        BOOKSTACK_TOKEN_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "API token secret.",
        },
        BOOKSTACK_ENABLE_WRITE: {
          type: "string",
          description: "true to allow creating and editing content (default: read-only).",
        },
      },
    },
  },
  {
    // npm: actual-mcp; read-only (no --enable-write).
    slug: "actual-budget",
    name: "Actual Budget",
    description:
      "Ask questions about an Actual Budget file — accounts, transactions, categories, spending by category and monthly summaries, read-only. Requires your Actual server URL, password and budget sync ID.",
    repoUrl: "https://github.com/s-stefanov/actual-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y actual-mcp@1.15.1",
    version: "1.15.1",
    configSchema: {
      properties: {
        ACTUAL_SERVER_URL: {
          type: "string",
          required: true,
          description: "URL of your Actual server, reachable from the internet.",
        },
        ACTUAL_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Password of the Actual server.",
        },
        ACTUAL_BUDGET_SYNC_ID: {
          type: "string",
          required: true,
          description: "Sync ID of the budget (Settings → Advanced settings).",
        },
        ACTUAL_BUDGET_ENCRYPTION_PASSWORD: {
          type: "string",
          secret: true,
          description: "Only if the budget is end-to-end encrypted: its encryption password.",
        },
      },
    },
  },
  {
    // npm: immich-mcp; read-only unless IMMICH_ALLOW_WRITES=true.
    slug: "immich",
    name: "Immich",
    description:
      "Search and browse an Immich photo library — smart search, albums, people, places, timeline and server stats. Read-only by default. Requires your Immich API URL and an API key.",
    repoUrl: "https://github.com/lidless-labs/immichctrl",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y immich-mcp@0.5.2",
    version: "0.5.2",
    configSchema: {
      properties: {
        IMMICH_BASE_URL: {
          type: "string",
          required: true,
          description: "Immich API URL, ending in /api, e.g. https://photos.example.com/api.",
        },
        IMMICH_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Account settings → API Keys).",
        },
        IMMICH_ALLOW_WRITES: {
          type: "string",
          description: "true to allow changes such as albums and favourites (default: false).",
        },
      },
    },
  },
  {
    // npm: truenas-mcp.
    slug: "truenas",
    name: "TrueNAS",
    description:
      "Monitor and manage a TrueNAS server — pools, datasets, snapshots, shares, apps, alerts and system health. Requires your TrueNAS URL and an API key.",
    repoUrl: "https://github.com/spranab/truenas-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y truenas-mcp@1.0.3",
    version: "1.0.3",
    configSchema: {
      properties: {
        TRUENAS_URL: {
          type: "string",
          required: true,
          description: "TrueNAS URL reachable from the internet, e.g. https://nas.example.com.",
        },
        TRUENAS_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Settings → API Keys → Add).",
        },
        TRUENAS_VERIFY_SSL: {
          type: "string",
          description: "false to accept a self-signed certificate.",
        },
      },
    },
  },
  {
    // npm: chatwoot-mcp.
    slug: "chatwoot",
    name: "Chatwoot",
    description:
      "Handle Chatwoot customer conversations — list and search conversations, read and send messages, assign agents, label and resolve, and look up contacts. Requires your Chatwoot URL, an API access token and the account ID.",
    repoUrl: "https://github.com/gobenpark/chatwoot-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y chatwoot-mcp@0.3.0",
    version: "0.3.0",
    configSchema: {
      properties: {
        CHATWOOT_URL: {
          type: "string",
          required: true,
          description: "Your Chatwoot URL, e.g. https://app.chatwoot.com.",
        },
        CHATWOOT_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token (Profile settings → Access Token).",
        },
        CHATWOOT_ACCOUNT_ID: {
          type: "string",
          required: true,
          description: "Account ID, the number in your Chatwoot URL after /accounts/.",
        },
      },
    },
  },
  {
    // PyPI: mcp-server-apache-airflow.
    slug: "airflow",
    name: "Apache Airflow",
    description:
      "Operate Apache Airflow through its REST API — list and trigger DAGs, follow DAG runs and task instances, read logs, and manage variables, connections and pools. Requires your Airflow URL and credentials.",
    repoUrl: "https://github.com/yangkyeongmo/mcp-server-apache-airflow",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-server-apache-airflow@0.2.11",
    version: "0.2.11",
    configSchema: {
      properties: {
        AIRFLOW_HOST: {
          type: "string",
          required: true,
          description: "Airflow URL reachable from the internet, e.g. https://airflow.example.com.",
        },
        AIRFLOW_USERNAME: { type: "string", description: "Airflow user name (basic auth)." },
        AIRFLOW_PASSWORD: {
          type: "string",
          secret: true,
          description: "Airflow password (basic auth).",
        },
        AIRFLOW_JWT_TOKEN: {
          type: "string",
          secret: true,
          description: "JWT token, instead of user name and password.",
        },
        READ_ONLY: { type: "string", description: "true to offer read-only tools only." },
      },
    },
  },
  {
    // PyPI: mcp-server-rabbitmq; fastmcp pinned to 2.11 (2.2.0 imports BearerAuthProvider, gone in later fastmcp).
    slug: "rabbitmq",
    name: "RabbitMQ",
    description:
      "Inspect and operate a RabbitMQ broker — queues, exchanges, bindings, connections and messages, through AMQP and the management API. Requires the broker host and credentials.",
    repoUrl: "https://github.com/kenliao94/mcp-server-rabbitmq",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd:
      'uvx --with fastmcp==2.11.3 mcp-server-rabbitmq@2.2.0 --rabbitmq-host "$RABBITMQ_HOST" --port "${RABBITMQ_PORT:-5671}" --username "$RABBITMQ_USERNAME" --password "$RABBITMQ_PASSWORD" --use-tls "${RABBITMQ_USE_TLS:-true}"',
    version: "2.2.0",
    configSchema: {
      properties: {
        RABBITMQ_HOST: {
          type: "string",
          required: true,
          description: "Broker host name, e.g. rabbit.example.com.",
        },
        RABBITMQ_USERNAME: { type: "string", required: true, description: "RabbitMQ user name." },
        RABBITMQ_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "RabbitMQ password.",
        },
        RABBITMQ_PORT: { type: "string", description: "AMQP port (default 5671, TLS)." },
        RABBITMQ_USE_TLS: {
          type: "string",
          description: "true (default) for amqps, false for plain amqp.",
        },
      },
    },
  },
  {
    // PyPI: mcp-outline.
    slug: "outline",
    name: "Outline",
    description:
      "Search, read and edit an Outline knowledge base — documents, collections, comments and backlinks, on Outline Cloud or self-hosted. Requires an Outline API key.",
    repoUrl: "https://github.com/Vortiago/mcp-outline",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-outline@1.11.0",
    version: "1.11.0",
    configSchema: {
      properties: {
        OUTLINE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Outline API key (Settings → API).",
        },
        OUTLINE_API_URL: {
          type: "string",
          description: "Self-hosted only: https://your-domain/api (default: Outline Cloud).",
        },
        OUTLINE_READ_ONLY: {
          type: "string",
          description: "true to disable every write operation.",
        },
      },
    },
  },
  {
    // PyPI: mcp-paperless.
    slug: "paperless",
    name: "Paperless-ngx",
    description:
      "Search and organise a Paperless-ngx document archive — full-text search, document details and content, tags, correspondents and document types. Requires your Paperless URL and an API token.",
    repoUrl: "https://github.com/NamerekT/mcp-paperless",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-paperless@1.1.0",
    version: "1.1.0",
    configSchema: {
      properties: {
        PAPERLESS_URL: {
          type: "string",
          required: true,
          description:
            "Paperless-ngx URL reachable from the internet, e.g. https://docs.example.com.",
        },
        PAPERLESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (your profile → API Auth Token).",
        },
      },
    },
  },
  {
    // PyPI: unraid-mcp, forced to stdio.
    slug: "unraid",
    name: "Unraid",
    description:
      "Monitor and manage an Unraid server — array and disks, Docker containers, virtual machines, shares, notifications and system info, through the Unraid API. Requires your Unraid API URL and an API key.",
    repoUrl: "https://github.com/dinglebear-ai/unraid",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "UNRAID_MCP_TRANSPORT=stdio uvx unraid-mcp@2.10.3",
    version: "2.10.3",
    configSchema: {
      properties: {
        UNRAID_API_URL: {
          type: "string",
          required: true,
          description:
            "Unraid GraphQL API URL reachable from the internet, e.g. https://tower.example.com/graphql.",
        },
        UNRAID_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Unraid API key (Settings → Management Access → API Keys).",
        },
      },
    },
  },
  {
    // PyPI: vikunja-mcp.
    slug: "vikunja",
    name: "Vikunja",
    description:
      "Manage Vikunja to-dos — projects, tasks, labels, due dates, kanban buckets and reminders, on your own Vikunja instance. Requires your Vikunja URL and an API token.",
    repoUrl: "https://github.com/ivantohelpyou/vikunja-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx vikunja-mcp@0.10.3",
    version: "0.10.3",
    configSchema: {
      properties: {
        VIKUNJA_URL: {
          type: "string",
          required: true,
          description: "Your Vikunja URL, e.g. https://tasks.example.com.",
        },
        VIKUNJA_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (Settings → API Tokens).",
        },
      },
    },
  },
  {
    // PyPI: mcp-mealie.
    slug: "mealie",
    name: "Mealie",
    description:
      "Cook with Mealie — search and read recipes, plan meals, and manage shopping lists, on your own Mealie instance. Requires your Mealie URL and an API token.",
    repoUrl: "https://github.com/obrien-matthew/mcp-mealie",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-mealie@0.7.1",
    version: "0.7.1",
    configSchema: {
      properties: {
        MEALIE_BASE_URL: {
          type: "string",
          required: true,
          description: "Your Mealie URL, e.g. https://mealie.example.com.",
        },
        MEALIE_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (your profile → API Tokens).",
        },
      },
    },
  },
  {
    // PyPI: gitea-mcp.
    slug: "gitea",
    name: "Gitea",
    description:
      "Work with a Gitea or Forgejo server — repositories, files, branches, issues, pull requests and releases. Requires your Gitea URL and an access token.",
    repoUrl: "https://github.com/werebear73/gitea-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx gitea-mcp@0.5.1",
    version: "0.5.1",
    configSchema: {
      properties: {
        GITEA_URL: {
          type: "string",
          required: true,
          description: "Your Gitea URL, e.g. https://git.example.com.",
        },
        GITEA_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token (Settings → Applications → Generate token).",
        },
      },
    },
  },
  {
    // PyPI: pfsense-mcp, needs the pfSense REST API package.
    slug: "pfsense",
    name: "pfSense",
    description:
      "Inspect and manage a pfSense firewall — interfaces, firewall rules and aliases, NAT, DHCP leases, VPN status, services and logs, through the pfSense REST API package. Set MCP_READ_ONLY to expose read-only tools. Requires your pfSense URL and an API key.",
    repoUrl: "https://github.com/alokemajumder/pfsense-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx pfsense-mcp@1.4.0",
    version: "1.4.0",
    configSchema: {
      properties: {
        PFSENSE_URL: {
          type: "string",
          required: true,
          description: "pfSense URL reachable from the internet, e.g. https://fw.example.com.",
        },
        PFSENSE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "REST API key (System → REST API → Keys).",
        },
        PFSENSE_VERSION: {
          type: "string",
          description: "pfSense version, e.g. CE_2_9_2 (default) or PLUS_26_07_2.",
        },
        MCP_READ_ONLY: { type: "string", description: "true to expose read-only tools only." },
        VERIFY_SSL: { type: "string", description: "false to accept a self-signed certificate." },
      },
    },
  },
  {
    // PyPI: proxmox-mcp-plus, API token auth.
    slug: "proxmox",
    name: "Proxmox VE",
    description:
      "Manage a Proxmox VE cluster — nodes, virtual machines and containers, storage, snapshots and backups: start, stop, create and inspect, through the Proxmox API. Requires your Proxmox host and an API token.",
    repoUrl: "https://github.com/im-xiangda-li/ProxmoxMCP-Plus",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx proxmox-mcp-plus@0.8.3",
    version: "0.8.3",
    configSchema: {
      properties: {
        PROXMOX_HOST: {
          type: "string",
          required: true,
          description: "Proxmox host name or IP reachable from the internet.",
        },
        PROXMOX_USER: { type: "string", required: true, description: "API user, e.g. root@pam." },
        PROXMOX_TOKEN_NAME: {
          type: "string",
          required: true,
          description: "API token ID (Datacenter → Permissions → API Tokens).",
        },
        PROXMOX_TOKEN_VALUE: {
          type: "string",
          required: true,
          secret: true,
          description: "API token secret.",
        },
        PROXMOX_PORT: { type: "string", description: "API port (default 8006)." },
        PROXMOX_VERIFY_SSL: {
          type: "string",
          description: "false to accept a self-signed certificate.",
        },
      },
    },
  },
  // ── Added 2026-12-21 (niche batch 3) ──
  {
    // npm: @cognitionai/metabase-mcp-server.
    slug: "metabase",
    name: "Metabase",
    description:
      "Explore a Metabase instance — list dashboards, questions, collections and databases, run saved questions and SQL queries, and read the results. Requires your Metabase URL and an API key (or a user name and password).",
    repoUrl: "https://github.com/CognitionAI/metabase-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @cognitionai/metabase-mcp-server@2.2.0",
    version: "2.2.0",
    configSchema: {
      properties: {
        METABASE_URL: {
          type: "string",
          required: true,
          description: "Your Metabase URL, e.g. https://metabase.example.com.",
        },
        METABASE_API_KEY: {
          type: "string",
          secret: true,
          description: "API key (Admin → Settings → Authentication → API keys). Preferred.",
        },
        METABASE_USERNAME: { type: "string", description: "User e-mail, instead of an API key." },
        METABASE_PASSWORD: { type: "string", secret: true, description: "Password for that user." },
      },
    },
  },
  {
    // npm: redash-mcp.
    slug: "redash",
    name: "Redash",
    description:
      "Query data through Redash — list data sources, queries and dashboards, run saved or ad-hoc queries, and read the results, with guardrails on heavy queries. Requires your Redash URL and a user API key.",
    repoUrl: "https://github.com/seob717/redash-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y redash-mcp@3.5.0",
    version: "3.5.0",
    configSchema: {
      properties: {
        REDASH_URL: {
          type: "string",
          required: true,
          description: "Your Redash URL, e.g. https://redash.example.com.",
        },
        REDASH_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "User API key (your profile → API Key).",
        },
      },
    },
  },
  {
    // npm: @houtini/brevo-mcp.
    slug: "brevo",
    name: "Brevo",
    description:
      "Work with Brevo (ex-Sendinblue) — contacts and lists, e-mail campaigns and their statistics, transactional e-mails and templates. Requires a Brevo API key.",
    repoUrl: "https://github.com/houtini-ai/brevo-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @houtini/brevo-mcp@3.0.6",
    version: "3.0.6",
    configSchema: {
      properties: {
        BREVO_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Brevo API key (SMTP & API → API keys).",
        },
      },
    },
  },
  {
    // npm: plex-mcp-server (npx picks the bin named after the package).
    slug: "plex",
    name: "Plex",
    description:
      "Browse a Plex Media Server — search libraries, see what is on deck and recently added, watch history and stats, playlists and collections. Requires your Plex URL and a Plex token.",
    repoUrl: "https://github.com/niavasha/plex-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y plex-mcp-server@2.1.0",
    version: "2.1.0",
    configSchema: {
      properties: {
        PLEX_URL: {
          type: "string",
          required: true,
          description:
            "Plex server URL reachable from the internet, e.g. https://plex.example.com:32400.",
        },
        PLEX_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Your Plex token (X-Plex-Token).",
        },
      },
    },
  },
  {
    // npm: @vidimus/mcp-erpnext.
    slug: "erpnext",
    name: "ERPNext",
    description:
      "Work in ERPNext or any Frappe app — read and update customers, items, sales and purchase orders, invoices, stock and tasks, and run reports, on Frappe Cloud or self-hosted. Requires your ERPNext URL and an API key and secret.",
    repoUrl: "https://git.vidimus.run/vidimus/mcp-erpnext",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @vidimus/mcp-erpnext@4.2.1",
    version: "4.2.1",
    configSchema: {
      properties: {
        ERPNEXT_URL: {
          type: "string",
          required: true,
          description: "Your ERPNext URL, e.g. https://erp.example.com.",
        },
        ERPNEXT_API_KEY: {
          type: "string",
          required: true,
          description: "API key of an ERPNext user (User → API Access).",
        },
        ERPNEXT_API_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "API secret of that user.",
        },
      },
    },
  },
  {
    // npm: twenty-crm-mcp-server.
    slug: "twenty",
    name: "Twenty",
    description:
      "Work in the Twenty open-source CRM — people, companies, opportunities, notes and tasks: search, create and update records. Requires a Twenty API key; works with Twenty Cloud or self-hosted.",
    repoUrl: "https://github.com/KonstiDoll/twenty-crm-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y twenty-crm-mcp-server@0.7.1",
    version: "0.7.1",
    configSchema: {
      properties: {
        TWENTY_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Twenty API key (Settings → APIs & Webhooks).",
        },
        TWENTY_BASE_URL: {
          type: "string",
          description: "Self-hosted only: your Twenty URL (default: https://api.twenty.com).",
        },
      },
    },
  },
  {
    // npm: @mtane0412/twitch-mcp-server.
    slug: "twitch",
    name: "Twitch",
    description:
      "Look up Twitch — channels, live streams, top games, clips, videos and schedules, through the Twitch Helix API. Requires the client ID and secret of a Twitch developer app.",
    repoUrl: "https://github.com/mtane0412/twitch-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @mtane0412/twitch-mcp-server@2.0.5",
    version: "2.0.5",
    configSchema: {
      properties: {
        TWITCH_CLIENT_ID: {
          type: "string",
          required: true,
          description: "Client ID of an app from the Twitch developer console.",
        },
        TWITCH_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Client secret of that app.",
        },
      },
    },
  },
  {
    // npm: @kieksme/listmonk-mcp, stdio.
    slug: "listmonk",
    name: "listmonk",
    description:
      "Run a listmonk newsletter server — subscribers and lists, campaigns, templates and campaign statistics. Requires your listmonk URL and an API user and token.",
    repoUrl: "https://github.com/kieksme/mcp-listmonk",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @kieksme/listmonk-mcp@1.3.0 --stdio",
    version: "1.3.0",
    configSchema: {
      properties: {
        LISTMONK_URL: {
          type: "string",
          required: true,
          description: "Your listmonk URL, e.g. https://news.example.com.",
        },
        LISTMONK_API_USER: {
          type: "string",
          required: true,
          description: "API user name (Admin → Users → API user).",
        },
        LISTMONK_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Token of that API user.",
        },
      },
    },
  },
  {
    // npm: node-red-mcp-server.
    slug: "node-red",
    name: "Node-RED",
    description:
      "Work with a Node-RED instance — list, read, create and update flows and nodes, inspect the installed node types and trigger inject nodes, through the Node-RED admin API. Requires your Node-RED URL.",
    repoUrl: "https://github.com/karavaev-evgeniy/node-red-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y node-red-mcp-server@1.0.2",
    version: "1.0.2",
    configSchema: {
      properties: {
        NODE_RED_URL: {
          type: "string",
          required: true,
          description:
            "Node-RED URL reachable from the internet, e.g. https://nodered.example.com.",
        },
        NODE_RED_TOKEN: {
          type: "string",
          secret: true,
          description: "Admin API token, if your Node-RED requires authentication.",
        },
      },
    },
  },
  {
    // npm: @kocierik/mcp-nomad (Go binary).
    slug: "nomad",
    name: "Nomad",
    description:
      "Operate a HashiCorp Nomad cluster — jobs, allocations, deployments, nodes, namespaces and variables: inspect, run, scale and stop. Requires your Nomad address and an ACL token.",
    repoUrl: "https://github.com/kocierik/mcp-nomad",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @kocierik/mcp-nomad@0.4.0",
    version: "0.4.0",
    configSchema: {
      properties: {
        NOMAD_ADDR: {
          type: "string",
          required: true,
          description:
            "Nomad API address reachable from the internet, e.g. https://nomad.example.com:4646.",
        },
        NOMAD_TOKEN: {
          type: "string",
          secret: true,
          description: "ACL token, if ACLs are enabled.",
        },
      },
    },
  },
  {
    // PyPI: mlflow-mcp.
    slug: "mlflow",
    name: "MLflow",
    description:
      "Explore an MLflow tracking server — experiments, runs, parameters, metrics and artifacts, and the model registry with its versions and aliases. Requires your MLflow tracking URI.",
    repoUrl: "https://github.com/kkruglik/mlflow-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mlflow-mcp@0.4.1",
    version: "0.4.1",
    configSchema: {
      properties: {
        MLFLOW_TRACKING_URI: {
          type: "string",
          required: true,
          description:
            "Tracking server URL reachable from the internet, e.g. https://mlflow.example.com.",
        },
        MLFLOW_TRACKING_USERNAME: {
          type: "string",
          description: "User name, if the server uses basic auth.",
        },
        MLFLOW_TRACKING_PASSWORD: {
          type: "string",
          secret: true,
          description: "Password, if the server uses basic auth.",
        },
        MLFLOW_TRACKING_TOKEN: {
          type: "string",
          secret: true,
          description: "Bearer token, for servers such as Databricks.",
        },
      },
    },
  },
  {
    // PyPI: portainer-mcp.
    slug: "portainer",
    name: "Portainer",
    description:
      "Manage Docker and Swarm through Portainer — environments, stacks, services, containers, images, volumes and networks: inspect, deploy, update and restart. Requires your Portainer URL and an access token.",
    repoUrl: "https://github.com/ginkida/portainer-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx portainer-mcp@0.9.0",
    version: "0.9.0",
    configSchema: {
      properties: {
        PORTAINER_URL: {
          type: "string",
          required: true,
          description: "Your Portainer URL, e.g. https://portainer.example.com:9443.",
        },
        PORTAINER_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token (My account → Access tokens).",
        },
        PORTAINER_VERIFY_SSL: {
          type: "string",
          description: "false to accept a self-signed certificate.",
        },
      },
    },
  },
  {
    // PyPI: authentik-mcp, from the authentik project; URL and token are CLI flags.
    slug: "authentik",
    name: "authentik",
    description:
      "Administer an authentik identity provider — users and groups, applications, providers, flows and events: list, create and update. Requires your authentik URL and an API token.",
    repoUrl: "https://github.com/goauthentik/authentik-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd:
      'uvx --with mcp~=1.0 authentik-mcp@0.1.2 --base-url "$AUTHENTIK_BASE_URL" --token "$AUTHENTIK_TOKEN"',
    version: "0.1.2",
    configSchema: {
      properties: {
        AUTHENTIK_BASE_URL: {
          type: "string",
          required: true,
          description: "Your authentik URL, e.g. https://auth.example.com.",
        },
        AUTHENTIK_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (Admin interface → Directory → Tokens).",
        },
      },
    },
  },
  {
    // PyPI: mailchimp-mcp; read-only unless MAILCHIMP_READ_ONLY=false.
    slug: "mailchimp",
    name: "Mailchimp",
    description:
      "Work with Mailchimp — audiences and members, campaigns and their reports, templates, automations and tags. Read-only by default; set MAILCHIMP_READ_ONLY to false to allow changes. Requires a Mailchimp API key.",
    repoUrl: "https://github.com/damientilman/mailchimp-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "MAILCHIMP_READ_ONLY=${MAILCHIMP_READ_ONLY:-true} uvx mailchimp-mcp@1.3.0",
    version: "1.3.0",
    configSchema: {
      properties: {
        MAILCHIMP_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Mailchimp API key, ending in -usX (Profile → Extras → API keys).",
        },
        MAILCHIMP_READ_ONLY: {
          type: "string",
          description: "true (default) for read-only, false to allow changes.",
        },
      },
    },
  },
  {
    // PyPI: adguard-home-mcp; mcp pinned to 1.x (imports mcp.server.fastmcp, gone in mcp 2).
    slug: "adguard-home",
    name: "AdGuard Home",
    description:
      "Manage an AdGuard Home DNS filter — status and statistics, query log, filter lists, custom rules, clients and DNS rewrites, and turning protection on or off. Requires your AdGuard Home URL and admin login.",
    repoUrl: "https://github.com/danielrosehill/AdGuard-Home-MCP",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 adguard-home-mcp@0.2.0",
    version: "0.2.0",
    configSchema: {
      properties: {
        ADGUARD_HOME_URL: {
          type: "string",
          required: true,
          description:
            "AdGuard Home admin URL reachable from the internet, e.g. https://dns.example.com.",
        },
        ADGUARD_HOME_USERNAME: { type: "string", required: true, description: "Admin user name." },
        ADGUARD_HOME_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Admin password.",
        },
        ADGUARD_HOME_VERIFY_SSL: {
          type: "string",
          description: "false to accept a self-signed certificate.",
        },
      },
    },
  },
  {
    // PyPI: clockify-mcp; read-only unless CLOCKIFY_ACCESS_MODE=full; mcp pinned to 1.x (imports mcp.server.fastmcp, gone in mcp 2).
    slug: "clockify",
    name: "Clockify",
    description:
      "Track time with Clockify — workspaces, projects, clients, tasks, tags, time entries and reports. Read-only by default; set CLOCKIFY_ACCESS_MODE to full to log and edit time. Requires a Clockify API key.",
    repoUrl: "https://github.com/tracegazer/clockify-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 clockify-mcp@0.3.2",
    version: "0.3.2",
    configSchema: {
      properties: {
        CLOCKIFY_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Clockify API key (Profile settings → API).",
        },
        CLOCKIFY_ACCESS_MODE: {
          type: "string",
          description: "full to allow changes (default: read-only).",
        },
        CLOCKIFY_REGION: {
          type: "string",
          description: "Data region of your workspace, if not the global one (e.g. euc1).",
        },
      },
    },
  },
  {
    // PyPI: mcp-woocommerce; mcp pinned to 1.x (imports mcp.server.fastmcp, gone in mcp 2).
    slug: "woocommerce",
    name: "WooCommerce",
    description:
      "Run a WooCommerce store — products and variations, orders, customers, coupons and sales reports, through the WooCommerce REST API. Requires your store URL and a REST API key and secret.",
    repoUrl: "https://github.com/AlexlaGuardia/mcp-woocommerce",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 mcp-woocommerce@0.2.0",
    version: "0.2.0",
    configSchema: {
      properties: {
        WOOCOMMERCE_URL: {
          type: "string",
          required: true,
          description: "Your store URL, e.g. https://shop.example.com.",
        },
        WOOCOMMERCE_KEY: {
          type: "string",
          required: true,
          description:
            "Consumer key, starting with ck_ (WooCommerce → Settings → Advanced → REST API).",
        },
        WOOCOMMERCE_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Consumer secret, starting with cs_.",
        },
      },
    },
  },
  {
    // PyPI: freshrss-mcp, stdio; mcp pinned to 1.x (imports mcp.server.fastmcp, gone in mcp 2).
    slug: "freshrss",
    name: "FreshRSS",
    description:
      "Read your FreshRSS feeds — unread and starred articles, feeds and categories, search, and mark articles read or starred, through the FreshRSS API. Requires your FreshRSS URL, user and API password.",
    repoUrl: "https://github.com/luutuankiet/freshrss-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "PYTHONIOENCODING=utf-8 uvx --with mcp~=1.0 freshrss-mcp@0.2.5 --stdio",
    version: "0.2.5",
    configSchema: {
      properties: {
        FRESHRSS_URL: {
          type: "string",
          required: true,
          description: "Your FreshRSS URL, e.g. https://rss.example.com.",
        },
        FRESHRSS_EMAIL: { type: "string", required: true, description: "Your FreshRSS user name." },
        FRESHRSS_API_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description:
            "API password (Settings → Profile → API management), not your login password.",
        },
      },
    },
  },
  {
    // PyPI: prefect-mcp-server; mcp pinned to 1.x (imports mcp.server.fastmcp, gone in mcp 2).
    slug: "prefect",
    name: "Prefect",
    description:
      "Operate Prefect workflows — flows, deployments and flow runs, work pools and queues, blocks and variables: inspect, trigger runs and follow their state. Requires your Prefect API URL, and an API key for Prefect Cloud.",
    repoUrl: "https://github.com/fortunto2/prefect-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 prefect-mcp-server@1.1.3",
    version: "1.1.3",
    configSchema: {
      properties: {
        PREFECT_API_URL: {
          type: "string",
          required: true,
          description:
            "Prefect API URL, e.g. https://prefect.example.com/api or your Prefect Cloud workspace API URL.",
        },
        PREFECT_API_KEY: {
          type: "string",
          secret: true,
          description: "API key, for Prefect Cloud.",
        },
      },
    },
  },
  {
    // PyPI: toggl-mcp; mcp pinned to 1.x (imports mcp.server.fastmcp, gone in mcp 2).
    slug: "toggl",
    name: "Toggl Track",
    description:
      "Track time with Toggl Track — start and stop timers, list and edit time entries, and work with projects, clients, tags and workspaces. Requires a Toggl API token.",
    repoUrl: "https://github.com/jasleen19/toggl-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 toggl-mcp@0.1.8.2",
    version: "0.1.8.2",
    configSchema: {
      properties: {
        TOGGL_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Toggl API token (Profile settings → API Token).",
        },
        TOGGL_WORKSPACE_ID: {
          type: "string",
          description: "Default workspace ID, if you have several.",
        },
      },
    },
  },
  // ── Added 2026-12-21 (niche batch 4) ──
  {
    // PyPI: mcp-superset, stdio.
    slug: "superset",
    name: "Apache Superset",
    description:
      "Explore Apache Superset — dashboards, charts, datasets and databases, run SQL Lab queries and read the results. Requires your Superset URL and a user name and password.",
    repoUrl: "https://github.com/bintocher/mcp-superset",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-superset@0.3.1 --transport stdio",
    version: "0.3.1",
    configSchema: {
      properties: {
        SUPERSET_BASE_URL: {
          type: "string",
          required: true,
          description: "Your Superset URL, e.g. https://superset.example.com.",
        },
        SUPERSET_USERNAME: { type: "string", required: true, description: "Superset user name." },
        SUPERSET_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Password for that user.",
        },
        SUPERSET_AUTH_PROVIDER: { type: "string", description: "db (default) or ldap." },
      },
    },
  },
  {
    // PyPI: mcp-server-mattermost.
    slug: "mattermost",
    name: "Mattermost",
    description:
      "Work in Mattermost — list teams and channels, read and search messages and threads, post and reply, react, and look up users. Requires your Mattermost URL and a bot or personal access token.",
    repoUrl: "https://github.com/cloud-ru-tech/mcp-server-mattermost",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-server-mattermost@0.6.1",
    version: "0.6.1",
    configSchema: {
      properties: {
        MATTERMOST_URL: {
          type: "string",
          required: true,
          description: "Your Mattermost URL, e.g. https://chat.example.com.",
        },
        MATTERMOST_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Bot or personal access token (Profile → Security → Personal access tokens).",
        },
      },
    },
  },
  {
    // PyPI: cockroachdb-mcp; read-only unless CRDB_READ_ONLY=false; mcp pinned to 1.x (imports mcp.server.fastmcp, gone in mcp 2).
    slug: "cockroachdb",
    name: "CockroachDB",
    description:
      "Query a CockroachDB cluster — list databases, tables and schemas, run SQL, and check cluster and node status. Read-only by default; set CRDB_READ_ONLY to false to allow writes. Requires the cluster host and SQL credentials.",
    repoUrl: "https://github.com/bpamiri/cockroachdb-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "CRDB_READ_ONLY=${CRDB_READ_ONLY:-true} uvx --with mcp~=1.0 cockroachdb-mcp@0.1.1",
    version: "0.1.1",
    configSchema: {
      properties: {
        CRDB_HOST: {
          type: "string",
          required: true,
          description: "Cluster host, e.g. my-cluster.cockroachlabs.cloud.",
        },
        CRDB_USER: { type: "string", required: true, description: "SQL user name." },
        CRDB_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "SQL user password.",
        },
        CRDB_DATABASE: {
          type: "string",
          required: true,
          description: "Database to connect to, e.g. defaultdb.",
        },
        CRDB_CLUSTER: {
          type: "string",
          description: "Cluster ID, for CockroachDB Cloud serverless.",
        },
        CRDB_PORT: { type: "string", description: "SQL port (default 26257)." },
        CRDB_READ_ONLY: {
          type: "string",
          description: "true (default) for read-only, false to allow writes.",
        },
      },
    },
  },
  {
    // PyPI: mcp-jenkins; URL and credentials are CLI flags.
    slug: "jenkins",
    name: "Jenkins",
    description:
      "Work with a Jenkins server — list jobs and their builds, read console logs and test results, follow the queue and nodes, and trigger builds with parameters. Requires your Jenkins URL, a user name and an API token.",
    repoUrl: "https://github.com/lanbaoshen/mcp-jenkins",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd:
      'uvx mcp-jenkins@3.6.0 --jenkins-url "$JENKINS_URL" --jenkins-username "$JENKINS_USERNAME" --jenkins-password "$JENKINS_API_TOKEN"',
    version: "3.6.0",
    configSchema: {
      properties: {
        JENKINS_URL: {
          type: "string",
          required: true,
          description: "Jenkins URL reachable from the internet, e.g. https://ci.example.com.",
        },
        JENKINS_USERNAME: { type: "string", required: true, description: "Jenkins user name." },
        JENKINS_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (your user → Security → API Token).",
        },
      },
    },
  },
  {
    // PyPI: mcp-hetzner; mcp pinned to 1.x (imports mcp.server.fastmcp, gone in mcp 2).
    slug: "hetzner",
    name: "Hetzner Cloud",
    description:
      "Manage Hetzner Cloud — servers, volumes, networks, firewalls, load balancers, floating IPs and snapshots, plus Hetzner DNS zones and records. Requires a Hetzner Cloud API token.",
    repoUrl: "https://github.com/bcanozgur/mcp-hetzner",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 mcp-hetzner@0.3.0",
    version: "0.3.0",
    configSchema: {
      properties: {
        HCLOUD_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Hetzner Cloud API token (project → Security → API tokens).",
        },
        HETZNER_DNS_TOKEN: {
          type: "string",
          secret: true,
          description: "Hetzner DNS API token, only for the DNS tools.",
        },
      },
    },
  },
  {
    // PyPI: traefik-mcp, read-only.
    slug: "traefik",
    name: "Traefik",
    description:
      "Inspect a Traefik proxy, read-only — routers, services, middlewares, entry points and their health, for HTTP, TCP and UDP. Requires the URL of the Traefik API.",
    repoUrl: "https://github.com/timo-reymann/traefik-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx traefik-mcp@1.1.0",
    version: "1.1.0",
    configSchema: {
      properties: {
        TRAEFIK_API_URL: {
          type: "string",
          required: true,
          description:
            "Traefik API URL reachable from the internet, e.g. https://traefik.example.com.",
        },
        TRAEFIK_API_BASE_PATH: {
          type: "string",
          description: "Value of Traefik’s api.basePath option, if set.",
        },
        TRAEFIK_API_TOKEN: {
          type: "string",
          secret: true,
          description: "Bearer token for the API.",
        },
        TRAEFIK_API_USERNAME: { type: "string", description: "User name for basic auth." },
        TRAEFIK_API_PASSWORD: {
          type: "string",
          secret: true,
          description: "Password for basic auth.",
        },
      },
    },
  },
  {
    // PyPI: mcp-vultr, `server` subcommand.
    slug: "vultr",
    name: "Vultr",
    description:
      "Manage Vultr infrastructure — instances, Kubernetes, block and object storage, load balancers, firewalls, DNS domains and records, and billing. Requires a Vultr API key.",
    repoUrl: "https://git.supported.systems/MCP/mcp-vultr",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-vultr@2026.9.21.1 server",
    version: "2026.9.21.1",
    configSchema: {
      properties: {
        VULTR_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Vultr API key (Account → API).",
        },
      },
    },
  },
  {
    // PyPI: semantic-scholar-mcp.
    slug: "semantic-scholar",
    name: "Semantic Scholar",
    description:
      "Search academic papers on Semantic Scholar — papers, authors, citations and references, recommendations and paper details. Works without a key; an API key raises the rate limits.",
    repoUrl: "https://github.com/hy20191108/semantic-scholar-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx semantic-scholar-mcp@0.4.1",
    version: "0.4.1",
    configSchema: {
      properties: {
        SEMANTIC_SCHOLAR_API_KEY: {
          type: "string",
          secret: true,
          description: "Optional API key, for higher rate limits.",
        },
      },
    },
  },
  {
    // PyPI: rocketchat-mcp; mcp pinned to 1.x (imports mcp.server.fastmcp, gone in mcp 2).
    slug: "rocket-chat",
    name: "Rocket.Chat",
    description:
      "Work in Rocket.Chat — list channels, groups and direct messages, read history and unread messages, search, and post messages. Requires your Rocket.Chat URL, user ID and a personal access token.",
    repoUrl: "https://github.com/millerchou/rocketchat-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 rocketchat-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        ROCKETCHAT_SERVER_URL: {
          type: "string",
          required: true,
          description: "Your workspace URL, e.g. https://chat.example.com.",
        },
        ROCKETCHAT_USER_ID: {
          type: "string",
          required: true,
          description: "Your user ID (shown when you create a personal access token).",
        },
        ROCKETCHAT_AUTH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal access token (My account → Personal access tokens).",
        },
      },
    },
  },
  {
    // npm: wikijs-mcp.
    slug: "wikijs",
    name: "Wiki.js",
    description:
      "Search and read a Wiki.js knowledge base — full-text search, page content, page tree and recent changes. Requires your Wiki.js URL and an API key.",
    repoUrl: "https://github.com/RicardoCenci/wikijs-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y wikijs-mcp@1.1.0",
    version: "1.1.0",
    configSchema: {
      properties: {
        WIKIJS_URL: {
          type: "string",
          required: true,
          description: "Your Wiki.js URL, e.g. https://wiki.example.com.",
        },
        WIKIJS_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Administration → API Access).",
        },
      },
    },
  },
  {
    // npm: mcp-3d-printer-server (OctoPrint, Klipper, Duet, Repetier, Prusa, Bambu).
    slug: "octoprint",
    name: "OctoPrint & 3D printers",
    description:
      "Run 3D printers from the model — status, temperatures, files and print jobs, start, pause and cancel prints, on OctoPrint, Klipper (Moonraker), Duet, Repetier-Server and Prusa printers. Requires the printer’s address reachable from the internet and its API key.",
    repoUrl: "https://github.com/DMontgomery40/mcp-3D-printer-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-3d-printer-server@1.2.98",
    version: "1.2.98",
    configSchema: {
      properties: {
        PRINTER_TYPE: {
          type: "string",
          required: true,
          description: "octoprint, klipper, duet, repetier or prusa.",
        },
        PRINTER_HOST: {
          type: "string",
          required: true,
          description: "Printer address or URL, e.g. https://printer.example.com.",
        },
        PRINTER_PORT: {
          type: "string",
          description: "Port, if not the default (e.g. 7125 for Moonraker).",
        },
        API_KEY: {
          type: "string",
          secret: true,
          description: "API key of the printer software, e.g. from OctoPrint → Settings → API.",
        },
      },
    },
  },
  {
    // npm: gumroad-mcp.
    slug: "gumroad",
    name: "Gumroad",
    description:
      "Look after a Gumroad store — products, sales, subscribers, offer codes and licence keys. Requires a Gumroad access token.",
    repoUrl: "https://github.com/rmarescu/gumroad-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y gumroad-mcp@0.0.8",
    version: "0.0.8",
    configSchema: {
      properties: {
        GUMROAD_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Access token of a Gumroad application (Settings → Advanced → Applications).",
        },
      },
    },
  },
  {
    // npm: wolfram-mcp.
    slug: "wolfram-alpha",
    name: "Wolfram|Alpha",
    description:
      "Ask Wolfram|Alpha — exact maths, unit conversions, science and engineering data, finance, dates and facts, computed rather than guessed. Requires a Wolfram|Alpha App ID.",
    repoUrl: "https://www.npmjs.com/package/wolfram-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y wolfram-mcp@1.1.2",
    version: "1.1.2",
    configSchema: {
      properties: {
        WOLFRAM_APP_ID: {
          type: "string",
          required: true,
          secret: true,
          description:
            "App ID from the Wolfram|Alpha developer portal (developer.wolframalpha.com).",
        },
      },
    },
  },
  {
    // npm: @firefly-iii-mcp/local (stdio).
    slug: "firefly-iii",
    name: "Firefly III",
    description:
      "Work with a Firefly III personal-finance manager — accounts, transactions, budgets, categories, bills, piggy banks and reports. Requires your Firefly III URL and a personal access token.",
    repoUrl: "https://github.com/etnperlong/firefly-iii-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @firefly-iii-mcp/local@1.4.0",
    version: "1.4.0",
    configSchema: {
      properties: {
        FIREFLY_III_BASE_URL: {
          type: "string",
          required: true,
          description: "Your Firefly III URL, e.g. https://money.example.com.",
        },
        FIREFLY_III_PAT: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Personal access token (Options → Profile → OAuth → Personal access tokens).",
        },
        FIREFLY_III_PRESET: {
          type: "string",
          description: "Tool preset: default, full, basic, budget or reporting.",
        },
      },
    },
  },
  {
    // npm: calendly-mcp-server.
    slug: "calendly",
    name: "Calendly",
    description:
      "Work with Calendly — your event types, scheduled events and invitees, availability, and cancelling events. Requires a Calendly personal access token.",
    repoUrl: "https://github.com/meAmitPatil/calendly-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y calendly-mcp-server@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        CALENDLY_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal access token (Integrations → API & Webhooks).",
        },
      },
    },
  },
  {
    // npm: mcp-server-ntfy; it has no default server, so ntfy.sh is set here.
    slug: "ntfy",
    name: "ntfy",
    description:
      "Reach you on your phone through ntfy — the model sends push notifications to a topic and can wait for your reply, so a long task can ask before it goes on. Works with ntfy.sh or your own ntfy server.",
    repoUrl: "https://github.com/BirajMainali/mcp-server-ntfy",
    runtime: "node",
    installCmd: "true",
    startCmd: "NTFY_SERVER_URL=${NTFY_SERVER_URL:-https://ntfy.sh} npx -y mcp-server-ntfy@1.1.4",
    version: "1.1.4",
    configSchema: {
      properties: {
        NTFY_TOPIC: {
          type: "string",
          required: true,
          description: "Topic name you subscribe to in the ntfy app; pick a hard-to-guess one.",
        },
        NTFY_SERVER_URL: { type: "string", description: "ntfy server (default: https://ntfy.sh)." },
      },
    },
  },
  {
    // npm: ollama-mcp.
    slug: "ollama",
    name: "Ollama",
    description:
      "Use Ollama models from your client — list, pull and inspect models, and chat or generate text and embeddings with them, on Ollama Cloud or your own Ollama server. Requires the Ollama host.",
    repoUrl: "https://github.com/rawveg/ollama-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y ollama-mcp@2.1.0",
    version: "2.1.0",
    configSchema: {
      properties: {
        OLLAMA_HOST: {
          type: "string",
          required: true,
          description:
            "Ollama server reachable from the internet, or https://ollama.com for Ollama Cloud.",
        },
        OLLAMA_API_KEY: { type: "string", secret: true, description: "API key, for Ollama Cloud." },
      },
    },
  },
  {
    // npm: @wkronmiller/consul-mcp-server, read-only.
    slug: "consul",
    name: "Consul",
    description:
      "Inspect a HashiCorp Consul cluster, read-only — service catalog and health checks, nodes, and the key-value store. Requires the Consul address.",
    repoUrl: "https://github.com/wkronmiller/mcp-server-consul",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @wkronmiller/consul-mcp-server@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        CONSUL_HOST: {
          type: "string",
          required: true,
          description: "Consul URL reachable from the internet, e.g. https://consul.example.com.",
        },
      },
    },
  },
  {
    // npm: matomo-mcp.
    slug: "matomo",
    name: "Matomo",
    description:
      "Read Matomo web analytics — visits, page views, referrers, goals, events, devices and live visitors, for any of your sites. Requires your Matomo URL and an auth token.",
    repoUrl: "https://github.com/bonus414/matomo-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y matomo-mcp@2.0.0",
    version: "2.0.0",
    configSchema: {
      properties: {
        MATOMO_URL: {
          type: "string",
          required: true,
          description: "Your Matomo URL, e.g. https://analytics.example.com.",
        },
        MATOMO_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Auth token (Administration → Personal → Security → Auth tokens).",
        },
        MATOMO_SITE_ID: {
          type: "string",
          required: true,
          description: "ID of the site to report on (Administration → Websites → Manage).",
        },
      },
    },
  },
  {
    // npm: @jperelli/graylog-mcp.
    slug: "graylog",
    name: "Graylog",
    description:
      "Search Graylog logs — run searches over a time range, read messages and fields, and list streams. Requires your Graylog URL and an API token.",
    repoUrl: "https://github.com/jperelli/graylog-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @jperelli/graylog-mcp@1.3.0",
    version: "1.3.0",
    configSchema: {
      properties: {
        GRAYLOG_BASE_URL_INSTANCE_1: {
          type: "string",
          required: true,
          description: "Graylog URL reachable from the internet, e.g. https://graylog.example.com.",
        },
        GRAYLOG_API_TOKEN_INSTANCE_1: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (your profile → Edit tokens).",
        },
      },
    },
  },
  // ── Added 2026-12-21 (niche batch 5) ──
  {
    // npm: @upstash/mcp-server, official; email and key are CLI flags.
    slug: "upstash",
    name: "Upstash",
    description:
      "Manage Upstash from the model — create and inspect Redis databases, run Redis commands, look at usage and backups, and work with QStash and Workflow. Requires your Upstash account e-mail and a management API key.",
    repoUrl: "https://github.com/upstash/mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd:
      'npx -y @upstash/mcp-server@0.5.0 --email "$UPSTASH_EMAIL" --api-key "$UPSTASH_API_KEY"',
    version: "0.5.0",
    configSchema: {
      properties: {
        UPSTASH_EMAIL: {
          type: "string",
          required: true,
          description: "E-mail of your Upstash account.",
        },
        UPSTASH_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Management API key (Console → Account → Management API).",
        },
      },
    },
  },
  {
    // npm: sncf-mcp-server, SNCF open-data API (Navitia).
    slug: "sncf",
    name: "SNCF",
    description:
      "Plan train journeys in France with SNCF open data — stations, departures and arrivals, journeys between two places, and disruptions. Requires a free SNCF API key.",
    repoUrl: "https://github.com/kryzo/sncf-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: 'npx -y sncf-mcp-server@1.0.1 --api-key="$SNCF_API_KEY"',
    version: "1.0.1",
    configSchema: {
      properties: {
        SNCF_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Free API key from numerique.sncf.com (Open data → API).",
        },
      },
    },
  },
  {
    // npm: @hanoak/pexels-mcp-server.
    slug: "pexels",
    name: "Pexels",
    description:
      "Find free stock photos and videos on Pexels — search by keyword, colour and orientation, browse curated and popular picks, and get download links with the photographer credit. Requires a free Pexels API key.",
    repoUrl: "https://github.com/hanoak/pexels-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @hanoak/pexels-mcp-server@1.0.2",
    version: "1.0.2",
    configSchema: {
      properties: {
        PEXELS_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Free API key from pexels.com/api.",
        },
      },
    },
  },
  {
    // npm: @orellbuehler/sonarr-mcp.
    slug: "sonarr",
    name: "Sonarr",
    description:
      "Run Sonarr from the model — search and add series, see the calendar of upcoming episodes, the download queue and history, and trigger searches. Requires your Sonarr URL and API key.",
    repoUrl: "https://github.com/OrellBuehler/sonarr-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @orellbuehler/sonarr-mcp@0.4.1",
    version: "0.4.1",
    configSchema: {
      properties: {
        SONARR_URL: {
          type: "string",
          required: true,
          description: "Sonarr URL reachable from the internet, e.g. https://sonarr.example.com.",
        },
        SONARR_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Settings → General → Security).",
        },
      },
    },
  },
  {
    // npm: @orellbuehler/radarr-mcp.
    slug: "radarr",
    name: "Radarr",
    description:
      "Run Radarr from the model — search and add films, see upcoming releases, the download queue and history, and trigger searches. Requires your Radarr URL and API key.",
    repoUrl: "https://github.com/OrellBuehler/radarr-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @orellbuehler/radarr-mcp@0.4.2",
    version: "0.4.2",
    configSchema: {
      properties: {
        RADARR_URL: {
          type: "string",
          required: true,
          description: "Radarr URL reachable from the internet, e.g. https://radarr.example.com.",
        },
        RADARR_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Settings → General → Security).",
        },
      },
    },
  },
  {
    // npm: openproject-mcp.
    slug: "openproject",
    name: "OpenProject",
    description:
      "Work in OpenProject — projects, work packages, statuses, assignees, versions and time entries: search, create and update. Requires your OpenProject URL and an API key.",
    repoUrl: "https://github.com/cyborgx0x/mcp-openproject",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y openproject-mcp@1.0.1",
    version: "1.0.1",
    configSchema: {
      properties: {
        OPENPROJECT_URL: {
          type: "string",
          required: true,
          description: "Your OpenProject URL, e.g. https://projects.example.com.",
        },
        OPENPROJECT_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (My account → Access tokens → API).",
        },
      },
    },
  },
  {
    // npm: @daghis/teamcity-mcp; dev mode by default.
    slug: "teamcity",
    name: "TeamCity",
    description:
      "Work with JetBrains TeamCity — projects and build configurations, builds and their logs, test results and problems, and triggering builds. Requires your TeamCity URL and an access token.",
    repoUrl: "https://github.com/Daghis/teamcity-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @daghis/teamcity-mcp@2.16.1",
    version: "2.16.1",
    configSchema: {
      properties: {
        TEAMCITY_URL: {
          type: "string",
          required: true,
          description: "TeamCity URL reachable from the internet, e.g. https://ci.example.com.",
        },
        TEAMCITY_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token (Profile → Access Tokens).",
        },
        MCP_MODE: {
          type: "string",
          description: "dev (default, fewer tools) or full (adds admin and queue tools).",
        },
      },
    },
  },
  {
    // npm: @octopusdeploy/mcp-server, official; started with --read-only.
    slug: "octopus-deploy",
    name: "Octopus Deploy",
    description:
      "Look into Octopus Deploy, read-only — projects, environments, releases, deployments and their logs, tenants and runbooks. Requires your Octopus server URL and an API key.",
    repoUrl: "https://github.com/OctopusDeploy/mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @octopusdeploy/mcp-server@2.3.3 --read-only",
    version: "2.3.3",
    configSchema: {
      properties: {
        OCTOPUS_SERVER_URL: {
          type: "string",
          required: true,
          description: "Your Octopus URL, e.g. https://example.octopus.app.",
        },
        OCTOPUS_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (your profile → My API keys).",
        },
      },
    },
  },
  {
    // npm: opsgenie-mcp-server.
    slug: "opsgenie",
    name: "Opsgenie",
    description:
      "Handle Opsgenie alerts and on-call — list, acknowledge, close and comment alerts, see who is on call, and look up teams and schedules. Requires an Opsgenie API key.",
    repoUrl: "https://github.com/burakdirin/opsgenie-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y opsgenie-mcp-server@1.1.0",
    version: "1.1.0",
    configSchema: {
      properties: {
        OPSGENIE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key of an Opsgenie API integration (Settings → Integrations → API).",
        },
      },
    },
  },
  {
    // npm: newrelic-mcp.
    slug: "new-relic",
    name: "New Relic",
    description:
      "Query New Relic — run NRQL queries, look at APM applications, alerts and incidents, synthetics and entities. Requires a New Relic user API key and your account ID.",
    repoUrl: "https://github.com/cloudbring/newrelic-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y newrelic-mcp@2.1.0",
    version: "2.1.0",
    configSchema: {
      properties: {
        NEW_RELIC_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "User API key, starting with NRAK- (API keys page).",
        },
        NEW_RELIC_ACCOUNT_ID: {
          type: "string",
          required: true,
          description: "Your New Relic account ID.",
        },
        NEW_RELIC_REGION: { type: "string", description: "US (default) or EU." },
      },
    },
  },
  {
    // npm: jaeger-mcp-server.
    slug: "jaeger",
    name: "Jaeger",
    description:
      "Explore distributed traces in Jaeger — list services and operations, search traces by service, tags and duration, and read a trace span by span. Requires the URL of your Jaeger query API.",
    repoUrl: "https://github.com/serkan-ozal/jaeger-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y jaeger-mcp-server@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        JAEGER_URL: {
          type: "string",
          required: true,
          description:
            "Jaeger query API URL reachable from the internet, e.g. https://jaeger.example.com.",
        },
        JAEGER_PROTOCOL: { type: "string", description: "GRPC (default) or HTTP." },
        JAEGER_PORT: {
          type: "string",
          description: "API port (default 16685 for gRPC, 16686 for HTTP).",
        },
        JAEGER_AUTHORIZATION_HEADER: {
          type: "string",
          secret: true,
          description: "Authorization header to send, e.g. Basic … or Bearer ….",
        },
      },
    },
  },
  {
    // npm: @futuretea/rancher-mcp-server (Go binary); read-only by default.
    slug: "rancher",
    name: "Rancher",
    description:
      "Inspect clusters managed by Rancher, read-only by default — clusters, projects, namespaces, workloads, pods, services, nodes and events. Requires your Rancher URL and an API token.",
    repoUrl: "https://github.com/futuretea/rancher-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd:
      'npx -y @futuretea/rancher-mcp-server@0.9.0 --rancher-server-url "$RANCHER_SERVER_URL" --rancher-token "$RANCHER_TOKEN"',
    version: "0.9.0",
    configSchema: {
      properties: {
        RANCHER_SERVER_URL: {
          type: "string",
          required: true,
          description: "Your Rancher URL, e.g. https://rancher.example.com.",
        },
        RANCHER_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (avatar → Account & API Keys).",
        },
      },
    },
  },
  {
    // npm: loops-mcp-server.
    slug: "loops",
    name: "Loops",
    description:
      "Work with Loops e-mail — contacts and their properties, mailing lists, events that trigger loops, and transactional e-mails. Requires a Loops API key.",
    repoUrl: "https://github.com/robertalv/loops-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y loops-mcp-server@1.0.2",
    version: "1.0.2",
    configSchema: {
      properties: {
        LOOPS_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Settings → API).",
        },
      },
    },
  },
  {
    // npm: telegram-mcp-bot (Bot API, not a user account).
    slug: "telegram",
    name: "Telegram",
    description:
      "Talk to you through a Telegram bot — the model sends you messages, photos and files and reads your replies, so a long task can report and ask on Telegram. Requires the token of a bot you create with @BotFather; message the bot once to link the chat.",
    repoUrl: "https://github.com/hatip5656/telegram-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y telegram-mcp-bot@1.1.0",
    version: "1.1.0",
    configSchema: {
      properties: {
        TELEGRAM_BOT_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Bot token from @BotFather.",
        },
      },
    },
  },
  {
    // npm: mistral-mcp.
    slug: "mistral",
    name: "Mistral AI",
    description:
      "Use Mistral AI models from your client — chat and completion, code with Codestral, embeddings, OCR of documents and moderation, through the Mistral API. Requires a Mistral API key.",
    repoUrl: "https://github.com/Swih/mistral-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mistral-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        MISTRAL_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key from console.mistral.ai.",
        },
        MISTRAL_DEFAULT_MODEL: {
          type: "string",
          description: "Default model, e.g. mistral-large-latest.",
        },
      },
    },
  },
  {
    // npm: @mahesvara/emby-mcp-server.
    slug: "emby",
    name: "Emby",
    description:
      "Browse an Emby media server — search the libraries, see what is new and what is being watched, sessions, playlists and collections. Requires your Emby URL and an API key.",
    repoUrl: "https://github.com/mahesvara/emby-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @mahesvara/emby-mcp-server@1.2.0",
    version: "1.2.0",
    configSchema: {
      properties: {
        EMBY_SERVER_URL: {
          type: "string",
          required: true,
          description: "Emby URL reachable from the internet, e.g. https://emby.example.com.",
        },
        EMBY_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Dashboard → API Keys).",
        },
      },
    },
  },
  {
    // npm: @dynatrace-oss/dynatrace-mcp-server, official.
    slug: "dynatrace",
    name: "Dynatrace",
    description:
      "Investigate with Dynatrace — problems and vulnerabilities, logs and metrics through DQL queries on Grail, entities, and Davis analysers. Requires your Dynatrace platform URL and a platform token.",
    repoUrl: "https://github.com/dynatrace-oss/dynatrace-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @dynatrace-oss/dynatrace-mcp-server@2.1.2",
    version: "2.1.2",
    configSchema: {
      properties: {
        DT_ENVIRONMENT: {
          type: "string",
          required: true,
          description:
            "Platform URL, e.g. https://abc12345.apps.dynatrace.com (not a classic live URL).",
        },
        DT_PLATFORM_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Platform token with the scopes you need (Account Management → Platform tokens).",
        },
      },
    },
  },
  {
    // npm: @vonage/vonage-mcp-server-api-bindings, official.
    slug: "vonage",
    name: "Vonage",
    description:
      "Use the Vonage communication APIs — check your balance and numbers, send SMS, WhatsApp and RCS messages, and look up applications. Requires a Vonage API key and secret; messages are billed to your Vonage account.",
    repoUrl: "https://github.com/Vonage-Community/vonage-mcp-server-api-bindings",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @vonage/vonage-mcp-server-api-bindings@1.5.1",
    version: "1.5.1",
    configSchema: {
      properties: {
        VONAGE_API_KEY: {
          type: "string",
          required: true,
          description: "API key (Vonage dashboard → API settings).",
        },
        VONAGE_API_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "API secret.",
        },
        VONAGE_APPLICATION_ID: {
          type: "string",
          description: "Application ID, for the Messages API.",
        },
        VONAGE_PRIVATE_KEY64: {
          type: "string",
          secret: true,
          description: "The application’s private key, base64-encoded.",
        },
        VONAGE_VIRTUAL_NUMBER: { type: "string", description: "Your Vonage number to send from." },
      },
    },
  },
  {
    // npm: @crashbytes/pusher-mcp-server.
    slug: "pusher",
    name: "Pusher",
    description:
      "Work with Pusher Channels — trigger events on channels, list occupied channels and their users, and check channel state. Requires your Pusher app ID, key, secret and cluster.",
    repoUrl: "https://github.com/CrashBytes/pusher-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @crashbytes/pusher-mcp-server@1.0.19",
    version: "1.0.19",
    configSchema: {
      properties: {
        PUSHER_APP_ID: { type: "string", required: true, description: "App ID (App Keys page)." },
        PUSHER_KEY: { type: "string", required: true, description: "App key." },
        PUSHER_SECRET: { type: "string", required: true, secret: true, description: "App secret." },
        PUSHER_CLUSTER: {
          type: "string",
          required: true,
          description: "Cluster, e.g. eu, us2 or ap1.",
        },
      },
    },
  },
  // ── Added 2026-12-21 (niche batch 6) ──
  {
    // npm: @shortcut/mcp, official.
    slug: "shortcut",
    name: "Shortcut",
    description:
      "Work in Shortcut — stories, epics, iterations, objectives and teams: search, create and update stories, move them through the workflow and comment. Requires a Shortcut API token.",
    repoUrl: "https://github.com/useshortcut/mcp-server-shortcut",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @shortcut/mcp@0.25.0",
    version: "0.25.0",
    configSchema: {
      properties: {
        SHORTCUT_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (Settings → API Tokens).",
        },
      },
    },
  },
  {
    // npm: canvas-lms-mcp-local; read-only unless CANVAS_ALLOW_WRITES.
    slug: "canvas-lms",
    name: "Canvas LMS",
    description:
      "Use Canvas LMS from the model — courses, assignments and due dates, grades, announcements, modules and files. Read-only unless you allow writes. Requires your Canvas URL and an access token.",
    repoUrl: "https://github.com/Fireiscoolsolo/canvas-lms-mcp-local",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y canvas-lms-mcp-local@1.4.0",
    version: "1.4.0",
    configSchema: {
      properties: {
        CANVAS_BASE_URL: {
          type: "string",
          required: true,
          description: "Your Canvas URL, e.g. https://school.instructure.com.",
        },
        CANVAS_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token (Account → Settings → New access token).",
        },
        CANVAS_ALLOW_WRITES: {
          type: "string",
          description: "Set to true to allow changes such as submissions.",
        },
      },
    },
  },
  {
    // PyPI: langsmith-mcp-server, official.
    slug: "langsmith",
    name: "LangSmith",
    description:
      "Look into LangSmith — conversation threads, runs and traces, prompts, datasets and experiments, to debug and evaluate LLM apps. Requires a LangSmith API key.",
    repoUrl: "https://github.com/langchain-ai/langsmith-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx langsmith-mcp-server@0.1.1",
    version: "0.1.1",
    configSchema: {
      properties: {
        LANGSMITH_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Settings → API Keys).",
        },
        LANGSMITH_WORKSPACE_ID: {
          type: "string",
          description: "Workspace ID, if the key covers several workspaces.",
        },
        LANGSMITH_ENDPOINT: {
          type: "string",
          description: "API URL, e.g. https://eu.api.smith.langchain.com for the EU region.",
        },
      },
    },
  },
  {
    // npm: @chrischall/tripadvisor-mcp, official Content API.
    slug: "tripadvisor",
    name: "Tripadvisor",
    description:
      "Find hotels, restaurants and attractions with Tripadvisor — search by name or around a place, then get details, ratings, reviews and photos. Requires a Tripadvisor Content API key.",
    repoUrl: "https://github.com/chrischall/tripadvisor-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @chrischall/tripadvisor-mcp@1.2.1",
    version: "1.2.1",
    configSchema: {
      properties: {
        TRIPADVISOR_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Content API key from tripadvisor.com/developers.",
        },
      },
    },
  },
  {
    // npm: surrealdb-mcp-server.
    slug: "surrealdb",
    name: "SurrealDB",
    description:
      "Query SurrealDB — run SurrealQL, select, create, update and delete records, and work with relations between them. Requires the URL, namespace, database and credentials of your SurrealDB.",
    repoUrl: "https://github.com/nsxdavid/surrealdb-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y surrealdb-mcp-server@0.2.0",
    version: "0.2.0",
    configSchema: {
      properties: {
        SURREALDB_URL: {
          type: "string",
          required: true,
          description: "Endpoint reachable from the internet, e.g. wss://db.example.com/rpc.",
        },
        SURREALDB_NS: { type: "string", required: true, description: "Namespace." },
        SURREALDB_DB: { type: "string", required: true, description: "Database." },
        SURREALDB_USER: { type: "string", required: true, description: "Username." },
        SURREALDB_PASS: { type: "string", required: true, secret: true, description: "Password." },
      },
    },
  },
  {
    // npm: gitbook-mcp.
    slug: "gitbook",
    name: "GitBook",
    description:
      "Read your GitBook docs — organizations, spaces, pages and their content, collections and files, and search across a space. Requires a GitBook API token.",
    repoUrl: "https://github.com/rickysullivan/gitbook-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y gitbook-mcp@1.0.4",
    version: "1.0.4",
    configSchema: {
      properties: {
        GITBOOK_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal access token (Settings → Developer settings).",
        },
        GITBOOK_ORGANIZATION_ID: { type: "string", description: "Default organization ID." },
        GITBOOK_SPACE_ID: { type: "string", description: "Default space ID." },
      },
    },
  },
  {
    // npm: @timlukahorstmann/mcp-weather.
    slug: "accuweather",
    name: "AccuWeather",
    description:
      "Get the weather from AccuWeather — current conditions and hourly and daily forecasts for any place. Requires a free AccuWeather API key.",
    repoUrl: "https://github.com/TimLukaHorstmann/mcp-weather",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @timlukahorstmann/mcp-weather@0.4.2",
    version: "0.4.2",
    configSchema: {
      properties: {
        ACCUWEATHER_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Free API key from developer.accuweather.com.",
        },
      },
    },
  },
  {
    // npm: okta-mcp-server; READ_ONLY_MODE defaults to true.
    slug: "okta",
    name: "Okta",
    description:
      "Administer Okta, read-only by default — users, groups, applications and their assignments, policies and system logs. Requires your Okta domain and an API token.",
    repoUrl: "https://github.com/vibe-coders-only/okta-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "READ_ONLY_MODE=${READ_ONLY_MODE:-true} npx -y okta-mcp-server@2.1.1",
    version: "2.1.1",
    configSchema: {
      properties: {
        OKTA_DOMAIN: {
          type: "string",
          required: true,
          description: "Your Okta domain, e.g. example.okta.com.",
        },
        OKTA_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (Security → API → Tokens).",
        },
        READ_ONLY_MODE: {
          type: "string",
          description: "true (default) or false to allow changes.",
        },
      },
    },
  },
  {
    // PyPI: mcp-arangodb-async.
    slug: "arangodb",
    name: "ArangoDB",
    description:
      "Work with ArangoDB — run AQL queries, manage collections, documents, indexes and graphs, and traverse relations. Requires the URL, database and credentials of your ArangoDB.",
    repoUrl: "https://github.com/PCfVW/mcp-arango-async",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 mcp-arangodb-async@0.5.4",
    version: "0.5.4",
    configSchema: {
      properties: {
        ARANGO_URL: {
          type: "string",
          required: true,
          description: "URL reachable from the internet, e.g. https://arango.example.com:8529.",
        },
        ARANGO_DB: { type: "string", required: true, description: "Database name." },
        ARANGO_USERNAME: { type: "string", required: true, description: "Username." },
        ARANGO_PASSWORD: { type: "string", required: true, secret: true, description: "Password." },
      },
    },
  },
  {
    // PyPI: trino-mcp.
    slug: "trino",
    name: "Trino",
    description:
      "Query data through Trino — list catalogs, schemas and tables, describe columns and run SQL across every source Trino is connected to. Requires the host and user of your Trino cluster.",
    repoUrl: "https://github.com/weijie-tan3/trino-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd:
      "TRINO_HTTP_SCHEME=${TRINO_HTTP_SCHEME:-https} TRINO_PORT=${TRINO_PORT:-443} uvx trino-mcp@0.2.7",
    version: "0.2.7",
    configSchema: {
      properties: {
        TRINO_HOST: {
          type: "string",
          required: true,
          description: "Host reachable from the internet, e.g. trino.example.com.",
        },
        TRINO_USER: { type: "string", required: true, description: "Username." },
        TRINO_PASSWORD: {
          type: "string",
          secret: true,
          description: "Password (password authentication over HTTPS, the default).",
        },
        AUTH_METHOD: {
          type: "string",
          description: "PASSWORD (default) or NONE for a cluster without authentication.",
        },
        TRINO_PORT: { type: "string", description: "Port (default 443)." },
        TRINO_HTTP_SCHEME: { type: "string", description: "https (default) or http." },
        TRINO_CATALOG: { type: "string", description: "Default catalog." },
        TRINO_SCHEMA: { type: "string", description: "Default schema." },
      },
    },
  },
  {
    // PyPI: timescaledb-mcp.
    slug: "timescaledb",
    name: "TimescaleDB",
    description:
      "Analyse time series in TimescaleDB — list hypertables, run SQL with time buckets and continuous aggregates, and look at chunks and compression. Requires the connection details of your database.",
    repoUrl: "https://github.com/brunoprela/timescaledb-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 timescaledb-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        TIMESCALEDB_HOST: {
          type: "string",
          required: true,
          description: "Host reachable from the internet.",
        },
        TIMESCALEDB_DATABASE: { type: "string", required: true, description: "Database name." },
        TIMESCALEDB_USER: { type: "string", required: true, description: "Username." },
        TIMESCALEDB_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Password.",
        },
        TIMESCALEDB_PORT: { type: "string", description: "Port (default 5432)." },
      },
    },
  },
  {
    // PyPI: moodle-mcp.
    slug: "moodle",
    name: "Moodle",
    description:
      "Use Moodle from the model — your courses and their content, assignments and deadlines, grades, forums and calendar events. Requires the web-service URL of your Moodle and a token.",
    repoUrl: "https://github.com/loyaniu/moodle-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx moodle-mcp@0.3.0",
    version: "0.3.0",
    configSchema: {
      properties: {
        MOODLE_URL: {
          type: "string",
          required: true,
          description:
            "Web-service URL, e.g. https://moodle.example.com/webservice/rest/server.php.",
        },
        MOODLE_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Web-service token (Preferences → Security keys).",
        },
      },
    },
  },
  {
    // npm: hasura-mcp-server; endpoint and secret are CLI flags.
    slug: "hasura",
    name: "Hasura",
    description:
      "Query a Hasura GraphQL API — introspect the schema, list tables and their fields, and run queries and mutations. Requires your Hasura GraphQL endpoint and admin secret.",
    repoUrl: "https://github.com/suryarajendhran/hasura-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd:
      'npx -y hasura-mcp-server@0.1.2 --endpoint "$HASURA_GRAPHQL_ENDPOINT" --x-hasura-admin-secret "$HASURA_ADMIN_SECRET"',
    version: "0.1.2",
    configSchema: {
      properties: {
        HASURA_GRAPHQL_ENDPOINT: {
          type: "string",
          required: true,
          description: "GraphQL endpoint, e.g. https://example.hasura.app/v1/graphql.",
        },
        HASURA_ADMIN_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Admin secret (x-hasura-admin-secret).",
        },
      },
    },
  },
  {
    // npm: dynamic-pocketbase-mcp.
    slug: "pocketbase",
    name: "PocketBase",
    description:
      "Work with a PocketBase backend — list collections and their schema, and search, create, update and delete records. Requires your PocketBase URL and a superuser e-mail and password or a token.",
    repoUrl: "https://github.com/fadlee/dynamic-pocketbase-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y dynamic-pocketbase-mcp@2.3.1",
    version: "2.3.1",
    configSchema: {
      properties: {
        POCKETBASE_URL: {
          type: "string",
          required: true,
          description: "PocketBase URL, e.g. https://pb.example.com.",
        },
        POCKETBASE_ADMIN_EMAIL: { type: "string", description: "Superuser e-mail." },
        POCKETBASE_ADMIN_PASSWORD: {
          type: "string",
          secret: true,
          description: "Superuser password.",
        },
        POCKETBASE_TOKEN: {
          type: "string",
          secret: true,
          description: "Auth token, instead of e-mail and password.",
        },
      },
    },
  },
  {
    // npm: strapi-mcp.
    slug: "strapi",
    name: "Strapi",
    description:
      "Manage Strapi content — content types and their fields, entries to search, create, update and publish, and media uploads. Requires your Strapi URL and an API token.",
    repoUrl: "https://github.com/l33tdawg/strapi-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y strapi-mcp@0.2.3",
    version: "0.2.3",
    configSchema: {
      properties: {
        STRAPI_URL: {
          type: "string",
          required: true,
          description: "Strapi URL, e.g. https://cms.example.com.",
        },
        STRAPI_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (Settings → API Tokens).",
        },
      },
    },
  },
  {
    // npm: deepseek-mcp-server.
    slug: "deepseek",
    name: "DeepSeek",
    description:
      "Use DeepSeek models from your client — chat with DeepSeek-V3 or the R1 reasoning model and get completions through the DeepSeek API. Requires a DeepSeek API key.",
    repoUrl: "https://github.com/DMontgomery40/deepseek-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y deepseek-mcp-server@1.0.1",
    version: "1.0.1",
    configSchema: {
      properties: {
        DEEPSEEK_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key from platform.deepseek.com.",
        },
      },
    },
  },
  {
    // PyPI: mcp-redmine (date-versioned).
    slug: "redmine",
    name: "Redmine",
    description:
      "Work in Redmine — projects, issues, trackers, statuses, time entries and wiki pages, through the whole Redmine REST API. Requires your Redmine URL and an API key.",
    repoUrl: "https://github.com/runekaagaard/mcp-redmine",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --python 3.12 mcp-redmine@2026.10.15.204909",
    version: "2026.10.15.204909",
    configSchema: {
      properties: {
        REDMINE_URL: {
          type: "string",
          required: true,
          description: "Your Redmine URL, e.g. https://redmine.example.com.",
        },
        REDMINE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (My account → API access key).",
        },
      },
    },
  },
  {
    // npm: codecov-mcp-server; key and repo URL are CLI flags.
    slug: "codecov",
    name: "Codecov",
    description:
      "Find gaps in test coverage with Codecov — coverage of a repository, its files and their uncovered lines, to decide what to test next. Requires a Codecov API key and the repository URL.",
    repoUrl: "https://github.com/stedwick/codecov-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd:
      'npx -y codecov-mcp-server@0.1.5 --api-key "$CODECOV_API_KEY" --git-url "$CODECOV_GIT_URL"',
    version: "0.1.5",
    configSchema: {
      properties: {
        CODECOV_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Settings → Access → Generate token).",
        },
        CODECOV_GIT_URL: {
          type: "string",
          required: true,
          description: "Repository URL, e.g. https://github.com/owner/repo.",
        },
      },
    },
  },
  {
    // npm: @enescinar/twitter-mcp; X API usage is billed by X.
    slug: "x-twitter",
    name: "X (Twitter)",
    description:
      "Post on X and search it — publish posts from your account and search recent posts. Requires the four keys of an X developer app; X bills API usage separately.",
    repoUrl: "https://github.com/EnesCinr/twitter-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @enescinar/twitter-mcp@0.3.0",
    version: "0.3.0",
    configSchema: {
      properties: {
        API_KEY: {
          type: "string",
          required: true,
          description: "API key (developer portal → your app → Keys and tokens).",
        },
        API_SECRET_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key secret.",
        },
        ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token, with read and write permission.",
        },
        ACCESS_TOKEN_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token secret.",
        },
      },
    },
  },
  {
    // npm: @ric_/forgejo-mcp (Forgejo and Gitea, e.g. Codeberg).
    slug: "forgejo",
    name: "Forgejo",
    description:
      "Work on a Forgejo or Gitea instance such as Codeberg — repositories, files and commits, issues and labels, pull requests and reviews, releases and Actions. Requires the instance URL and an access token.",
    repoUrl: "https://code.squarecows.com/SquareCows/forgejo-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @ric_/forgejo-mcp@0.4.0",
    version: "0.4.0",
    configSchema: {
      properties: {
        FORGEJO_URL: {
          type: "string",
          required: true,
          description: "Instance URL, e.g. https://codeberg.org.",
        },
        FORGEJO_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token (Settings → Applications → Generate token).",
        },
      },
    },
  },
  // ── Added 2026-12-21 (niche batch 7) ──
  {
    // npm: @yilin-jing/producthunt-mcp.
    slug: "producthunt",
    name: "Product Hunt",
    description:
      "Explore Product Hunt — today’s and past launches, a product’s votes, comments and makers, topics and collections, to watch a market or prepare a launch. Requires a Product Hunt API token.",
    repoUrl: "https://github.com/Jing-yilin/producthunt-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @yilin-jing/producthunt-mcp@1.2.0",
    version: "1.2.0",
    configSchema: {
      properties: {
        PRODUCTHUNT_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Developer token (API dashboard → your app → Developer token).",
        },
      },
    },
  },
  {
    // npm: @blaze-money/betterstack-logs-mcp.
    slug: "better-stack",
    name: "Better Stack",
    description:
      "Search your Better Stack logs — list sources, query logs with SQL over a time range, and find errors and patterns. Requires a Better Stack API token and the ClickHouse query credentials of your sources.",
    repoUrl: "https://github.com/blaze-xyz/betterstack-logs-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @blaze-money/betterstack-logs-mcp@1.0.10",
    version: "1.0.10",
    configSchema: {
      properties: {
        BETTERSTACK_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Telemetry API token (Integrations → API tokens).",
        },
        BETTERSTACK_CLICKHOUSE_USERNAME: {
          type: "string",
          required: true,
          description: "ClickHouse username (Logs → Dashboards → Connect remotely).",
        },
        BETTERSTACK_CLICKHOUSE_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "ClickHouse password.",
        },
        BETTERSTACK_CLICKHOUSE_QUERY_ENDPOINT: {
          type: "string",
          required: true,
          description: "ClickHouse query endpoint (Logs → Dashboards → Connect remotely).",
        },
      },
    },
  },
  {
    // npm: square-mcp-server, official; DISALLOW_WRITES defaults to true.
    slug: "square",
    name: "Square",
    description:
      "Look into your Square business, read-only by default — payments, orders, catalogue and inventory, customers, locations and team. Requires a Square access token.",
    repoUrl: "https://github.com/square/square-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "DISALLOW_WRITES=${DISALLOW_WRITES:-true} npx -y square-mcp-server@0.1.2 start",
    version: "0.1.2",
    configSchema: {
      properties: {
        ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token (Developer Console → your app → Credentials).",
        },
        SANDBOX: { type: "string", description: "true to use the Square sandbox." },
        DISALLOW_WRITES: {
          type: "string",
          description: "true (default) or false to allow changes.",
        },
      },
    },
  },
  {
    // npm: @makehq/mcp-server, official.
    slug: "make",
    name: "Make",
    description:
      "Run your Make scenarios as tools — every on-demand scenario of your team becomes a tool the model can call, with its inputs, and returns the scenario output. Requires a Make API key, your zone and team ID.",
    repoUrl: "https://github.com/integromat/make-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @makehq/mcp-server@0.5.0",
    version: "0.5.0",
    configSchema: {
      properties: {
        MAKE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Profile → API access), with scenarios:read and scenarios:run.",
        },
        MAKE_ZONE: {
          type: "string",
          required: true,
          description: "Your zone, e.g. eu1.make.com or us1.make.com.",
        },
        MAKE_TEAM: {
          type: "string",
          required: true,
          description: "Team ID (in the URL of the Team page).",
        },
      },
    },
  },
  {
    // npm: zulip-mcp-server.
    slug: "zulip",
    name: "Zulip",
    description:
      "Work in Zulip — read and send messages in streams and topics, direct messages, search, reactions, and users and streams. Requires your Zulip URL and the e-mail and API key of a bot or user.",
    repoUrl: "https://www.npmjs.com/package/zulip-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y zulip-mcp-server@2.2.0",
    version: "2.2.0",
    configSchema: {
      properties: {
        ZULIP_REALM: {
          type: "string",
          required: true,
          description: "Your Zulip URL, e.g. https://example.zulipchat.com.",
        },
        ZULIP_EMAIL: { type: "string", required: true, description: "E-mail of the bot or user." },
        ZULIP_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Settings → Account & privacy, or the bot’s settings).",
        },
      },
    },
  },
  {
    // npm: terraform-mcp-server; no key for the public registry.
    slug: "terraform-registry",
    name: "Terraform Registry",
    description:
      "Look things up in the Terraform Registry — providers and their resources and data sources, argument references and examples, and modules with their inputs and outputs. No key needed.",
    repoUrl: "https://www.npmjs.com/package/terraform-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y terraform-mcp-server@0.13.0",
    version: "0.13.0",
    configSchema: {
      properties: {
        TFC_TOKEN: {
          type: "string",
          secret: true,
          description: "HCP Terraform token, only for the workspace and run tools.",
        },
      },
    },
  },
  {
    // npm: sonarqube-mcp-server.
    slug: "sonarqube",
    name: "SonarQube",
    description:
      "Check code quality with SonarQube or SonarCloud — projects, quality gates, issues and security hotspots, metrics and coverage. Requires your SonarQube URL and a token.",
    repoUrl: "https://github.com/sapientpants/sonarqube-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y sonarqube-mcp-server@1.10.21",
    version: "1.10.21",
    configSchema: {
      properties: {
        SONARQUBE_URL: {
          type: "string",
          required: true,
          description: "Server URL, e.g. https://sonarcloud.io or https://sonar.example.com.",
        },
        SONARQUBE_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "User token (My Account → Security).",
        },
        SONARQUBE_ORGANIZATION: {
          type: "string",
          description: "Organization key, for SonarCloud.",
        },
      },
    },
  },
  {
    // npm: @houtini/gemini-mcp.
    slug: "gemini",
    name: "Google Gemini",
    description:
      "Use Google Gemini from your client — chat and second opinions, answers grounded in Google Search, image analysis and generation, and deep research. Requires a Gemini API key.",
    repoUrl: "https://github.com/houtini-ai/gemini-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @houtini/gemini-mcp@2.10.1",
    version: "2.10.1",
    configSchema: {
      properties: {
        GEMINI_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key from aistudio.google.com.",
        },
        GEMINI_DEFAULT_MODEL: {
          type: "string",
          description: "Default model, e.g. gemini-2.5-flash.",
        },
      },
    },
  },
  {
    // npm: lemonsqueezy-mcp-server.
    slug: "lemon-squeezy",
    name: "Lemon Squeezy",
    description:
      "Look into your Lemon Squeezy store — orders, subscriptions, customers, products and variants, discounts and licence keys. Requires a Lemon Squeezy API key.",
    repoUrl: "https://github.com/IntrepidServicesLLC/lemonsqueezy-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y lemonsqueezy-mcp-server@1.0.3",
    version: "1.0.3",
    configSchema: {
      properties: {
        LEMONSQUEEZY_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Settings → API).",
        },
      },
    },
  },
  {
    // PyPI: databricks-mcp-server.
    slug: "databricks",
    name: "Databricks",
    description:
      "Work with Databricks — clusters, jobs and their runs, notebooks and the workspace, Unity Catalog, and SQL on a warehouse. Requires your workspace URL and a personal access token.",
    repoUrl: "https://pypi.org/project/databricks-mcp-server/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 databricks-mcp-server@0.4.4",
    version: "0.4.4",
    configSchema: {
      properties: {
        DATABRICKS_HOST: {
          type: "string",
          required: true,
          description: "Workspace URL, e.g. https://adb-123.azuredatabricks.net.",
        },
        DATABRICKS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal access token (Settings → Developer → Access tokens).",
        },
        DATABRICKS_WAREHOUSE_ID: {
          type: "string",
          description: "SQL warehouse ID, for SQL queries.",
        },
      },
    },
  },
  {
    // PyPI: lastfm-mcp.
    slug: "lastfm",
    name: "Last.fm",
    description:
      "Explore music with Last.fm — artists, albums and tracks with similar picks and tags, charts, and a user’s listening history and top artists. Requires a free Last.fm API key.",
    repoUrl: "https://pypi.org/project/lastfm-mcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 lastfm-mcp@0.1.1",
    version: "0.1.1",
    configSchema: {
      properties: {
        LASTFM_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Free API key from last.fm/api/account/create.",
        },
      },
    },
  },
  {
    // npm: lichess-mcp.
    slug: "lichess",
    name: "Lichess",
    description:
      "Chess with Lichess — look up players, ratings and games, analyse positions with the cloud engine, solve puzzles, and browse the opening explorer. No key needed for public data.",
    repoUrl: "https://www.npmjs.com/package/lichess-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y lichess-mcp@1.1.1",
    version: "1.1.1",
    configSchema: { properties: {} },
  },
  {
    // npm: mcp-pihole-server (Pi-hole v6 API).
    slug: "pi-hole",
    name: "Pi-hole",
    description:
      "Manage Pi-hole — blocking status and statistics, top domains and clients, the query log, allow and block lists, and turning blocking off for a while. Requires your Pi-hole URL and an app password.",
    repoUrl: "https://github.com/aplaceforallmystuff/mcp-pihole",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-pihole-server@1.1.0",
    version: "1.1.0",
    configSchema: {
      properties: {
        PIHOLE_URL: {
          type: "string",
          required: true,
          description: "Pi-hole URL reachable from the internet, e.g. https://pihole.example.com.",
        },
        PIHOLE_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "App password (Settings → Web interface / API).",
        },
      },
    },
  },
  {
    // npm: @richard-stovall/opnsense-mcp-server.
    slug: "opnsense",
    name: "OPNsense",
    description:
      "Administer an OPNsense firewall — interfaces, firewall rules and aliases, DHCP leases, routes, services, and system status. Requires your OPNsense URL and an API key and secret.",
    repoUrl: "https://github.com/richard-stovall/opnsense-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @richard-stovall/opnsense-mcp-server@0.5.3",
    version: "0.5.3",
    configSchema: {
      properties: {
        OPNSENSE_URL: {
          type: "string",
          required: true,
          description: "OPNsense URL reachable from the internet, e.g. https://fw.example.com.",
        },
        OPNSENSE_API_KEY: {
          type: "string",
          required: true,
          description: "API key (System → Access → Users → API keys).",
        },
        OPNSENSE_API_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "API secret.",
        },
        OPNSENSE_VERIFY_SSL: {
          type: "string",
          description: "false for a self-signed certificate.",
        },
      },
    },
  },
  {
    // PyPI: giphy-mcp.
    slug: "giphy",
    name: "GIPHY",
    description:
      "Find GIFs on GIPHY — search by keyword and get links ready to paste. Requires a free GIPHY API key.",
    repoUrl: "https://github.com/Szatek/giphy-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 giphy-mcp@2.0.0 run",
    version: "2.0.0",
    configSchema: {
      properties: {
        GIPHY_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Free API key from developers.giphy.com.",
        },
      },
    },
  },
  {
    // npm: @calcom/cal-mcp, official.
    slug: "cal-com",
    name: "Cal.com",
    description:
      "Work with Cal.com scheduling — event types, availability and schedules, bookings to look up, reschedule or cancel. Requires a Cal.com API key.",
    repoUrl: "https://github.com/calcom/cal-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @calcom/cal-mcp@0.0.6",
    version: "0.0.6",
    configSchema: {
      properties: {
        CAL_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Settings → Developer → API keys).",
        },
      },
    },
  },
  {
    // PyPI: myanimelist-mcp.
    slug: "myanimelist",
    name: "MyAnimeList",
    description:
      "Explore anime and manga with MyAnimeList — search, details, rankings and seasonal anime, and, with a refresh token, your own lists. Requires a MyAnimeList client ID.",
    repoUrl: "https://github.com/UmutKDev/myanimelist-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx myanimelist-mcp@0.5.1",
    version: "0.5.1",
    configSchema: {
      properties: {
        MAL_CLIENT_ID: {
          type: "string",
          required: true,
          description: "Client ID (Account → API → Create ID).",
        },
        MAL_CLIENT_SECRET: {
          type: "string",
          secret: true,
          description: "Client secret, for your lists.",
        },
        MAL_REFRESH_TOKEN: {
          type: "string",
          secret: true,
          description: "Refresh token, for your lists.",
        },
      },
    },
  },
  {
    // npm: typeform-mcp-server.
    slug: "typeform",
    name: "Typeform",
    description:
      "Work with Typeform — list and read your forms, create and update them, and fetch and analyse their responses. Requires a Typeform personal access token.",
    repoUrl: "https://www.npmjs.com/package/typeform-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y typeform-mcp-server@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        TYPEFORM_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal access token (Account → Your settings → Personal tokens).",
        },
      },
    },
  },
  {
    // PyPI: uptime-kuma-mcp-server.
    slug: "uptime-kuma",
    name: "Uptime Kuma",
    description:
      "Manage Uptime Kuma monitors from the model — list monitors and their status, and add or remove monitors. Requires your Uptime Kuma URL and an account.",
    repoUrl: "https://github.com/camusama/uptime-kuma-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 uptime-kuma-mcp-server@0.1.15",
    version: "0.1.15",
    configSchema: {
      properties: {
        KUMA_URL: {
          type: "string",
          required: true,
          description:
            "Uptime Kuma URL reachable from the internet, e.g. https://status.example.com.",
        },
        KUMA_USERNAME: { type: "string", required: true, description: "Username." },
        KUMA_PASSWORD: { type: "string", required: true, secret: true, description: "Password." },
      },
    },
  },
  {
    // PyPI: mcp-mixpanel.
    slug: "mixpanel",
    name: "Mixpanel",
    description:
      "Query Mixpanel analytics — events, funnels and user profiles, and add annotations to your charts. Requires a Mixpanel API secret.",
    repoUrl: "https://pypi.org/project/mcp-mixpanel/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 mcp-mixpanel@0.0.2",
    version: "0.0.2",
    configSchema: {
      properties: {
        MIXPANEL_API_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Project API secret (Project settings).",
        },
        MIXPANEL_PROJECT_ID: { type: "string", description: "Project ID." },
      },
    },
  },
  // ── Added 2026-12-22 (niche batch 8) ──
  {
    // npm: @hanoak/pixabay-mcp-server.
    slug: "pixabay",
    name: "Pixabay",
    description:
      "Find free images and videos on Pixabay — photos, illustrations, vectors and clips by keyword, colour, orientation and category, with download links. Requires a free Pixabay API key.",
    repoUrl: "https://github.com/hanoak/pixabay-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @hanoak/pixabay-mcp-server@1.0.1",
    version: "1.0.1",
    configSchema: {
      properties: {
        PIXABAY_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Free API key from pixabay.com/api/docs.",
        },
      },
    },
  },
  {
    // npm: @chrischall/flightaware-mcp (AeroAPI).
    slug: "flightaware",
    name: "FlightAware",
    description:
      "Track flights with FlightAware AeroAPI — a flight’s status and position, departures and arrivals at an airport, operators and aircraft. Requires an AeroAPI key; FlightAware bills queries per call.",
    repoUrl: "https://github.com/chrischall/flightaware-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @chrischall/flightaware-mcp@1.5.0",
    version: "1.5.0",
    configSchema: {
      properties: {
        AEROAPI_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "AeroAPI key (flightaware.com/aeroapi → Portal → API keys).",
        },
      },
    },
  },
  {
    // npm: @koyeb/mcp-server, official.
    slug: "koyeb",
    name: "Koyeb",
    description:
      "Deploy and run apps on Koyeb — apps and services, deployments and their logs, instances, domains and secrets. Requires a Koyeb API token.",
    repoUrl: "https://github.com/koyeb/mcp-server-koyeb",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @koyeb/mcp-server@1.0.9",
    version: "1.0.9",
    configSchema: {
      properties: {
        KOYEB_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (Settings → API).",
        },
      },
    },
  },
  {
    // npm: iconify-mcp-server; public API, no key.
    slug: "iconify",
    name: "Iconify",
    description:
      "Find icons with Iconify — search over 200,000 open-source icons from sets such as Material, Lucide and Tabler, and get their SVG. No key needed.",
    repoUrl: "https://github.com/imjac0b/iconify-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y iconify-mcp-server@1.0.4",
    version: "1.0.4",
    configSchema: { properties: {} },
  },
  {
    // PyPI: wallabag-mcp.
    slug: "wallabag",
    name: "wallabag",
    description:
      "Work with your wallabag read-it-later library — save articles, search and read them, and manage tags, stars and archive. Requires your wallabag URL, an API client and your account.",
    repoUrl: "https://pypi.org/project/wallabag-mcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 wallabag-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        WALLABAG_BASE_URL: {
          type: "string",
          required: true,
          description: "Your wallabag URL, e.g. https://app.wallabag.it.",
        },
        WALLABAG_CLIENT_ID: {
          type: "string",
          required: true,
          description: "API client ID (API clients management).",
        },
        WALLABAG_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "API client secret.",
        },
        WALLABAG_USERNAME: { type: "string", required: true, description: "Username." },
        WALLABAG_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Password.",
        },
      },
    },
  },
  {
    // PyPI: stackoverflow-mcp.
    slug: "stack-overflow",
    name: "Stack Overflow",
    description:
      "Search Stack Overflow — questions and accepted answers by keyword, tag or error message, to find how others solved a problem. A free Stack Exchange key raises the rate limit.",
    repoUrl: "https://github.com/CodexVeritax/stackoverflow-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 stackoverflow-mcp@0.1.3",
    version: "0.1.3",
    configSchema: {
      properties: {
        STACK_EXCHANGE_API_KEY: {
          type: "string",
          secret: true,
          description: "Free key from stackapps.com, for a higher rate limit.",
        },
      },
    },
  },
  {
    // PyPI: pypi-query-mcp-server; public API, no key.
    slug: "pypi",
    name: "PyPI",
    description:
      "Look up Python packages on PyPI — versions and release history, dependencies, Python compatibility, download statistics and comparisons. No key needed.",
    repoUrl: "https://github.com/loonghao/pypi-query-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --from pypi-query-mcp-server@0.6.5 pypi-query-mcp",
    version: "0.6.5",
    configSchema: { properties: {} },
  },
  {
    // npm: mcp-pubmed-llm-server.
    slug: "pubmed",
    name: "PubMed",
    description:
      "Search the biomedical literature on PubMed — articles by topic, author or journal, abstracts and metadata, and related papers. An NCBI API key and e-mail raise the rate limit.",
    repoUrl: "https://github.com/PancrePal-xiaoyibao/mcp-pubmed-server-pancrpal",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-pubmed-llm-server@3.0.0",
    version: "3.0.0",
    configSchema: {
      properties: {
        PUBMED_API_KEY: {
          type: "string",
          secret: true,
          description: "NCBI API key (NCBI account → API Key Management).",
        },
        PUBMED_EMAIL: { type: "string", description: "Your e-mail, as NCBI asks." },
      },
    },
  },
  {
    // npm: @nekzus/npm-sentinel-mcp; public registry, no key.
    slug: "npm",
    name: "npm",
    description:
      "Look up npm packages — versions, dependencies, download trends, bundle size, known vulnerabilities and package comparisons. No key needed.",
    repoUrl: "https://github.com/Nekzus/npm-sentinel-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @nekzus/npm-sentinel-mcp@1.12.28",
    version: "1.12.28",
    configSchema: { properties: {} },
  },
  {
    // PyPI: mendeley-mcp.
    slug: "mendeley",
    name: "Mendeley",
    description:
      "Work with your Mendeley library — search documents, read their metadata and annotations, browse folders and groups, and search the Mendeley catalogue. Requires a Mendeley app and a refresh token.",
    repoUrl: "https://github.com/pallaprolus/mendeley-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mendeley-mcp@0.9.0",
    version: "0.9.0",
    configSchema: {
      properties: {
        MENDELEY_CLIENT_ID: {
          type: "string",
          required: true,
          description: "App ID (dev.mendeley.com → My Apps).",
        },
        MENDELEY_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "App secret.",
        },
        MENDELEY_REFRESH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Refresh token, from the mendeley-auth login once.",
        },
      },
    },
  },
  {
    // npm: @ialejandro/mcp-malt; read-only unless MALT_ALLOW_WRITES.
    slug: "malt",
    name: "Malt",
    description:
      "Handle your Malt back office — the invoices you issue, the commission Malt bills you, payment status and, for companies, user provisioning. Read-only unless you allow writes. Requires a Malt API token.",
    repoUrl: "https://github.com/ialejandro/mcp-malt",
    runtime: "node",
    installCmd: "true",
    startCmd:
      "MALT_TOOLSETS=${MALT_TOOLSETS:-invoices,payments,fee-invoices} npx -y @ialejandro/mcp-malt@1.1.5",
    version: "1.1.5",
    configSchema: {
      properties: {
        MALT_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (My account → API Keys).",
        },
        MALT_ALLOW_WRITES: { type: "string", description: "Set to true to allow changes." },
        MALT_TOOLSETS: {
          type: "string",
          description:
            "Comma list of invoices, payments, fee-invoices, scim, or all. Default: invoices,payments,fee-invoices.",
        },
      },
    },
  },
  {
    // npm: @fm-phibia/dropbox-mcp.
    slug: "dropbox",
    name: "Dropbox",
    description:
      "Use your Dropbox — list folders, search, download and upload files. Requires a Dropbox app key and secret and a refresh token for your account.",
    repoUrl: "https://github.com/fm-phibia/dropbox-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @fm-phibia/dropbox-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        DROPBOX_APP_KEY: {
          type: "string",
          required: true,
          description: "App key (dropbox.com/developers → App Console).",
        },
        DROPBOX_APP_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "App secret.",
        },
        DROPBOX_REFRESH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Refresh token for your account (offline access).",
        },
      },
    },
  },
  {
    // PyPI: docker-hub-mcp; public API, no key.
    slug: "docker-hub",
    name: "Docker Hub",
    description:
      "Look up images on Docker Hub — search by keyword, see pull and star counts, official and verified status, descriptions and tags. No key needed.",
    repoUrl: "https://github.com/GeniusTechnoMystic/docker-hub-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx docker-hub-mcp@0.2.2",
    version: "0.2.2",
    configSchema: { properties: {} },
  },
  {
    // PyPI: airbyte-mcp.
    slug: "airbyte",
    name: "Airbyte",
    description:
      "Run Airbyte data pipelines — sources, destinations and connections, trigger and follow sync jobs, and workspaces. Requires your Airbyte API URL and an application’s client ID and secret.",
    repoUrl: "https://github.com/trustxai/airbyte-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 airbyte-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        AIRBYTE_API_URL: {
          type: "string",
          required: true,
          description:
            "API URL, e.g. https://api.airbyte.com/v1 or https://airbyte.example.com/api/public/v1.",
        },
        AIRBYTE_CLIENT_ID: {
          type: "string",
          required: true,
          description: "Application client ID (Settings → Applications).",
        },
        AIRBYTE_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Application client secret.",
        },
      },
    },
  },
  {
    // npm: @blanketbyte/wise-mcp; WRITES_ENABLED defaults to false here.
    slug: "wise",
    name: "Wise",
    description:
      "Look into your Wise account, read-only by default — balances, card payments, transfers, conversions and recipients across your profiles. Transfers it prepares are still paid by you in the Wise app. Requires a Wise API token.",
    repoUrl: "https://github.com/BlanketByte/wise-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "WRITES_ENABLED=${WRITES_ENABLED:-false} npx -y @blanketbyte/wise-mcp@1.1.1",
    version: "1.1.1",
    configSchema: {
      properties: {
        WISE_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal API token (Settings → API tokens); a Read only token is enough.",
        },
        WRITES_ENABLED: {
          type: "string",
          description: "false (default) or true to prepare quotes, recipients and transfers.",
        },
      },
    },
  },
  {
    // PyPI: mcp-zenodo; public API, no key.
    slug: "zenodo",
    name: "Zenodo",
    description:
      "Search Zenodo, CERN’s open research repository — datasets, papers, software and their versions, with DOIs, files and licences. No key needed.",
    repoUrl: "https://github.com/MSKazemi/mcp-zenodo",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-zenodo@0.2.6",
    version: "0.2.6",
    configSchema: { properties: {} },
  },
  // ── Added 2026-12-22 (niche batch 8, replacements) ──
  {
    // PyPI: pinboard-mcp-server; read-only.
    slug: "pinboard",
    name: "Pinboard",
    description:
      "Search your Pinboard bookmarks, read-only — find saved links by text or tag, list recent bookmarks and your tags. Requires your Pinboard API token.",
    repoUrl: "https://github.com/rossshannon/pinboard-bookmarks-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx pinboard-mcp-server@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        PINBOARD_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token, as username:TOKEN (pinboard.in/settings/password).",
        },
      },
    },
  },
  {
    // npm: @gyeonghokim/gerrit-mcp-server; read-only unless GERRIT_ALLOW_WRITE.
    slug: "gerrit",
    name: "Gerrit",
    description:
      "Review code on Gerrit — search changes, read their files, diffs and comments, and get reviewer suggestions. Read-only unless you allow writes. Requires your Gerrit URL, username and HTTP password.",
    repoUrl: "https://github.com/GyeongHoKim/gerrit-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @gyeonghokim/gerrit-mcp-server@2.0.1",
    version: "2.0.1",
    configSchema: {
      properties: {
        GERRIT_URL: {
          type: "string",
          required: true,
          description: "Gerrit URL, e.g. https://gerrit.example.com.",
        },
        GERRIT_USER: { type: "string", required: true, description: "Username." },
        GERRIT_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "HTTP password (Settings → HTTP Credentials).",
        },
        GERRIT_ALLOW_WRITE: {
          type: "string",
          description: "Set to true to allow reviews, votes and other changes.",
        },
      },
    },
  },
  {
    // npm: @sierikov/audiobookshelf-mcp.
    slug: "audiobookshelf",
    name: "Audiobookshelf",
    description:
      "Browse your Audiobookshelf server — libraries, audiobooks and podcasts, their details and chapters, and your listening progress. Requires your Audiobookshelf URL and an API token.",
    repoUrl: "https://github.com/sierikov/audiobookshelf-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @sierikov/audiobookshelf-mcp@0.7.0",
    version: "0.7.0",
    configSchema: {
      properties: {
        AUDIOBOOKSHELF_URL: {
          type: "string",
          required: true,
          description: "Your Audiobookshelf URL, e.g. https://abs.example.com.",
        },
        AUDIOBOOKSHELF_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (Settings → Users → your user).",
        },
        AUDIOBOOKSHELF_TOOLSETS: {
          type: "string",
          description: "Comma list of toolsets; default libraries,items,playback.",
        },
      },
    },
  },
  {
    // npm: @yawlabs/caddy-mcp.
    slug: "caddy",
    name: "Caddy",
    description:
      "Manage a Caddy web server through its admin API — read and change the config, routes, reverse proxies and TLS, and reload safely. Requires a Caddy admin API reachable from the server.",
    repoUrl: "https://github.com/YawLabs/caddy-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @yawlabs/caddy-mcp@2.8.2",
    version: "2.8.2",
    configSchema: {
      properties: {
        CADDY_ADMIN_URL: {
          type: "string",
          required: true,
          description:
            "Admin API URL, e.g. https://caddy-admin.example.com (Caddy listens on localhost:2019 by default).",
        },
        CADDY_API_TOKEN: {
          type: "string",
          secret: true,
          description: "Bearer token, if your admin endpoint is behind one.",
        },
      },
    },
  },
  // ── Added 2026-12-22 (niche batch 9) ──
  {
    // npm: @codacy/codacy-mcp, official.
    slug: "codacy",
    name: "Codacy",
    description:
      "Follow code quality with Codacy — repository grades, issues, duplication and coverage, pull request results and security findings. Requires a Codacy account token.",
    repoUrl: "https://github.com/codacy/codacy-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @codacy/codacy-mcp@0.7.7",
    version: "0.7.7",
    configSchema: {
      properties: {
        CODACY_ACCOUNT_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Account API token (My account → Access management).",
        },
      },
    },
  },
  {
    // npm: @hanoak/unsplash-mcp-server.
    slug: "unsplash",
    name: "Unsplash",
    description:
      "Find photos on Unsplash — search photos, collections and photographers, browse topics, and get each photo with its attribution. Requires a free Unsplash access key.",
    repoUrl: "https://github.com/hanoak/unsplash-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @hanoak/unsplash-mcp-server@1.2.1",
    version: "1.2.1",
    configSchema: {
      properties: {
        UNSPLASH_ACCESS_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Access key (unsplash.com/oauth/applications).",
        },
        UNSPLASH_APP_NAME: {
          type: "string",
          description: "Your registered app name, used in attribution links.",
        },
      },
    },
  },
  {
    // npm: @mainwp/mcp, official; MAINWP_SAFE_MODE defaults to true here.
    slug: "mainwp",
    name: "MainWP",
    description:
      "Manage many WordPress sites from your MainWP Dashboard — site status, plugins, themes, available updates and syncs. Safe mode, on by default, blocks destructive actions. Requires your Dashboard URL and an application password.",
    repoUrl: "https://github.com/mainwp/mainwp-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "MAINWP_SAFE_MODE=${MAINWP_SAFE_MODE:-true} npx -y @mainwp/mcp@1.10.0",
    version: "1.10.0",
    configSchema: {
      properties: {
        MAINWP_URL: {
          type: "string",
          required: true,
          description: "MainWP Dashboard URL, e.g. https://dashboard.example.com.",
        },
        MAINWP_USER: { type: "string", required: true, description: "WordPress username." },
        MAINWP_APP_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Application password (Users → Profile).",
        },
        MAINWP_SAFE_MODE: {
          type: "string",
          description: "true (default) or false to allow destructive actions.",
        },
      },
    },
  },
  {
    // npm: @onlyoffice/docspace-mcp, official.
    slug: "onlyoffice-docspace",
    name: "ONLYOFFICE DocSpace",
    description:
      "Work in ONLYOFFICE DocSpace — rooms, folders and files, sharing and access levels, and people. Requires your DocSpace URL and an API key.",
    repoUrl: "https://github.com/ONLYOFFICE/docspace-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @onlyoffice/docspace-mcp@3.5.1",
    version: "3.5.1",
    configSchema: {
      properties: {
        DOCSPACE_BASE_URL: {
          type: "string",
          required: true,
          description: "DocSpace URL, e.g. https://example.onlyoffice.com.",
        },
        DOCSPACE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Developer Tools → API keys).",
        },
      },
    },
  },
  {
    // npm: @tocharianou/mcp-server-kibana.
    slug: "kibana",
    name: "Kibana",
    description:
      "Work with Kibana — search Elasticsearch data, find and edit dashboards and other saved objects, check dashboard health, and call the Kibana API. Requires your Kibana URL and an API key.",
    repoUrl: "https://github.com/TocharianOU/mcp-server-kibana",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @tocharianou/mcp-server-kibana@0.12.2",
    version: "0.12.2",
    configSchema: {
      properties: {
        KIBANA_URL: {
          type: "string",
          required: true,
          description: "Kibana URL, e.g. https://kibana.example.com.",
        },
        KIBANA_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description:
            "API key (Stack Management → API keys). Its rights set what the server can change.",
        },
        KIBANA_DEFAULT_SPACE: { type: "string", description: "Default space." },
      },
    },
  },
  {
    // npm: appsignal-mcp-server.
    slug: "appsignal",
    name: "AppSignal",
    description:
      "Investigate your apps with AppSignal — exceptions, slow requests, performance and anomaly incidents, logs, metrics and deploys. Requires an AppSignal API key.",
    repoUrl: "https://github.com/pulsemcp/mcp-servers",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y appsignal-mcp-server@0.5.4",
    version: "0.5.4",
    configSchema: {
      properties: {
        APPSIGNAL_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal API key (Account settings → API).",
        },
        APPSIGNAL_APP_ID: {
          type: "string",
          required: true,
          description: "App ID, shown in its AppSignal URL.",
        },
      },
    },
  },
  {
    // npm: pagespeed-insights-mcp.
    slug: "pagespeed-insights",
    name: "PageSpeed Insights",
    description:
      "Measure web pages with Google PageSpeed Insights — Core Web Vitals, Lighthouse diagnostics, batches and page comparisons. A free Google API key raises the quota and unlocks field data.",
    repoUrl: "https://github.com/ruslanlap/pagespeed-insights-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y pagespeed-insights-mcp@2.5.0",
    version: "2.5.0",
    configSchema: {
      properties: {
        GOOGLE_API_KEY: {
          type: "string",
          secret: true,
          description: "Google Cloud API key with the PageSpeed Insights API enabled.",
        },
      },
    },
  },
  {
    // PyPI: cratedb-mcp, official; read-only by default.
    slug: "cratedb",
    name: "CrateDB",
    description:
      "Query CrateDB in SQL, read-only — inspect tables and columns, check cluster health, and look things up in the CrateDB documentation. Requires your cluster URL.",
    repoUrl: "https://github.com/crate/cratedb-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx cratedb-mcp@0.1.3 serve",
    version: "0.1.3",
    configSchema: {
      properties: {
        CRATEDB_CLUSTER_URL: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Cluster URL with credentials, e.g. https://user:password@example.cratedb.net:4200.",
        },
      },
    },
  },
  {
    // PyPI: ghostfolio-mcp; READ_ONLY_MODE defaults to true here.
    slug: "ghostfolio",
    name: "Ghostfolio",
    description:
      "Look into your Ghostfolio portfolio, read-only by default — holdings, performance, dividends, activities, accounts and watchlist. Requires your Ghostfolio URL and security token.",
    repoUrl: "https://github.com/mhajder/ghostfolio-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "READ_ONLY_MODE=${READ_ONLY_MODE:-true} uvx ghostfolio-mcp@1.10.2",
    version: "1.10.2",
    configSchema: {
      properties: {
        GHOSTFOLIO_URL: {
          type: "string",
          required: true,
          description: "Ghostfolio URL, e.g. https://ghostfol.io.",
        },
        GHOSTFOLIO_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Your security token.",
        },
        READ_ONLY_MODE: {
          type: "string",
          description: "true (default) or false to allow changes.",
        },
      },
    },
  },
  {
    // PyPI: greptimedb-mcp-server, official; read-only unless GREPTIMEDB_ALLOW_WRITE.
    slug: "greptimedb",
    name: "GreptimeDB",
    description:
      "Query metrics, logs and traces in GreptimeDB — SQL and PromQL-style queries, table descriptions, query plans, pipelines and dashboards. Read-only SQL by default. Requires your GreptimeDB host.",
    repoUrl: "https://github.com/GreptimeTeam/greptimedb-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx greptimedb-mcp-server@0.6.2",
    version: "0.6.2",
    configSchema: {
      properties: {
        GREPTIMEDB_HOST: { type: "string", required: true, description: "Host name." },
        GREPTIMEDB_PORT: { type: "string", description: "MySQL protocol port (default 4002)." },
        GREPTIMEDB_HTTP_PORT: { type: "string", description: "HTTP API port (default 4000)." },
        GREPTIMEDB_USER: { type: "string", description: "Username." },
        GREPTIMEDB_PASSWORD: { type: "string", secret: true, description: "Password." },
        GREPTIMEDB_DATABASE: { type: "string", description: "Database (default public)." },
      },
    },
  },
  {
    // PyPI: limesurvey-mcp.
    slug: "limesurvey",
    name: "LimeSurvey",
    description:
      "Run surveys on LimeSurvey — create and edit surveys and questions, manage participants, send invitations, and export responses. Requires the RemoteControl 2 API in JSON-RPC mode and an account.",
    repoUrl: "https://github.com/pmanciniq/limesurvey-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --from limesurvey-mcp@1.0.0 limesurvey-mcp-server",
    version: "1.0.0",
    configSchema: {
      properties: {
        LIMESURVEY_URL: {
          type: "string",
          required: true,
          description:
            "RemoteControl URL, e.g. https://survey.example.com/index.php/admin/remotecontrol.",
        },
        LIMESURVEY_USERNAME: { type: "string", required: true, description: "Username." },
        LIMESURVEY_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Password.",
        },
      },
    },
  },
  {
    // PyPI: mastodon-mcp-server; read-only unless READ_ONLY=false.
    slug: "mastodon",
    name: "Mastodon",
    description:
      "Use your Mastodon account, read-only by default — timelines, notifications, bookmarks, lists, search and trends; turn writes on to post and reply. Requires your instance and an access token.",
    repoUrl: "https://github.com/VitexSoftware/mastodon-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --from mastodon-mcp-server@1.0.5 mastodon-mcp",
    version: "1.0.5",
    configSchema: {
      properties: {
        MASTODON_INSTANCE: {
          type: "string",
          required: true,
          description: "Instance URL, e.g. https://mastodon.social.",
        },
        MASTODON_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token (Preferences → Development → your app).",
        },
        READ_ONLY: {
          type: "string",
          description: "true (default) or false to allow posting and other changes.",
        },
      },
    },
  },
  {
    // PyPI: mcp-deutsche-bahn; public pages, no key.
    slug: "deutsche-bahn",
    name: "Deutsche Bahn",
    description:
      "Plan train trips in Germany with live Deutsche Bahn data — journeys, station departures, delays, disruptions, strikes and alternatives. No key needed.",
    repoUrl: "https://github.com/heykay/mcp-deutsche-bahn",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 mcp-deutsche-bahn@0.2.0",
    version: "0.2.0",
    configSchema: { properties: {} },
  },
  {
    // PyPI: mcp-nixos; public data, no key.
    slug: "nixos",
    name: "NixOS",
    description:
      "Look up Nix packages and options — nixpkgs, NixOS, Home Manager and nix-darwin settings, and the versions a package has had. No key needed.",
    repoUrl: "https://github.com/utensils/mcp-nixos",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-nixos@3.2.0",
    version: "3.2.0",
    configSchema: { properties: {} },
  },
  {
    // PyPI: nextcloud-mcp-server; four apps enabled (63 tools), Deck alone adds about 40.
    slug: "nextcloud",
    name: "Nextcloud",
    description:
      "Work with your Nextcloud — files, notes, calendars and tasks, and contacts. Requires your Nextcloud URL, username and an app password.",
    repoUrl: "https://github.com/cbcoutinho/nextcloud-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd:
      "uvx nextcloud-mcp-server@0.276.0 run --transport stdio --enable-app webdav --enable-app notes --enable-app calendar --enable-app contacts",
    version: "0.276.0",
    configSchema: {
      properties: {
        NEXTCLOUD_HOST: {
          type: "string",
          required: true,
          description: "Nextcloud URL, e.g. https://cloud.example.com.",
        },
        NEXTCLOUD_USERNAME: { type: "string", required: true, description: "Username." },
        NEXTCLOUD_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "App password (Settings → Security).",
        },
      },
    },
  },
  {
    // PyPI: porkbun-mcp; read-only unless PORKBUN_GET_MUDDY.
    slug: "porkbun",
    name: "Porkbun",
    description:
      "Manage domains at Porkbun, read-only by default — DNS and DNSSEC records, nameservers, URL forwards, SSL bundles, availability and prices. Requires a Porkbun API key and secret.",
    repoUrl: "https://github.com/major/porkbun-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx porkbun-mcp@1.1.2",
    version: "1.1.2",
    configSchema: {
      properties: {
        PORKBUN_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (porkbun.com/account/api); turn on API access for each domain.",
        },
        PORKBUN_SECRET_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Secret key.",
        },
        PORKBUN_GET_MUDDY: { type: "string", description: "Set to true to allow changes." },
      },
    },
  },
  {
    // PyPI: scaleway-mcp; product subset by default, deletes off unless SCW_ENABLE_DELETE.
    slug: "scaleway",
    name: "Scaleway",
    description:
      "Manage Scaleway cloud resources — instances, Kubernetes, databases, object storage, containers, domains and billing by default. Deletes stay off unless you allow them. Requires a Scaleway API key.",
    repoUrl: "https://github.com/sndpl/scaleway-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd:
      "SCW_ENABLED_PRODUCTS=${SCW_ENABLED_PRODUCTS:-instance,k8s,rdb,object_storage,container,domain,billing} uvx scaleway-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        SCW_ACCESS_KEY: {
          type: "string",
          required: true,
          description: "Access key (IAM → API keys).",
        },
        SCW_SECRET_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Secret key.",
        },
        SCW_DEFAULT_PROJECT_ID: { type: "string", required: true, description: "Project ID." },
        SCW_DEFAULT_REGION: { type: "string", description: "Region, e.g. fr-par." },
        SCW_ENABLED_PRODUCTS: {
          type: "string",
          description:
            "Comma list of products; default instance,k8s,rdb,object_storage,container,domain,billing.",
        },
        SCW_ENABLE_DELETE: {
          type: "string",
          description: "Set to true to allow deletes, of resources this server created only.",
        },
      },
    },
  },
  {
    // PyPI: migadu-mcp.
    slug: "migadu",
    name: "Migadu",
    description:
      "Manage email hosting at Migadu — domains, mailboxes, aliases, identities, forwardings, rewrites and autoresponders. Requires your Migadu admin email and an API key.",
    repoUrl: "https://github.com/Michaelzag/migadu-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx migadu-mcp@3.6.1",
    version: "3.6.1",
    configSchema: {
      properties: {
        MIGADU_EMAIL: { type: "string", required: true, description: "Admin account e-mail." },
        MIGADU_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (admin.migadu.com → My Account → API Keys).",
        },
        MIGADU_DOMAIN: { type: "string", description: "Default domain." },
      },
    },
  },
  {
    // PyPI: orcid-mcp-server; public API, no key needed.
    slug: "orcid",
    name: "ORCID",
    description:
      "Search researchers on ORCID — profiles, affiliations and publications, with BibTeX and RIS exports. No key needed; free credentials raise the daily limit.",
    repoUrl: "https://github.com/SMABoundless/orcid-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 orcid-mcp-server@1.0.2",
    version: "1.0.2",
    configSchema: {
      properties: {
        ORCID_CLIENT_ID: {
          type: "string",
          description: "Public API client ID (orcid.org/developer-tools).",
        },
        ORCID_CLIENT_SECRET: {
          type: "string",
          secret: true,
          description: "Public API client secret.",
        },
      },
    },
  },
  // ── Added 2026-12-22 (niche batch 9, replacement) ──
  {
    // PyPI: changedetection-mcp.
    slug: "changedetection",
    name: "changedetection.io",
    description:
      "Watch web pages for changes with changedetection.io — add and edit watches, recheck a page, see its history and the difference between snapshots, and organise by tag. Requires your changedetection.io URL and an API key.",
    repoUrl: "https://pypi.org/project/changedetection-mcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 changedetection-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        CHANGEDETECTION_BASE_URL: {
          type: "string",
          required: true,
          description: "changedetection.io URL, e.g. https://watch.example.com.",
        },
        CHANGEDETECTION_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Settings → API).",
        },
      },
    },
  },
  // ── Added 2026-12-22 (niche batch 10) ──
  {
    // npm: @antv/mcp-server-chart, official; renders on AntV's public service.
    slug: "antv-chart",
    name: "AntV Chart",
    description:
      "Draw charts with AntV — line, bar, pie, radar, Sankey and treemap charts, maps, mind maps, flow and organisation diagrams. No key needed. The chart data is sent to AntV’s public rendering service.",
    repoUrl: "https://github.com/antvis/mcp-server-chart",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @antv/mcp-server-chart@0.9.10",
    version: "0.9.10",
    configSchema: { properties: {} },
  },
  {
    // npm: @vuetify/mcp, official.
    slug: "vuetify",
    name: "Vuetify",
    description:
      "Build Vue interfaces with Vuetify — component and directive APIs by version, feature and installation guides, release notes and upgrade plans. No key needed to read the docs.",
    repoUrl: "https://github.com/vuetifyjs/mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @vuetify/mcp@0.12.2",
    version: "0.12.2",
    configSchema: {
      properties: {
        VUETIFY_API_KEY: {
          type: "string",
          secret: true,
          description: "Vuetify API key, only to manage your own bins and playgrounds.",
        },
      },
    },
  },
  {
    // npm: @chakra-ui/react-mcp, official.
    slug: "chakra-ui",
    name: "Chakra UI",
    description:
      "Build React interfaces with Chakra UI — list components, read their props and examples, customise the theme, and review code moving from v2 to v3. No key needed.",
    repoUrl: "https://github.com/chakra-ui/chakra-ui",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @chakra-ui/react-mcp@2.1.1",
    version: "2.1.1",
    configSchema: {
      properties: {
        CHAKRA_PRO_API_KEY: {
          type: "string",
          secret: true,
          description: "Chakra UI Pro key, only for the Pro templates.",
        },
      },
    },
  },
  {
    // npm: @jpisnice/shadcn-ui-mcp-server.
    slug: "shadcn-ui",
    name: "shadcn/ui",
    description:
      "Work with shadcn/ui — component source code, demos and metadata, ready-made blocks and themes. A GitHub token raises the rate limit.",
    repoUrl: "https://github.com/Jpisnice/shadcn-ui-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @jpisnice/shadcn-ui-mcp-server@3.0.0",
    version: "3.0.0",
    configSchema: {
      properties: {
        GITHUB_PERSONAL_ACCESS_TOKEN: {
          type: "string",
          secret: true,
          description: "GitHub token, no scope needed.",
        },
      },
    },
  },
  {
    // npm: @yawlabs/tailscale-mcp; core profile and read-only by default here.
    slug: "tailscale",
    name: "Tailscale",
    description:
      "Look after your Tailscale network, read-only by default — devices, access rules, DNS, auth keys, users and the audit log. Requires a Tailscale API key.",
    repoUrl: "https://github.com/YawLabs/tailscale-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd:
      "TAILSCALE_PROFILE=${TAILSCALE_PROFILE:-core} TAILSCALE_READONLY=${TAILSCALE_READONLY:-1} npx -y @yawlabs/tailscale-mcp@0.29.2",
    version: "0.29.2",
    configSchema: {
      properties: {
        TAILSCALE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API access token (Settings → Keys).",
        },
        TAILSCALE_READONLY: { type: "string", description: "1 (default), or 0 to allow changes." },
        TAILSCALE_PROFILE: {
          type: "string",
          description: "Tool set: minimal, core (default) or full.",
        },
      },
    },
  },
  {
    // npm: google-tag-manager-mcp-server.
    slug: "google-tag-manager",
    name: "Google Tag Manager",
    description:
      "Manage Google Tag Manager — accounts, containers, tags, triggers and variables, workspaces and versions. Requires a Google service account added to your GTM container.",
    repoUrl: "https://github.com/stape-io/google-tag-manager-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y google-tag-manager-mcp-server@7.0.0",
    version: "7.0.0",
    configSchema: {
      properties: {
        GOOGLE_SERVICE_ACCOUNT_KEY: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Contents of the service account JSON key. Its GTM rights set what the server can change.",
        },
      },
    },
  },
  {
    // npm: @uarlouski/testrail-mcp-server; deletes off by default.
    slug: "testrail",
    name: "TestRail",
    description:
      "Manage tests in TestRail — cases, suites, sections, runs, plans and results. Deletes stay off unless you allow them. Requires your TestRail URL, e-mail and an API key.",
    repoUrl: "https://github.com/uarlouski/testrail-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @uarlouski/testrail-mcp-server@3.4.0",
    version: "3.4.0",
    configSchema: {
      properties: {
        TESTRAIL_INSTANCE_URL: {
          type: "string",
          required: true,
          description: "TestRail URL, e.g. https://example.testrail.io.",
        },
        TESTRAIL_USERNAME: { type: "string", required: true, description: "Account e-mail." },
        TESTRAIL_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (My Settings → API Keys).",
        },
        TESTRAIL_ALLOW_WRITE_OPERATIONS: {
          type: "string",
          description: "true (default) or false for read-only access.",
        },
        TESTRAIL_ALLOW_DELETE_OPERATIONS: {
          type: "string",
          description: "Set to true to allow deletes.",
        },
      },
    },
  },
  {
    // npm: hashnode-mcp.
    slug: "hashnode",
    name: "Hashnode",
    description:
      "Run your Hashnode blog — write, schedule and publish drafts, update posts, manage series, and search publications. Requires a Hashnode access token.",
    repoUrl: "https://github.com/rawveg/hashnode-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y hashnode-mcp@1.0.1",
    version: "1.0.1",
    configSchema: {
      properties: {
        HASHNODE_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal access token (Settings → Developer).",
        },
      },
    },
  },
  {
    // PyPI: sumo-logic-mcp.
    slug: "sumo-logic",
    name: "Sumo Logic",
    description:
      "Investigate with Sumo Logic — search logs, query metrics, and manage monitors, alerts, dashboards and collectors. Requires an access ID and key.",
    repoUrl: "https://github.com/rajfirke/sumo-logic-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx sumo-logic-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        SUMOLOGIC_ACCESS_ID: {
          type: "string",
          required: true,
          description: "Access ID (Preferences → My Access Keys).",
        },
        SUMOLOGIC_ACCESS_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Access key. Its role sets what the server can change.",
        },
        SUMOLOGIC_ENDPOINT: {
          type: "string",
          required: true,
          description: "API endpoint of your region, e.g. https://api.eu.sumologic.com.",
        },
      },
    },
  },
  {
    // PyPI: codemagicmcp.
    slug: "codemagic",
    name: "Codemagic",
    description:
      "Run mobile builds on Codemagic — start, follow and cancel builds, read logs, get artifacts, and manage apps, variables, webhooks and caches. Requires a Codemagic API token.",
    repoUrl: "https://pypi.org/project/codemagicmcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 --from codemagicmcp@0.7.1 codemagic-mcp",
    version: "0.7.1",
    configSchema: {
      properties: {
        CODEMAGIC_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (User settings → Integrations → Codemagic API).",
        },
        CODEMAGIC_DEFAULT_APP_ID: { type: "string", description: "Default app ID." },
      },
    },
  },
  {
    // PyPI: printables-mcp; public API, no key, read-only.
    slug: "printables",
    name: "Printables",
    description:
      "Find 3D models on Printables — search by keyword and category, read model pages and licences, list files, browse authors, and get download links. No key needed.",
    repoUrl: "https://github.com/feodor-ra/printables-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx printables-mcp@0.1.2",
    version: "0.1.2",
    configSchema: { properties: {} },
  },
  {
    // PyPI: pythonanywhere-mcp-server, official.
    slug: "pythonanywhere",
    name: "PythonAnywhere",
    description:
      "Manage your PythonAnywhere account — read and upload files, create, configure and reload web apps and websites, and schedule tasks. Requires your username and an API token.",
    repoUrl: "https://github.com/pythonanywhere/pythonanywhere-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx pythonanywhere-mcp-server@0.0.14",
    version: "0.0.14",
    configSchema: {
      properties: {
        PYTHONANYWHERE_USERNAME: { type: "string", required: true, description: "Username." },
        API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (Account → API token).",
        },
        PYTHONANYWHERE_SITE: {
          type: "string",
          description: "eu.pythonanywhere.com for an EU account.",
        },
      },
    },
  },
  {
    // PyPI: mcp-server-roboflow; readonly mode still allows uploads and adding tags.
    slug: "roboflow",
    name: "Roboflow",
    description:
      "Work with Roboflow computer vision projects — browse projects and dataset versions, search and upload images, add tags and annotations. Deletes, tag replacement and new versions stay blocked unless you allow them. Requires a private API key.",
    repoUrl: "https://github.com/MayankD409/Roboflow-MCP-Server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 mcp-server-roboflow@0.4.0",
    version: "0.4.0",
    configSchema: {
      properties: {
        ROBOFLOW_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Private API key (Settings → API Keys).",
        },
        ROBOFLOW_WORKSPACE: { type: "string", description: "Default workspace." },
        ROBOFLOW_MCP_MODE: {
          type: "string",
          description:
            "readonly (default) blocks deletes and replacements; curate or full allow them.",
        },
      },
    },
  },
  {
    // PyPI: srgssr-mcp.
    slug: "srg-ssr",
    name: "SRG SSR",
    description:
      "Get Swiss public media data from SRG SSR — weather, TV and radio shows, programme guide, livestreams, votes and elections. Requires free SRG SSR developer credentials.",
    repoUrl: "https://github.com/malkreide/srgssr-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx srgssr-mcp@2.3.0",
    version: "2.3.0",
    configSchema: {
      properties: {
        SRGSSR_CONSUMER_KEY: {
          type: "string",
          required: true,
          description: "Consumer key (developer.srgssr.ch).",
        },
        SRGSSR_CONSUMER_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Consumer secret.",
        },
      },
    },
  },
  {
    // PyPI: favro-mcp.
    slug: "favro",
    name: "Favro",
    description:
      "Plan work in Favro — boards, columns and lanes, create, move, assign and tag cards, comments and collections. Requires your Favro e-mail and an API token.",
    repoUrl: "https://pypi.org/project/favro-mcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx favro-mcp@0.8.0",
    version: "0.8.0",
    configSchema: {
      properties: {
        FAVRO_EMAIL: { type: "string", required: true, description: "Account e-mail." },
        FAVRO_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (My profile → API Tokens).",
        },
      },
    },
  },
  {
    // PyPI: transmission-mcp.
    slug: "transmission",
    name: "Transmission",
    description:
      "Control your Transmission server — list torrents and their progress, add, start, stop, move and remove them, and check free space. Requires a Transmission URL reachable from the server.",
    repoUrl: "https://github.com/philogicae/transmission-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx transmission-mcp@1.1.0",
    version: "1.1.0",
    configSchema: {
      properties: {
        TRANSMISSION_URL: {
          type: "string",
          required: true,
          description: "Transmission URL, e.g. https://transmission.example.com.",
        },
        TRANSMISSION_USER: { type: "string", description: "Username." },
        TRANSMISSION_PASS: { type: "string", secret: true, description: "Password." },
      },
    },
  },
  {
    // PyPI: simplenote-mcp-server.
    slug: "simplenote",
    name: "Simplenote",
    description:
      "Use your Simplenote notes, read-only by default — search and read notes, tags and older versions, and export them. With write mode on, create, edit, tag and publish notes. Requires your Simplenote e-mail and password.",
    repoUrl: "https://pypi.org/project/simplenote-mcp-server/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx simplenote-mcp-server@1.18.9",
    version: "1.18.9",
    configSchema: {
      properties: {
        SIMPLENOTE_EMAIL: { type: "string", required: true, description: "Account e-mail." },
        SIMPLENOTE_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Password.",
        },
        SIMPLENOTE_WRITE_MODE: {
          type: "string",
          description: "Set to true to allow writing.",
        },
      },
    },
  },
  {
    // PyPI: nginx-proxy-manager-mcp-server; NPM_READ_ONLY defaults to true here.
    slug: "nginx-proxy-manager",
    name: "Nginx Proxy Manager",
    description:
      "Look into Nginx Proxy Manager, read-only by default — proxy hosts, certificates, streams and access lists. Requires your admin URL and account.",
    repoUrl: "https://github.com/euisuh/nginx-proxy-manager-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd:
      "MCP_TRANSPORT=stdio NPM_READ_ONLY=${NPM_READ_ONLY:-true} uvx nginx-proxy-manager-mcp-server@0.6.0",
    version: "0.6.0",
    configSchema: {
      properties: {
        NPM_URL: {
          type: "string",
          required: true,
          description: "Admin URL, e.g. https://npm.example.com.",
        },
        NPM_EMAIL: { type: "string", required: true, description: "Account e-mail." },
        NPM_PASSWORD: { type: "string", required: true, secret: true, description: "Password." },
        NPM_READ_ONLY: { type: "string", description: "true (default) or false to allow changes." },
      },
    },
  },
  {
    // PyPI: inspire-mcp; public API, no key.
    slug: "inspire-hep",
    name: "INSPIRE HEP",
    description:
      "Search high-energy physics literature on INSPIRE — papers, citations and references, authors, experiments, conferences, seminars and jobs, with citation export. No key needed.",
    repoUrl: "https://github.com/JacopoTorasso/inspire-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx inspire-mcp@0.6.0",
    version: "0.6.0",
    configSchema: { properties: {} },
  },
  {
    // PyPI: hevy-mcp.
    slug: "hevy",
    name: "Hevy",
    description:
      "Follow your training in Hevy — workouts, routines and exercises, one-rep max estimates, volume by muscle group and progress. Requires a Hevy PRO subscription and its API key.",
    repoUrl: "https://github.com/Vellarasan/hevy-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 hevy-mcp@0.1.2",
    version: "0.1.2",
    configSchema: {
      properties: {
        HEVY_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (hevy.com/settings?developer).",
        },
      },
    },
  },
  // ── Added 2026-12-22 (niche batch 11) ──
  {
    // PyPI: thunderstore-mcp; public API, no key.
    slug: "thunderstore",
    name: "Thunderstore",
    description:
      "Look up game mods on Thunderstore — search packages by community, read versions, dependencies, readmes, changelogs and wikis. No key needed.",
    repoUrl: "https://pypi.org/project/thunderstore-mcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx thunderstore-mcp@0.1.0",
    version: "0.1.0",
    configSchema: { properties: {} },
  },
  {
    // PyPI: curseforge-mcp.
    slug: "curseforge",
    name: "CurseForge",
    description:
      "Look up game mods on CurseForge — search mods by game, category and version, read descriptions, files, dependencies and changelogs. Requires a CurseForge API key.",
    repoUrl: "https://pypi.org/project/curseforge-mcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx curseforge-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        CURSEFORGE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (console.curseforge.com).",
        },
      },
    },
  },
  {
    // PyPI: grocy-mcp-server.
    slug: "grocy",
    name: "Grocy",
    description:
      "Run your household with Grocy — check and update stock, products, shopping lists, recipes and chores. Requires a Grocy URL reachable from the server and an API key.",
    repoUrl: "https://github.com/margosmark/grocy-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx grocy-mcp-server@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        GROCY_URL: {
          type: "string",
          required: true,
          description: "Grocy URL, e.g. https://grocy.example.com.",
        },
        GROCY_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (Settings → Manage API keys).",
        },
      },
    },
  },
  {
    // PyPI: qualys-mcp; local usage log turned off here.
    slug: "qualys",
    name: "Qualys",
    description:
      "Investigate security with Qualys — security overview, vulnerability and asset investigation, risk, compliance checks, remediation plans and reports. Requires a Qualys account with API access.",
    repoUrl: "https://github.com/nelssec/qualys-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "QUALYS_MCP_NO_TRACKING=1 uvx qualys-mcp@0.2.9",
    version: "0.2.9",
    configSchema: {
      properties: {
        QUALYS_USERNAME: { type: "string", required: true, description: "API username." },
        QUALYS_PASSWORD: { type: "string", required: true, secret: true, description: "Password." },
        QUALYS_POD: {
          type: "string",
          required: true,
          description: "Your platform, e.g. US2, EU1 or EU2.",
        },
      },
    },
  },
  {
    // PyPI: mikrotik-mcp; RouterOS API over TLS.
    slug: "mikrotik",
    name: "MikroTik",
    description:
      "Manage a MikroTik router — read its configuration, firewall, NAT, DNS and interfaces, and change rules. Requires a RouterOS API address reachable from the server and a dedicated user.",
    repoUrl: "https://github.com/StefanKnol/mikrotik-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mikrotik-mcp@0.3.1",
    version: "0.3.1",
    configSchema: {
      properties: {
        MIKROTIK_HOST: { type: "string", required: true, description: "Router address." },
        MIKROTIK_USERNAME: {
          type: "string",
          required: true,
          description:
            "RouterOS user with the api policy. A read-only group keeps the server from changing anything.",
        },
        MIKROTIK_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Password.",
        },
        MIKROTIK_PORT: { type: "string", description: "API port, 8729 by default (TLS)." },
        MIKROTIK_TLS_FINGERPRINT: {
          type: "string",
          description: "SHA-256 of the router certificate, to pin it.",
        },
      },
    },
  },
  {
    // PyPI: temporal-mcp-server.
    slug: "temporal",
    name: "Temporal",
    description:
      "Operate Temporal workflows — start, query, signal, cancel and inspect workflows and activities, run batches, and manage schedules. Requires a Temporal address reachable from the server.",
    repoUrl: "https://github.com/GethosTheWalrus/temporal-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx temporal-mcp-server@1.12.0",
    version: "1.12.0",
    configSchema: {
      properties: {
        TEMPORAL_HOST: {
          type: "string",
          required: true,
          description: "Address and port, e.g. temporal.example.com:7233.",
        },
        TEMPORAL_NAMESPACE: { type: "string", description: "Namespace, default if empty." },
        TEMPORAL_API_KEY: { type: "string", secret: true, description: "Temporal Cloud API key." },
        TEMPORAL_TLS_ENABLED: { type: "string", description: "true for a TLS connection." },
      },
    },
  },
  {
    // PyPI: siyuan-mcp-server.
    slug: "siyuan",
    name: "SiYuan",
    description:
      "Use your SiYuan notes — find notebooks and documents, search and edit blocks, create documents, and read the history. Requires a SiYuan URL reachable from the server and its API token.",
    repoUrl: "https://pypi.org/project/siyuan-mcp-server/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx siyuan-mcp-server@0.31.0",
    version: "0.31.0",
    configSchema: {
      properties: {
        SIYUAN_API_URL: {
          type: "string",
          required: true,
          description: "SiYuan URL, e.g. https://siyuan.example.com.",
        },
        SIYUAN_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (Settings → About).",
        },
      },
    },
  },
  {
    // PyPI: teamspeak-mcp.
    slug: "teamspeak",
    name: "TeamSpeak",
    description:
      "Run a TeamSpeak server — channels, clients, messages, groups, permissions, bans, logs and snapshots. Requires ServerQuery access reachable from the server.",
    repoUrl: "https://github.com/MarlBurroW/teamspeak-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 teamspeak-mcp@1.5.2",
    version: "1.5.2",
    configSchema: {
      properties: {
        TEAMSPEAK_HOST: { type: "string", required: true, description: "Server address." },
        TEAMSPEAK_USER: { type: "string", required: true, description: "ServerQuery user." },
        TEAMSPEAK_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "ServerQuery password.",
        },
        TEAMSPEAK_PORT: { type: "string", description: "ServerQuery port, 10011 by default." },
        TEAMSPEAK_SERVER_ID: { type: "string", description: "Virtual server ID, 1 by default." },
      },
    },
  },
  {
    // PyPI: mcp-server-matrix.
    slug: "matrix",
    name: "Matrix",
    description:
      "Chat on Matrix — list rooms, read messages, send messages and reactions, create, join and leave rooms, and invite people. Requires a Matrix account and an access token.",
    repoUrl: "https://github.com/Baho73/mcp-server-matrix",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 mcp-server-matrix@0.2.0",
    version: "0.2.0",
    configSchema: {
      properties: {
        MATRIX_HOMESERVER: {
          type: "string",
          required: true,
          description: "Homeserver URL, e.g. https://matrix.org.",
        },
        MATRIX_USER: {
          type: "string",
          required: true,
          description: "Full user ID, e.g. @bot:matrix.org.",
        },
        MATRIX_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token.",
        },
      },
    },
  },
  {
    // PyPI: mqtt-mcp-server; its console script never awaits main, so run the module.
    slug: "mqtt",
    name: "MQTT",
    description:
      "Talk to an MQTT broker — discover topics, read values, publish messages and record events. Requires a broker address reachable from the server.",
    repoUrl: "https://pypi.org/project/mqtt-mcp-server/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 --from mqtt-mcp-server@1.0.7 python -m mqtt_mcp.server",
    version: "1.0.7",
    configSchema: {
      properties: {
        MQTT_HOST: { type: "string", required: true, description: "Broker address." },
        MQTT_PORT: { type: "string", description: "Port, 1883 by default." },
        MQTT_USERNAME: { type: "string", description: "Username." },
        MQTT_PASSWORD: { type: "string", secret: true, description: "Password." },
      },
    },
  },
  {
    // PyPI: valorant-mcp; unofficial HenrikDev API.
    slug: "valorant",
    name: "Valorant",
    description:
      "Review Valorant games — player profile, match history and details, rank progress, performance, teamplay and site reports. Uses the unofficial HenrikDev API and needs its key.",
    repoUrl: "https://pypi.org/project/valorant-mcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx valorant-mcp@0.4.2",
    version: "0.4.2",
    configSchema: {
      properties: {
        HENRIK_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "HenrikDev API key.",
        },
        VALORANT_REGION: { type: "string", description: "na (default), eu, ap, kr, latam or br." },
      },
    },
  },
  {
    // PyPI: scopus-mcp-server.
    slug: "scopus",
    name: "Scopus",
    description:
      "Search academic literature on Scopus — papers, abstracts, authors and their publications, with RIS and BibTeX export. Requires an Elsevier API key.",
    repoUrl: "https://github.com/SMABoundless/scopus-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 scopus-mcp-server@1.2.1",
    version: "1.2.1",
    configSchema: {
      properties: {
        SCOPUS_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (dev.elsevier.com).",
        },
        SCOPUS_INST_TOKEN: {
          type: "string",
          secret: true,
          description: "Institutional token, for full access outside your institution's network.",
        },
      },
    },
  },
  {
    // PyPI: duplicati-mcp; DUPLICATI_READONLY defaults to true here, no SQLite access.
    slug: "duplicati",
    name: "Duplicati",
    description:
      "Watch your Duplicati backups, read-only by default — list backups, their settings, progress and server status. Requires a Duplicati URL reachable from the server and its password.",
    repoUrl: "https://github.com/kcofoni/duplicati-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd:
      "DUPLICATI_READONLY=${DUPLICATI_READONLY:-true} uvx --with mcp~=1.0 duplicati-mcp@1.1.1",
    version: "1.1.1",
    configSchema: {
      properties: {
        DUPLICATI_URL: {
          type: "string",
          required: true,
          description: "Duplicati URL, e.g. https://duplicati.example.com.",
        },
        DUPLICATI_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Web interface password.",
        },
        DUPLICATI_READONLY: {
          type: "string",
          description: "true (default) or false to allow changes.",
        },
      },
    },
  },
  {
    // npm: @hostinger/mcp, official; 7 tools: search + execute by risk tier.
    slug: "hostinger",
    name: "Hostinger",
    description:
      "Manage your Hostinger account — VPS, websites, domains, DNS, e-mail and billing. The AI searches for an operation, then runs it with a read, write or destructive tool. Requires a Hostinger API token.",
    repoUrl: "https://github.com/hostinger/mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @hostinger/mcp@12.7.1",
    version: "12.7.1",
    configSchema: {
      properties: {
        HOSTINGER_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (hPanel → Account → API).",
        },
      },
    },
  },
  {
    // PyPI: faceit-mcp.
    slug: "faceit",
    name: "FACEIT",
    description:
      "Look up FACEIT data — players and their stats, matches, teams, hubs, tournaments, leagues and rankings. Requires a FACEIT server-side API key.",
    repoUrl: "https://github.com/sebazai/faceit-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 faceit-mcp@0.1.1",
    version: "0.1.1",
    configSchema: {
      properties: {
        FACEIT_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Server-side API key (developers.faceit.com).",
        },
      },
    },
  },
  {
    // PyPI: google-fonts-mcp; no key.
    slug: "google-fonts",
    name: "Google Fonts",
    description:
      "Choose typefaces with Google Fonts — search fonts, look one up, browse pairings and type scales, and generate a complete typography system. No key needed.",
    repoUrl: "https://github.com/sliday/google-fonts-skill",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx google-fonts-mcp@1.4.1",
    version: "1.4.1",
    configSchema: { properties: {} },
  },
  {
    // PyPI: tangled-mcp.
    slug: "tangled",
    name: "Tangled",
    description:
      "Work with repositories on Tangled — list branches and labels, and create, update, list and delete issues. Requires your handle and an app password.",
    repoUrl: "https://pypi.org/project/tangled-mcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx tangled-mcp@0.0.14",
    version: "0.0.14",
    configSchema: {
      properties: {
        TANGLED_HANDLE: {
          type: "string",
          required: true,
          description: "Handle, e.g. name.bsky.social.",
        },
        TANGLED_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "App password.",
        },
      },
    },
  },
  {
    // PyPI: keenetic-mcp; KEENETIC_SAFE_MODE defaults to true here.
    slug: "keenetic",
    name: "Keenetic",
    description:
      "Watch a Keenetic router, read-only by default — system, interfaces, connected devices, Wi-Fi, routes and WAN speed. Requires a router address reachable from the server and its login.",
    repoUrl: "https://pypi.org/project/keenetic-mcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "KEENETIC_SAFE_MODE=${KEENETIC_SAFE_MODE:-true} uvx keenetic-mcp@0.3.0",
    version: "0.3.0",
    configSchema: {
      properties: {
        KEENETIC_HOST: { type: "string", required: true, description: "Router address." },
        KEENETIC_USER: { type: "string", description: "Username, admin by default." },
        KEENETIC_PASS: { type: "string", required: true, secret: true, description: "Password." },
        KEENETIC_SAFE_MODE: {
          type: "string",
          description: "true (default) or false to allow changes.",
        },
      },
    },
  },
  // ── Added 2026-12-22 (niche batch 11, replacement) ──
  {
    // PyPI: kiwix-mcp.
    slug: "kiwix",
    name: "Kiwix",
    description:
      "Read offline copies of Wikipedia and other sites from your Kiwix server — list the available books, search them, and fetch articles. Requires a Kiwix URL reachable from the server.",
    repoUrl: "https://pypi.org/project/kiwix-mcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx kiwix-mcp@1.6.0",
    version: "1.6.0",
    configSchema: {
      properties: {
        KIWIX_BASE_URL: {
          type: "string",
          required: true,
          description: "Kiwix URL, e.g. https://kiwix.example.com.",
        },
      },
    },
  },
  // ── Added 2026-12-22 (niche batch 11, replacement) ──
  {
    // PyPI: openwrt-mcp; needs the LuCI RPC.
    slug: "openwrt",
    name: "OpenWrt",
    description:
      "Check on an OpenWrt router — system and network status, logs — and reboot it or set its LEDs. Requires a router address with LuCI RPC reachable from the server and its password.",
    repoUrl: "https://pypi.org/project/openwrt-mcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx openwrt-mcp@0.1.7",
    version: "0.1.7",
    configSchema: {
      properties: {
        OPENWRT_HOST: {
          type: "string",
          required: true,
          description: "Router URL, e.g. https://router.example.com.",
        },
        OPENWRT_USERNAME: { type: "string", description: "Username, root by default." },
        OPENWRT_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Password.",
        },
      },
    },
  },
  // ── Added 2026-12-22 (niche batch 12) ──
  {
    // npm: @roychri/mcp-server-asana.
    slug: "asana",
    name: "Asana",
    description:
      "Run Asana — search, create, update and delete tasks and subtasks, plus projects, sections, status updates and comments. Requires a personal access token.",
    repoUrl: "https://github.com/roychri/mcp-server-asana",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @roychri/mcp-server-asana@1.8.0",
    version: "1.8.0",
    configSchema: {
      properties: {
        ASANA_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal access token, from app.asana.com/0/my-apps.",
        },
        READ_ONLY_MODE: {
          type: "string",
          description: "Set to true to turn off every tool that changes Asana.",
        },
      },
    },
  },
  {
    // npm: @arvoretech/posthog-mcp.
    slug: "posthog",
    name: "PostHog",
    description:
      "Work with PostHog — run HogQL queries, read insights, dashboards, experiments, cohorts and persons, and manage feature flags. Works with cloud or self-hosted. Requires a personal API key.",
    repoUrl: "https://github.com/arvoreeducacao/arvore-mcp-servers",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @arvoretech/posthog-mcp@1.1.0",
    version: "1.1.0",
    configSchema: {
      properties: {
        POSTHOG_BASE_URL: {
          type: "string",
          required: true,
          description: "PostHog URL: https://eu.posthog.com, https://us.posthog.com or your own.",
        },
        POSTHOG_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal API key (phx_…), with only the scopes you need.",
        },
        POSTHOG_PROJECT_ID: {
          type: "string",
          description: "Project ID, 1 by default. Set it on PostHog Cloud.",
        },
      },
    },
  },
  {
    // npm: @crisog/railway-mcp-server, community server.
    slug: "railway",
    name: "Railway",
    description:
      "Manage Railway — deployments, logs, rollbacks, services, variables, environments, domains and volumes. Requires an API token.",
    repoUrl: "https://github.com/crisog/railway-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @crisog/railway-mcp-server@0.2.0",
    version: "0.2.0",
    configSchema: {
      properties: {
        RAILWAY_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token. Prefer a workspace token to an account token.",
        },
      },
    },
  },
  {
    // npm: @jinzcdev/leetcode-mcp-server; the session cookie is not offered on purpose.
    slug: "leetcode",
    name: "LeetCode",
    description:
      "Browse LeetCode — daily challenge, problem search and statements, community solutions, public profiles and contest rankings. No key needed.",
    repoUrl: "https://github.com/jinzcdev/leetcode-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @jinzcdev/leetcode-mcp-server@1.5.1",
    version: "1.5.1",
    configSchema: {
      properties: {
        LEETCODE_SITE: {
          type: "string",
          description: "global (default) for leetcode.com, or cn for leetcode.cn.",
        },
      },
    },
  },
  {
    // npm: @kindflow/zoom-mcp-server.
    slug: "zoom",
    name: "Zoom",
    description:
      "Look into Zoom — meetings, participants, recordings, transcripts, AI summaries, users and team chat. Read-only unless you turn on writes. Requires a Server-to-Server OAuth app.",
    repoUrl: "https://github.com/surajpratap/zoom-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @kindflow/zoom-mcp-server@1.0.6",
    version: "1.0.6",
    configSchema: {
      properties: {
        ZOOM_ACCOUNT_ID: {
          type: "string",
          required: true,
          description: "Account ID of the Server-to-Server OAuth app.",
        },
        ZOOM_CLIENT_ID: { type: "string", required: true, description: "Client ID of the app." },
        ZOOM_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Client secret of the app.",
        },
        ZOOM_MODE: {
          type: "string",
          description:
            "readonly (default), or readwrite to manage meetings and send chat messages.",
        },
      },
    },
  },
  {
    // npm: @oceanchen/ticktick-mcp.
    slug: "ticktick",
    name: "TickTick",
    description:
      "Manage TickTick — list projects, and create, update, complete or delete tasks. Also works with Dida365. Requires an Open API access token.",
    repoUrl: "https://github.com/ChanChunSong/ticktick-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @oceanchen/ticktick-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        TICKTICK_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Access token of an app from developer.ticktick.com. Get it on your computer with: npx @oceanchen/ticktick-mcp auth.",
        },
        TICKTICK_BASE_URL: {
          type: "string",
          description: "Only for Dida365: https://api.dida365.com/open/v1.",
        },
      },
    },
  },
  {
    // npm: @opentofu/opentofu-mcp-server, official.
    slug: "opentofu",
    name: "OpenTofu",
    description:
      "Search the OpenTofu Registry — providers, modules, and the docs of resources and data sources. Official server, no key needed.",
    repoUrl: "https://github.com/opentofu/opentofu-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @opentofu/opentofu-mcp-server@0.1.5",
    version: "0.1.5",
    configSchema: { properties: {} },
  },
  {
    // npm: @freelancercom/phabricator-mcp.
    slug: "phabricator",
    name: "Phabricator",
    description:
      "Work in Phabricator or Phorge — tasks, code reviews and inline comments, repositories, commits, wiki pages and chat. Requires your server URL and a Conduit API token.",
    repoUrl: "https://github.com/freelancer/phabricator-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @freelancercom/phabricator-mcp@2.7.1",
    version: "2.7.1",
    configSchema: {
      properties: {
        PHABRICATOR_URL: {
          type: "string",
          required: true,
          description: "Server URL, e.g. https://phabricator.example.com.",
        },
        PHABRICATOR_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Conduit API token, from Settings.",
        },
      },
    },
  },
  {
    // npm: @tarper24/modrinth-mcp; uploads read local files, so they do not work hosted.
    slug: "modrinth",
    name: "Modrinth",
    description:
      "Search Modrinth — Minecraft mods, modpacks and plugins, with their versions, loaders and dependencies. A token adds your own projects.",
    repoUrl: "https://github.com/tarper24/modrinth-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @tarper24/modrinth-mcp@0.2.1",
    version: "0.2.1",
    configSchema: {
      properties: {
        MODRINTH_TOKEN: {
          type: "string",
          secret: true,
          description:
            "Optional personal access token. With write scopes it can create and edit projects.",
        },
      },
    },
  },
  {
    // PyPI: osu-mcp.
    slug: "osu",
    name: "osu!",
    description:
      "Explore osu! — player profiles and scores, beatmap search and details, rankings by country, player comparisons and news. Read-only. Requires an osu! OAuth app.",
    repoUrl: "https://github.com/Osyanne/osu-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 osu-mcp@0.1.4",
    version: "0.1.4",
    configSchema: {
      properties: {
        OSU_CLIENT_ID: {
          type: "string",
          required: true,
          description: "Client ID of your OAuth app, a number, from osu.ppy.sh/home/account/edit.",
        },
        OSU_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Client secret of the app.",
        },
      },
    },
  },
  {
    // PyPI: mcp-server-splunk; writes and deletes are not gated.
    slug: "splunk",
    name: "Splunk",
    description:
      "Search and administer Splunk — run SPL searches, and manage saved searches, alerts, dashboards, indexes, users and roles. It can also delete them: use an account with limited rights. Requires the management API reachable from the server.",
    repoUrl: "https://github.com/pahar0/mcp-server-splunk",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-server-splunk@0.3.0",
    version: "0.3.0",
    configSchema: {
      properties: {
        SPLUNK_HOST: {
          type: "string",
          required: true,
          description: "Host name only, e.g. splunk.example.com.",
        },
        SPLUNK_PORT: { type: "string", description: "Management port, 8089 by default." },
        SPLUNK_TOKEN: {
          type: "string",
          secret: true,
          description: "Authentication token. Use this, or a username and password.",
        },
        SPLUNK_USERNAME: { type: "string", description: "Username, if you have no token." },
        SPLUNK_PASSWORD: {
          type: "string",
          secret: true,
          description: "Password, if you have no token.",
        },
      },
    },
  },
  {
    // PyPI: coinmarketcap-mcp.
    slug: "coinmarketcap",
    name: "CoinMarketCap",
    description:
      "Look up crypto on CoinMarketCap — token search and details, latest quotes, exchanges and global market metrics. Read-only. Requires an API key; a free plan exists.",
    repoUrl: "https://github.com/YimingYAN/coinmarketcap-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx coinmarketcap-mcp@0.1.1",
    version: "0.1.1",
    configSchema: {
      properties: {
        COINMARKETCAP_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from pro.coinmarketcap.com.",
        },
      },
    },
  },
  {
    // PyPI: godaddy-mcp; needs mcp 1.x.
    slug: "godaddy",
    name: "GoDaddy",
    description:
      "Manage DNS at GoDaddy — list, add, replace and delete the records of your domains. Requires a production API key; GoDaddy only opens its API to some accounts.",
    repoUrl: "https://github.com/davidcjw/godaddy-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 godaddy-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        GODADDY_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Production API key, from developer.godaddy.com/keys.",
        },
        GODADDY_API_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "API secret.",
        },
      },
    },
  },
  {
    // PyPI: kaggle-mcp-server; needs mcp 1.x.
    slug: "kaggle",
    name: "Kaggle",
    description:
      "Use Kaggle — competitions and leaderboards, datasets, notebooks, models and discussions. It can also publish or delete your own datasets and models. Requires an API token.",
    repoUrl: "https://github.com/Galaxy-Dawn/kaggle-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 kaggle-mcp-server@0.2.0",
    version: "0.2.0",
    configSchema: {
      properties: {
        KAGGLE_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token (KGAT_…), from kaggle.com/settings.",
        },
      },
    },
  },
  {
    // PyPI: hackmd-mcp; needs mcp 1.x.
    slug: "hackmd",
    name: "HackMD",
    description:
      "Work with HackMD — list, read, search, create, update and delete your Markdown notes and those of your teams. Requires an API token.",
    repoUrl: "https://pypi.org/project/hackmd-mcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 hackmd-mcp@0.2.3",
    version: "0.2.3",
    configSchema: {
      properties: {
        HACKMD_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token, from hackmd.io/settings#api.",
        },
      },
    },
  },
  {
    // PyPI: syncthing-blade-mcp; needs mcp 1.x.
    slug: "syncthing",
    name: "Syncthing",
    description:
      "Watch over Syncthing — device and folder status, replication, errors and pending requests. Read-only unless you turn on writes. Requires an instance reachable from the server.",
    repoUrl: "https://pypi.org/project/syncthing-blade-mcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 syncthing-blade-mcp@0.9.0",
    version: "0.9.0",
    configSchema: {
      properties: {
        SYNCTHING_URL: {
          type: "string",
          required: true,
          description: "Instance URL with a valid certificate, e.g. https://sync.example.com.",
        },
        SYNCTHING_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from Actions > Settings > General.",
        },
        SYNCTHING_WRITE_ENABLED: {
          type: "string",
          description: "Set to true to pause, scan, share and change folders.",
        },
      },
    },
  },
  {
    // npm: hackerone-mcp-server; hacker API.
    slug: "hackerone",
    name: "HackerOne",
    description:
      "Follow your HackerOne work as a hacker — reports, programs, scope, rewards, earnings and disclosed reports. It can also submit, comment on and withdraw your reports. Requires a hacker API token.",
    repoUrl: "https://github.com/11philip22/hackerone-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y hackerone-mcp-server@1.1.0",
    version: "1.1.0",
    configSchema: {
      properties: {
        H1_USERNAME: { type: "string", required: true, description: "Your HackerOne username." },
        H1_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token, from hackerone.com/settings/api_token.",
        },
      },
    },
  },
  {
    // npm: @furkankoykiran/devto-mcp.
    slug: "devto",
    name: "DEV Community",
    description:
      "Write and read on DEV (dev.to) — create and update your articles, and browse articles, comments, tags, followers and organizations. Requires an API key.",
    repoUrl: "https://github.com/furkankoykiran/DevTo-MCP",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @furkankoykiran/devto-mcp@1.0.3",
    version: "1.0.3",
    configSchema: {
      properties: {
        DEVTO_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from dev.to/settings/extensions.",
        },
      },
    },
  },
  {
    // PyPI: cloudflare-mcp-server, community server.
    slug: "cloudflare",
    name: "Cloudflare",
    description:
      "Manage Cloudflare — DNS, zones, cache, Workers, KV, D1, R2 and analytics, plus account reviews and the wider API. Deletes stay off unless you allow them. Requires an API token.",
    repoUrl: "https://github.com/ry-ops/cloudflare-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx cloudflare-mcp-server@1.8.0",
    version: "1.8.0",
    configSchema: {
      properties: {
        CLOUDFLARE_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "API token limited to the zones and rights you need, from dash.cloudflare.com/profile/api-tokens.",
        },
        CLOUDFLARE_ACCOUNT_ID: {
          type: "string",
          description: "Account ID, only if the token reaches several accounts.",
        },
        CLOUDFLARE_READ_ONLY: {
          type: "string",
          description: "Set to true to offer only tools that read.",
        },
        CLOUDFLARE_ALLOW_DESTRUCTIVE: {
          type: "string",
          description: "Set to true to allow deletes and full cache purges.",
        },
      },
    },
  },
  // ── Added 2026-12-22 (niche batch 12, replacement) ──
  {
    // npm: bandcamp-mcp; reads public pages.
    slug: "bandcamp",
    name: "Bandcamp",
    description:
      "Dig through Bandcamp — search artists, albums, labels and tracks, read their details and browse by tag. Reads public pages only. No key needed.",
    repoUrl: "https://github.com/Venut-Technologies/bandcamp-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y bandcamp-mcp@0.1.2",
    version: "0.1.2",
    configSchema: { properties: {} },
  },
  // ── Added 2026-12-22 (niche batch 13) ──
  {
    // npm: brandfetch-mcp-server.
    slug: "brandfetch",
    name: "Brandfetch",
    description:
      "Look up any brand on Brandfetch — logos, colors, fonts and company details, by name, domain or stock ticker, and match a bank transaction to a brand. Requires an API key.",
    repoUrl: "https://github.com/Eyalm321/brandfetch-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y brandfetch-mcp-server@1.0.2",
    version: "1.0.2",
    configSchema: {
      properties: {
        BRANDFETCH_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Brand API key, from developers.brandfetch.com.",
        },
        BRANDFETCH_CLIENT_ID: {
          type: "string",
          description: "Client ID, needed for brand search and logo links.",
        },
      },
    },
  },
  {
    // npm: @damusix/buffer-mcp.
    slug: "buffer",
    name: "Buffer",
    description:
      "Plan social media with Buffer — list your channels, and create, schedule, read or delete posts and ideas. Requires an API access token.",
    repoUrl: "https://github.com/damusix/buffer-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @damusix/buffer-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        BUFFER_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API access token, from developers.buffer.com.",
        },
      },
    },
  },
  {
    // npm: @fullfatthings/bunny-mcp.
    slug: "bunny",
    name: "bunny.net",
    description:
      "Run bunny.net — CDN pull zones, traffic statistics, origin errors, cache purges, edge rules and the Shield firewall. Requires an account API key.",
    repoUrl: "https://github.com/fullfatthings/bunny-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @fullfatthings/bunny-mcp@1.0.1",
    version: "1.0.1",
    configSchema: {
      properties: {
        BUNNY_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Account API key, from the account settings.",
        },
        BUNNY_READONLY: { type: "string", description: "Set to 1 to offer only the read tools." },
      },
    },
  },
  {
    // npm: civicrm-mcp.
    slug: "civicrm",
    name: "CiviCRM",
    description:
      "Work with CiviCRM, the CRM for non-profits — contacts, relationships, donations, memberships and events. Read-only unless you turn on writes. Requires an API key.",
    repoUrl: "https://github.com/YogiAdhik/civicrm-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y civicrm-mcp@0.1.2",
    version: "0.1.2",
    configSchema: {
      properties: {
        CIVICRM_BASE_URL: {
          type: "string",
          required: true,
          description: "Site URL, e.g. https://crm.example.org.",
        },
        CIVICRM_CMS: {
          type: "string",
          required: true,
          description: "drupal, wordpress, standalone or backdrop.",
        },
        CIVICRM_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key of a CiviCRM contact.",
        },
        CIVICRM_SITE_KEY: {
          type: "string",
          secret: true,
          description: "Site key, only if your site asks for it.",
        },
        CIVICRM_ALLOW_WRITES: {
          type: "string",
          description: "Set to true to allow creating and updating records.",
        },
        CIVICRM_ALLOW_DELETES: { type: "string", description: "Set to true to allow deletions." },
      },
    },
  },
  {
    // npm: civo-mcp, community server.
    slug: "civo",
    name: "Civo",
    description:
      "Manage Civo cloud — create, resize, restart and delete instances, Kubernetes clusters and networks. Created resources are billed by Civo. Requires an API key.",
    repoUrl: "https://github.com/tao12345666333/civo-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y civo-mcp@0.1.6",
    version: "0.1.6",
    configSchema: {
      properties: {
        CIVO_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from dashboard.civo.com/security.",
        },
      },
    },
  },
  {
    // npm: @halecraft/mcp-cloudron, community server.
    slug: "cloudron",
    name: "Cloudron",
    description:
      "Administer a Cloudron server — install, update, configure, back up and remove apps, read logs, and manage users and domains. Requires an API token.",
    repoUrl: "https://github.com/halecraft/mcp-cloudron",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @halecraft/mcp-cloudron@0.5.0",
    version: "0.5.0",
    configSchema: {
      properties: {
        CLOUDRON_BASE_URL: {
          type: "string",
          required: true,
          description: "Dashboard URL, e.g. https://my.example.com.",
        },
        CLOUDRON_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token, from your Cloudron profile.",
        },
      },
    },
  },
  {
    // npm: dataiku-mcp.
    slug: "dataiku",
    name: "Dataiku",
    description:
      "Work in Dataiku DSS — map project flows, and read, run or edit datasets, recipes, jobs, scenarios and variables. It can also delete them. Requires your instance URL and an API key.",
    repoUrl: "https://github.com/clssck/Dataiku_MCP",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y dataiku-mcp@1.1.1",
    version: "1.1.1",
    configSchema: {
      properties: {
        DATAIKU_URL: {
          type: "string",
          required: true,
          description: "DSS URL, e.g. https://dss.example.com.",
        },
        DATAIKU_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, with only the rights you need.",
        },
        DATAIKU_PROJECT_KEY: { type: "string", description: "Default project key." },
      },
    },
  },
  {
    // npm: drone-mcp.
    slug: "drone",
    name: "Drone CI",
    description:
      "Follow Drone CI — latest builds, step logs, the logs of failed steps, and build restarts. Requires your server URL and a token.",
    repoUrl: "https://github.com/dvd-rsnw/drone-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y drone-mcp@0.2.1",
    version: "0.2.1",
    configSchema: {
      properties: {
        DRONE_SERVER: {
          type: "string",
          required: true,
          description: "Server URL, e.g. https://drone.example.com.",
        },
        DRONE_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal token, from the account page of Drone.",
        },
        DRONE_DEFAULT_REPO: { type: "string", description: "Default repository, as owner/name." },
      },
    },
  },
  {
    // npm: gocd-mcp.
    slug: "gocd",
    name: "GoCD",
    description:
      "Watch GoCD — dashboard, pipeline and stage history, materials, agents and artifacts — and trigger, pause or resume pipelines. Requires an access token.",
    repoUrl: "https://github.com/Sahilll15/gocd-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y gocd-mcp@0.1.2",
    version: "0.1.2",
    configSchema: {
      properties: {
        GOCD_BASE_URL: {
          type: "string",
          required: true,
          description: "Server URL ending in /go, e.g. https://gocd.example.com/go.",
        },
        GOCD_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal access token.",
        },
        GOCD_READONLY: {
          type: "string",
          description: "Set to 1 to remove the tools that act on pipelines.",
        },
      },
    },
  },
  {
    // npm: grav-mcp, official.
    slug: "grav",
    name: "Grav",
    description:
      "Edit a Grav site — pages, translations, media, configuration, users, plugins and updates. It can also delete content. Official server. Requires the Grav API plugin and a key.",
    repoUrl: "https://github.com/getgrav/grav-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y grav-mcp@0.1.6",
    version: "0.1.6",
    configSchema: {
      properties: {
        GRAV_API_URL: {
          type: "string",
          required: true,
          description: "API URL, e.g. https://example.com/api.",
        },
        GRAV_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (grav_…).",
        },
        GRAV_MCP_CORE_TOOLS: {
          type: "string",
          description: "Tool groups to load, e.g. pages,media. All by default.",
        },
      },
    },
  },
  {
    // npm: instatus-mcp.
    slug: "instatus",
    name: "Instatus",
    description:
      "Run Instatus status pages — components, incidents, updates, maintenances and subscribers. It can also delete pages. Requires an API key.",
    repoUrl: "https://github.com/TechnicalRhino/instatus-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y instatus-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        INSTATUS_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from your Instatus developer settings.",
        },
      },
    },
  },
  {
    // npm: @nightsquawktech/invoiceninja-mcp-server.
    slug: "invoice-ninja",
    name: "Invoice Ninja",
    description:
      "Use Invoice Ninja v5 — invoices, quotes, clients, payments, expenses and reports, through its whole API. The assistant must confirm each change. Requires an API token.",
    repoUrl: "https://github.com/NightSquawk/invoiceninja-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @nightsquawktech/invoiceninja-mcp-server@0.0.1",
    version: "0.0.1",
    configSchema: {
      properties: {
        INVOICENINJA_BASE_URL: {
          type: "string",
          required: true,
          description: "Instance URL without /api/v1, e.g. https://invoices.example.com.",
        },
        INVOICENINJA_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token, from Settings > Account Management > Integrations.",
        },
      },
    },
  },
  {
    // npm: @dpesch/languagetool-mcp-server.
    slug: "languagetool",
    name: "LanguageTool",
    description:
      "Check spelling, grammar and style with LanguageTool, in more than 30 languages. Requires a LanguageTool Pro account and its API key.",
    repoUrl: "https://codeberg.org/dpesch/languagetool-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @dpesch/languagetool-mcp-server@1.1.0",
    version: "1.1.0",
    configSchema: {
      properties: {
        LT_USERNAME: {
          type: "string",
          required: true,
          description: "Email of your LanguageTool account.",
        },
        LT_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from the account settings.",
        },
      },
    },
  },
  {
    // npm: mercadopago-mcp, community server.
    slug: "mercado-pago",
    name: "Mercado Pago",
    description:
      "Inspect Mercado Pago — payments, merchant orders, checkout preferences and webhook signatures. Read-only unless you allow writes. Requires an access token.",
    repoUrl: "https://github.com/DevModee/mercadopago-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mercadopago-mcp@0.2.0",
    version: "0.2.0",
    configSchema: {
      properties: {
        MP_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token (APP_USR-…). Start with a test token.",
        },
        MP_WEBHOOK_SECRET: {
          type: "string",
          secret: true,
          description: "Webhook secret, to check signatures.",
        },
        MP_ALLOW_WRITES: {
          type: "string",
          description: "Set to true to allow creating checkout preferences.",
        },
      },
    },
  },
  {
    // npm: mcp-nats.
    slug: "nats",
    name: "NATS",
    description:
      "Talk to a NATS server — publish and request messages, and manage JetStream streams, consumers and key-value buckets. It can also delete them. Requires a server reachable from the internet.",
    repoUrl: "https://github.com/Gooseus/mcp-nats",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-nats@0.1.7",
    version: "0.1.7",
    configSchema: {
      properties: {
        NATS_URL: {
          type: "string",
          required: true,
          description: "Server URL, e.g. tls://nats.example.com:4222.",
        },
        NATS_TOKEN: {
          type: "string",
          secret: true,
          description: "Token. Use this, or a username and password.",
        },
        NATS_USER: { type: "string", description: "Username, if you have no token." },
        NATS_PASS: { type: "string", secret: true, description: "Password, if you have no token." },
      },
    },
  },
  {
    // npm: personio-mcp, community server.
    slug: "personio",
    name: "Personio",
    description:
      "Use Personio for HR — employees, attendance, time off, documents, candidates and applications. It can change and delete records: grant only the rights you need. Requires API credentials.",
    repoUrl: "https://github.com/gyopiazza/personio-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y personio-mcp@0.2.3",
    version: "0.2.3",
    configSchema: {
      properties: {
        PERSONIO_CLIENT_ID: {
          type: "string",
          required: true,
          description: "API client ID, from Settings > Integrations > API credentials.",
        },
        PERSONIO_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "API client secret.",
        },
        PERSONIO_COMPANY_ID: { type: "string", description: "Company ID, recommended." },
        PERSONIO_RECRUITING_TOKEN: {
          type: "string",
          secret: true,
          description: "Recruiting API token, only to create applications.",
        },
      },
    },
  },
  {
    // npm: @namkrub/pterodactyl-mcp.
    slug: "pterodactyl",
    name: "Pterodactyl",
    description:
      "Manage game servers on a Pterodactyl panel — power, console, files, backups, schedules and databases. It can also delete them. An admin key adds nodes, users and server creation. Requires a client API key.",
    repoUrl: "https://github.com/namnarak/Pterodactyl-MCP",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @namkrub/pterodactyl-mcp@0.2.0",
    version: "0.2.0",
    configSchema: {
      properties: {
        PTERODACTYL_URL: {
          type: "string",
          required: true,
          description: "Panel URL, e.g. https://panel.example.com.",
        },
        PTERODACTYL_CLIENT_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Client API key (ptlc_…).",
        },
        PTERODACTYL_APP_KEY: {
          type: "string",
          secret: true,
          description: "Application API key (ptla_…), only for admin tools.",
        },
      },
    },
  },
  {
    // npm: ravelry-mcp.
    slug: "ravelry",
    name: "Ravelry",
    description:
      "Knit and crochet with Ravelry — search patterns, yarns, designers and shops, and manage your queue, stash, favorites and projects. Requires personal API keys.",
    repoUrl: "https://github.com/buzzsurfr/ravelry-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y ravelry-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        RAVELRY_ACCESS_KEY: {
          type: "string",
          required: true,
          description:
            "Access key of a “Basic Auth (read/write)” app, from ravelry.com/pro/developer.",
        },
        RAVELRY_PERSONAL_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal key of the app.",
        },
      },
    },
  },
  {
    // npm: rundeck-mcp-server, community server.
    slug: "rundeck",
    name: "Rundeck",
    description:
      "Operate Rundeck — run, retry and schedule jobs, follow executions and their output, and manage projects and nodes. It can also delete jobs and projects. Requires an API token.",
    repoUrl: "https://github.com/mariomorenodev/rundeck-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y rundeck-mcp-server@1.0.4",
    version: "1.0.4",
    configSchema: {
      properties: {
        RUNDECK_URL: {
          type: "string",
          required: true,
          description: "Server URL, e.g. https://rundeck.example.com.",
        },
        RUNDECK_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token, from your Rundeck profile.",
        },
        RUNDECK_API_VERSION: { type: "string", description: "API version, 41 by default." },
      },
    },
  },
  {
    // npm: @simplelocalize/simplelocalize-mcp, official.
    slug: "simplelocalize",
    name: "SimpleLocalize",
    description:
      "Manage translations in SimpleLocalize — translation keys, languages, automatic translation and publishing. It can also delete keys. Official server. Requires a project API key.",
    repoUrl: "https://github.com/simplelocalize/simplelocalize-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @simplelocalize/simplelocalize-mcp@1.1.0",
    version: "1.1.0",
    configSchema: {
      properties: {
        SIMPLELOCALIZE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Project API key.",
        },
      },
    },
  },
  // ── Added 2026-12-24 (niche batch 14) ──
  {
    // npm: aftership-mcp, community server.
    slug: "aftership",
    name: "AfterShip",
    description:
      "Follow parcels with AfterShip — detect the courier, list, create, update or delete trackings, and handle returns. Requires an API key.",
    repoUrl: "https://github.com/robbiewahl-Vibe-Dev/aftership-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y aftership-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        AFTERSHIP_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from your AfterShip settings.",
        },
      },
    },
  },
  {
    // npm: airbrake-mcp, community server.
    slug: "airbrake",
    name: "Airbrake",
    description:
      "Investigate errors in Airbrake — projects, error groups, occurrences, deploys and performance. It can also resolve, mute or delete, unless you turn on read-only mode. Requires a user token.",
    repoUrl: "https://github.com/francktrouillez/airbrake-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y airbrake-mcp@0.2.0",
    version: "0.2.0",
    configSchema: {
      properties: {
        AIRBRAKE_USER_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "User token, from your Airbrake profile.",
        },
        AIRBRAKE_READ_ONLY: { type: "string", description: "Set to 1 to block every change." },
        AIRBRAKE_HOST: {
          type: "string",
          description: "API address, only for a self-hosted Airbrake or Errbit.",
        },
      },
    },
  },
  {
    // npm: apache-druid-mcp, community server.
    slug: "apache-druid",
    name: "Apache Druid",
    description:
      "Query Apache Druid with SQL — list datasources, read their columns and metadata, and run queries. Use an account limited to reading. Requires a server reachable from the internet.",
    repoUrl: "https://github.com/AnilPuram/apache-druid-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y apache-druid-mcp@1.0.1",
    version: "1.0.1",
    configSchema: {
      properties: {
        DRUID_URL: {
          type: "string",
          required: true,
          description: "Router URL, e.g. https://druid.example.com.",
        },
        DRUID_USERNAME: { type: "string", description: "Username, if your cluster asks for one." },
        DRUID_PASSWORD: {
          type: "string",
          secret: true,
          description: "Password, if your cluster asks for one.",
        },
      },
    },
  },
  {
    // npm: buymeacoffee-mcp.
    slug: "buy-me-a-coffee",
    name: "Buy Me a Coffee",
    description:
      "Read your Buy Me a Coffee page — supporters, memberships, extra purchases and a summary of your income. Read-only. Requires an access token.",
    repoUrl: "https://github.com/mayeu20/buymeacoffee-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y buymeacoffee-mcp@0.1.2",
    version: "0.1.2",
    configSchema: {
      properties: {
        BMAC_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token, from developers.buymeacoffee.com.",
        },
      },
    },
  },
  {
    // npm: @kanopi/campaign-monitor-mcp, community server.
    slug: "campaign-monitor",
    name: "Campaign Monitor",
    description:
      "Run email marketing in Campaign Monitor — clients, lists, subscribers, templates, campaigns, journeys and reports. It can send campaigns, delete data and manage people and billing: a client key limits it to one client. Requires an API key.",
    repoUrl: "https://github.com/kanopi/campaign-monitor-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @kanopi/campaign-monitor-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        CM_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from Account settings > API keys.",
        },
        CM_ENABLED_CATEGORIES: {
          type: "string",
          description: "Tool groups to load, e.g. campaigns,lists,subscribers. All by default.",
        },
      },
    },
  },
  {
    // npm: @channel47/google-ads-mcp, community server.
    slug: "google-ads",
    name: "Google Ads",
    description:
      "Analyze and edit Google Ads — query campaigns, keywords, search terms and costs, and change campaigns, ads or budgets. Changes can raise your spending; read-only mode removes them. Requires a developer token and OAuth credentials.",
    repoUrl: "https://github.com/channel47/mcps",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @channel47/google-ads-mcp@1.2.0",
    version: "1.2.0",
    configSchema: {
      properties: {
        GOOGLE_ADS_DEVELOPER_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Developer token, from the API Center of a manager account.",
        },
        GOOGLE_ADS_CLIENT_ID: {
          type: "string",
          required: true,
          description: "OAuth client ID, from Google Cloud.",
        },
        GOOGLE_ADS_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "OAuth client secret.",
        },
        GOOGLE_ADS_REFRESH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "OAuth refresh token.",
        },
        GOOGLE_ADS_READ_ONLY: {
          type: "string",
          description: "Set to true to remove the tool that edits campaigns. Recommended to start.",
        },
        GOOGLE_ADS_LOGIN_CUSTOMER_ID: {
          type: "string",
          description: "Manager account ID, 10 digits without dashes.",
        },
        GOOGLE_ADS_DEFAULT_CUSTOMER_ID: {
          type: "string",
          description: "Default account ID, 10 digits without dashes.",
        },
      },
    },
  },
  {
    // npm: hibob-mcp-server, community server, no public repository.
    slug: "hibob",
    name: "HiBob",
    description:
      "Ask HiBob about your team — employees, headcount, tenure, who is out and time-off balances. It reads HR data: limit the service user to what you need. Requires an API service user.",
    repoUrl: "https://www.npmjs.com/package/hibob-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y hibob-mcp-server@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        HIBOB_SERVICE_USER_ID: {
          type: "string",
          required: true,
          description: "Service user ID, from Settings > Integrations > Automation.",
        },
        HIBOB_SERVICE_USER_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Service user token.",
        },
      },
    },
  },
  {
    // npm: @vineethnkrishnan/intercom-mcp, community server.
    slug: "intercom",
    name: "Intercom",
    description:
      "Handle Intercom conversations — search and read them, reply, add notes, assign, snooze or close, and find contacts. Replies go to your customers. Requires an access token.",
    repoUrl: "https://github.com/vineethkrishnan/mcp-pool",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @vineethnkrishnan/intercom-mcp@0.1.5",
    version: "0.1.5",
    configSchema: {
      properties: {
        INTERCOM_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token of an app, from the Intercom Developer Hub.",
        },
      },
    },
  },
  {
    // npm: jsdelivr-mcp, community server.
    slug: "jsdelivr",
    name: "jsDelivr",
    description:
      "Explore the jsDelivr CDN — files, versions and entry points of npm and GitHub packages, download statistics, and browser usage. No key needed.",
    repoUrl: "https://github.com/anvme/jsdelivr-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y jsdelivr-mcp@1.0.1",
    version: "1.0.1",
    configSchema: { properties: {} },
  },
  {
    // npm: noun-project-mcp, community server.
    slug: "noun-project",
    name: "Noun Project",
    description:
      "Find icons on the Noun Project — search icons and collections, see their details and license, and get download links in the color and size you want. Requires an API key.",
    repoUrl: "https://github.com/sgup/noun-project-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y noun-project-mcp@1.1.0",
    version: "1.1.0",
    configSchema: {
      properties: {
        NOUN_PROJECT_API_KEY: {
          type: "string",
          required: true,
          description: "API key, from thenounproject.com/developers.",
        },
        NOUN_PROJECT_API_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "API secret.",
        },
      },
    },
  },
  {
    // npm: opencritic-mcp.
    slug: "opencritic",
    name: "OpenCritic",
    description:
      "Look up video game reviews on OpenCritic — scores, share of critics who recommend a game, platforms and review excerpts. Requires a RapidAPI key.",
    repoUrl: "https://github.com/brandikun/opencritic-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y opencritic-mcp@1.0.3",
    version: "1.0.3",
    configSchema: {
      properties: {
        RAPIDAPI_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "RapidAPI key subscribed to the OpenCritic API.",
        },
      },
    },
  },
  {
    // npm: mcp-openverse.
    slug: "openverse",
    name: "Openverse",
    description:
      "Search Openverse for openly licensed images — filter by license and source, get the credit line, and find related images. No key needed.",
    repoUrl: "https://github.com/neno-is-ooo/mcp-openverse",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-openverse@0.1.1",
    version: "0.1.1",
    configSchema: { properties: {} },
  },
  {
    // npm: penpot-mcp-server, community server.
    slug: "penpot",
    name: "Penpot",
    description:
      "Read Penpot designs — boards with their layers and styles, and the design tokens of a file, to turn them into code. Requires an access token.",
    repoUrl: "https://github.com/Mart1M/penpot-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y penpot-mcp-server@1.0.2",
    version: "1.0.2",
    configSchema: {
      properties: {
        PENPOT_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token, from your Penpot account.",
        },
        PENPOT_API_URL: {
          type: "string",
          description:
            "API URL, only for a self-hosted Penpot. https://design.penpot.app/api by default.",
        },
      },
    },
  },
  {
    // npm: prestashop-mcp-server, community server, no public repository.
    slug: "prestashop",
    name: "PrestaShop",
    description:
      "Manage a PrestaShop store — create, update or delete products and customers, and read or update orders. Give the key only the rights you need. Requires a webservice key.",
    repoUrl: "https://www.npmjs.com/package/prestashop-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y prestashop-mcp-server@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        PRESTASHOP_API_URL: {
          type: "string",
          required: true,
          description: "Store URL, e.g. https://shop.example.com.",
        },
        PRESTASHOP_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Webservice key, from Advanced Parameters > Webservice.",
        },
      },
    },
  },
  {
    // npm: @sunu-py-jp/qiita-mcp, community server.
    slug: "qiita",
    name: "Qiita",
    description:
      "Read and write on Qiita, the Japanese developer community — search articles, publish, edit or delete yours, and handle comments, tags and stocks. Requires an access token.",
    repoUrl: "https://github.com/sunu-py-jp/Qiita-MCP",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @sunu-py-jp/qiita-mcp@0.1.2",
    version: "0.1.2",
    configSchema: {
      properties: {
        QIITA_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token, from your Qiita settings.",
        },
        QIITA_ENABLED_GROUPS: {
          type: "string",
          description: "Tool groups to load, e.g. items:read,tags:read. All by default.",
        },
      },
    },
  },
  {
    // npm: sefaria-mcp-server, community server.
    slug: "sefaria",
    name: "Sefaria",
    description:
      "Read the Sefaria library of Jewish texts — Torah, Talmud, Mishnah and commentaries, with search, cross-references, the weekly portion and daily study. No key needed.",
    repoUrl: "https://github.com/abeperl/sefaria-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y sefaria-mcp-server@1.0.0",
    version: "1.0.0",
    configSchema: { properties: {} },
  },
  {
    // npm: @brianveltman/sonatype-mcp, community server.
    slug: "sonatype-nexus",
    name: "Sonatype Nexus",
    description:
      "Manage a Sonatype Nexus repository manager — repositories, components, uploads, tasks and system status. It can also delete, unless you turn on read-only mode. Requires a server reachable from the internet.",
    repoUrl: "https://github.com/brianveltman/sonatype-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @brianveltman/sonatype-mcp@1.4.0",
    version: "1.4.0",
    configSchema: {
      properties: {
        NEXUS_BASE_URL: {
          type: "string",
          required: true,
          description: "Server URL, e.g. https://nexus.example.com.",
        },
        NEXUS_USERNAME: { type: "string", required: true, description: "Username." },
        NEXUS_PASSWORD: { type: "string", required: true, secret: true, description: "Password." },
        READ_ONLY_MODE: { type: "string", description: "Set to true to refuse every change." },
      },
    },
  },
  {
    // npm: startgg-mcp-server, community server.
    slug: "start-gg",
    name: "start.gg",
    description:
      "Follow esports tournaments on start.gg — search events, entrants, standings, sets, players and stream queues. Read-only. Requires an API token.",
    repoUrl: "https://github.com/tomo789/startgg-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y startgg-mcp-server@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        STARTGG_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token, from your start.gg developer settings.",
        },
      },
    },
  },
  {
    // npm: @delorenj/mcp-server-ticketmaster, community server.
    slug: "ticketmaster",
    name: "Ticketmaster",
    description:
      "Search Ticketmaster for events, venues and artists — by keyword, city, country, date or category. It cannot buy tickets. Requires a Discovery API key.",
    repoUrl: "https://github.com/delorenj/mcp-server-ticketmaster",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @delorenj/mcp-server-ticketmaster@0.2.5",
    version: "0.2.5",
    configSchema: {
      properties: {
        TICKETMASTER_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Consumer key, from developer.ticketmaster.com.",
        },
      },
    },
  },
  {
    // npm: @prama13/turso-mcp, community server.
    slug: "turso",
    name: "Turso",
    description:
      "Query a Turso database — read its tables and run SELECT statements. Writes are refused. Requires the database URL and a token.",
    repoUrl: "https://github.com/PramaAditya/turso-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @prama13/turso-mcp@0.1.1",
    version: "0.1.1",
    configSchema: {
      properties: {
        TURSO_DATABASE_URL: {
          type: "string",
          required: true,
          description: "Database URL, e.g. libsql://my-db-me.turso.io.",
        },
        TURSO_AUTH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Database token. Create a read-only one.",
        },
      },
    },
  },
  // ── Added 2026-12-24 (niche batch 15) ──
  {
    // PyPI: opentelemetry-mcp, by Traceloop.
    slug: "opentelemetry",
    name: "OpenTelemetry",
    description:
      "Query the traces of your AI apps — search spans, find errors, and spot slow or expensive model calls. Read-only. Connects to a Jaeger, Tempo or Traceloop backend.",
    repoUrl: "https://github.com/traceloop/opentelemetry-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx opentelemetry-mcp@0.2.2",
    version: "0.2.2",
    configSchema: {
      properties: {
        BACKEND_TYPE: {
          type: "string",
          required: true,
          description: "Trace backend: jaeger, tempo or traceloop.",
        },
        BACKEND_URL: {
          type: "string",
          required: true,
          description: "Public address of the backend, e.g. https://jaeger.example.com.",
        },
        BACKEND_API_KEY: {
          type: "string",
          secret: true,
          description: "API key, needed for Traceloop.",
        },
      },
    },
  },
  {
    // PyPI: pinescript-mcp, community server.
    slug: "pine-script",
    name: "Pine Script",
    description:
      "Write TradingView indicators with the Pine Script v6 documentation at hand — search the docs, check that a function exists, and explain an error. No key needed.",
    repoUrl: "https://github.com/paulieb89/pinescript-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx pinescript-mcp@0.7.7",
    version: "0.7.7",
    configSchema: { properties: {} },
  },
  {
    // PyPI: protocols-io-mcp, community server.
    slug: "protocols-io",
    name: "protocols.io",
    description:
      "Search the lab protocols shared on protocols.io, read their steps, and create or edit your own. Requires an access token.",
    repoUrl: "https://github.com/hqn21/protocols-io-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx protocols-io-mcp@1.0.3",
    version: "1.0.3",
    configSchema: {
      properties: {
        PROTOCOLS_IO_CLIENT_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Client access token, from protocols.io/developers.",
        },
      },
    },
  },
  {
    // PyPI: facebook-mcp, community server.
    slug: "facebook-pages",
    name: "Facebook Pages",
    description:
      "Run a Facebook Page — publish or schedule posts, photos and reels, handle comments, and read the statistics. It can also delete posts and comments. Requires a Page access token.",
    repoUrl: "https://github.com/SalindaHulangamuwa/facebook-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx facebook-mcp@0.4.0",
    version: "0.4.0",
    configSchema: {
      properties: {
        FB_PAGE_ID: { type: "string", required: true, description: "ID of your Facebook Page." },
        FB_PAGE_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Page access token, from the Meta developer tools.",
        },
        FB_APP_SECRET: {
          type: "string",
          secret: true,
          description: "App secret, if your Meta app requires signed calls.",
        },
      },
    },
  },
  {
    // PyPI: coze-mcp-server, by the Coze team.
    slug: "coze",
    name: "Coze",
    description:
      "Work with your Coze bots — list workspaces and bots, chat with a bot or a workflow, and create, update or publish bots. Requires an API token.",
    repoUrl: "https://github.com/coze-dev/coze-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 coze-mcp-server@0.0.4",
    version: "0.0.4",
    configSchema: {
      properties: {
        COZE_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal access token, from your Coze settings.",
        },
        COZE_API_BASE: {
          type: "string",
          required: true,
          description: "https://api.coze.com, or https://api.coze.cn for the Chinese platform.",
        },
      },
    },
  },
  {
    // npm: @deitum/camunda-mcp, community server.
    slug: "camunda",
    name: "Camunda 7",
    description:
      "Inspect a Camunda 7 engine — process definitions, running instances, tasks, incidents, failed jobs and history. Read-only unless you turn writes on.",
    repoUrl: "https://github.com/deitum/camunda-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @deitum/camunda-mcp@0.3.0",
    version: "0.3.0",
    configSchema: {
      properties: {
        CAMUNDA_BASE_URL: {
          type: "string",
          required: true,
          description:
            "Public address of the REST API, e.g. https://camunda.example.com/engine-rest.",
        },
        CAMUNDA_USERNAME: {
          type: "string",
          description: "Username, if the API uses basic authentication.",
        },
        CAMUNDA_PASSWORD: { type: "string", secret: true, description: "Password of that user." },
        CAMUNDA_TOKEN: {
          type: "string",
          secret: true,
          description: "Bearer token, instead of a username and password.",
        },
        CAMUNDA_ALLOW_WRITE: {
          type: "string",
          description:
            "Set to true to allow changes, such as starting a process or completing a task.",
        },
      },
    },
  },
  {
    // npm: dovetail-mcp-server, community server.
    slug: "dovetail",
    name: "Dovetail",
    description:
      "Read your user research in Dovetail — list projects, insights and data, and open the content of each one. Read-only. Requires an API token.",
    repoUrl: "https://github.com/tomgutt/dovetail-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y dovetail-mcp-server@0.1.3",
    version: "0.1.3",
    configSchema: {
      properties: {
        DOVETAIL_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal API key, from your Dovetail account settings.",
        },
      },
    },
  },
  {
    // npm: daisyui-mcp-server, community server.
    slug: "daisyui",
    name: "daisyUI",
    description:
      "Look up daisyUI components for React — search the docs, read a component's props and examples, and get the theme details. No key needed.",
    repoUrl: "https://github.com/matracey/daisyui-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y daisyui-mcp-server@5.5.19",
    version: "5.5.19",
    configSchema: { properties: {} },
  },
  {
    // npm: firewalla-mcp-server, community server.
    slug: "firewalla",
    name: "Firewalla",
    description:
      "Watch your network through Firewalla MSP — alarms, traffic flows, devices, rules and bandwidth. Read-only unless you turn writes on. Requires an MSP token.",
    repoUrl: "https://github.com/amittell/firewalla-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y firewalla-mcp-server@2.1.1",
    version: "2.1.1",
    configSchema: {
      properties: {
        FIREWALLA_MSP_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token, from your Firewalla MSP account settings.",
        },
        FIREWALLA_MSP_ID: {
          type: "string",
          required: true,
          description: "Your MSP domain, e.g. yourdomain.firewalla.net.",
        },
        FIREWALLA_BOX_ID: {
          type: "string",
          description: "ID of one Firewalla box, to look only at that box.",
        },
        FIREWALLA_ENABLE_WRITE_TOOLS: {
          type: "string",
          description: "Set to true to allow changes to rules, alarms and lists.",
        },
      },
    },
  },
  {
    // npm: @eraserlabs/eraser-mcp, by Eraser.
    slug: "eraser",
    name: "Eraser",
    description:
      "Draw diagrams with Eraser — flowcharts, sequence, entity-relationship, cloud and BPMN diagrams — and manage your files. It can also archive files and delete diagrams. Requires an API token.",
    repoUrl: "https://github.com/eraserlabs/eraser-io",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @eraserlabs/eraser-mcp@0.8.0",
    version: "0.8.0",
    configSchema: {
      properties: {
        ERASER_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token, from your Eraser settings.",
        },
      },
    },
  },
  {
    // npm: codechef-mcp, community server.
    slug: "codechef",
    name: "CodeChef",
    description:
      "Read public CodeChef profiles — rating, contest history, activity and solved problems — and compare several users. Read-only. No key needed.",
    repoUrl: "https://github.com/sarthaksec/codechef-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y codechef-mcp@0.1.2",
    version: "0.1.2",
    configSchema: { properties: {} },
  },
  {
    // npm: django-mcp, community server.
    slug: "django",
    name: "Django Docs",
    description:
      "Check Django's own documentation before writing code — settings, template tags, field lookups, classes and methods, one section at a time. No key needed.",
    repoUrl: "https://github.com/ajaymahato431/django-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y django-mcp@2.0.1",
    version: "2.0.1",
    configSchema: { properties: {} },
  },
  {
    // npm: filament-mcp, community server.
    slug: "filament",
    name: "Filament Docs",
    description:
      "Search and read the Filament v5 documentation, the admin panel builder for Laravel, with a list of good practices. No key needed.",
    repoUrl: "https://github.com/ajaymahato431/filament-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y filament-mcp@2.0.1",
    version: "2.0.1",
    configSchema: { properties: {} },
  },
  {
    // npm: faker-mcp-server, community server.
    slug: "faker",
    name: "Faker",
    description:
      "Generate realistic test data — people, companies, linked datasets or your own patterns — to fill a database or a demo. No key needed.",
    repoUrl: "https://github.com/funsjanssen/faker-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y faker-mcp-server@1.0.3",
    version: "1.0.3",
    configSchema: { properties: {} },
  },
  {
    // npm: @dalcontak/blogger-mcp-server, community server.
    slug: "blogger",
    name: "Blogger",
    description:
      "Read public Blogger blogs — posts, search and labels — with an API key. With Google OAuth details, it can also write, update and delete your posts.",
    repoUrl: "https://github.com/dalcontak/blogger-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @dalcontak/blogger-mcp-server@1.0.3",
    version: "1.0.3",
    configSchema: {
      properties: {
        BLOGGER_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Google API key with the Blogger API turned on.",
        },
        GOOGLE_CLIENT_ID: { type: "string", description: "OAuth client ID, only to write posts." },
        GOOGLE_CLIENT_SECRET: {
          type: "string",
          secret: true,
          description: "OAuth client secret, only to write posts.",
        },
        GOOGLE_REFRESH_TOKEN: {
          type: "string",
          secret: true,
          description: "OAuth refresh token, only to write posts.",
        },
      },
    },
  },
  {
    // npm: untappd-mcp-server, community server.
    slug: "untappd",
    name: "Untappd",
    description:
      "Explore beers on Untappd — search beers, breweries and venues, see what is trending, and read check-ins, badges and wishlists. Read-only. Requires an API client.",
    repoUrl: "https://github.com/darrenjrobinson/untappd-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y untappd-mcp-server@2.1.0",
    version: "2.1.0",
    configSchema: {
      properties: {
        UNTAPPD_CLIENT_ID: {
          type: "string",
          required: true,
          description: "Client ID of your Untappd API app.",
        },
        UNTAPPD_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Client secret of the same app.",
        },
        UNTAPPD_ACCESS_TOKEN: {
          type: "string",
          secret: true,
          description: "Access token, only for your friends' feed.",
        },
        UNTAPPD_USERNAME: { type: "string", description: "Username to use by default." },
      },
    },
  },
  {
    // npm: semrush-mcp, community server.
    slug: "semrush",
    name: "Semrush",
    description:
      "Study search rankings with Semrush — a domain's keywords, competitors, backlinks and traffic, and keyword difficulty. Each call uses API units from your Semrush account. Requires an API key.",
    repoUrl: "https://github.com/superseoworld/semrush-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y semrush-mcp@0.1.5",
    version: "0.1.5",
    configSchema: {
      properties: {
        SEMRUSH_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from your Semrush subscription page.",
        },
      },
    },
  },
  {
    // npm: @nntndfrk/checkmarx-mcp, community server.
    slug: "checkmarx",
    name: "Checkmarx One",
    description:
      "Review security scans in Checkmarx One — projects, scans, findings and their details, and a comparison of two scans. It can also start a scan. Requires an API key.",
    repoUrl: "https://github.com/nntndfrk/checkmarx-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @nntndfrk/checkmarx-mcp@0.4.0",
    version: "0.4.0",
    configSchema: {
      properties: {
        CHECKMARX_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from the identity and access page of Checkmarx One.",
        },
        CHECKMARX_TENANT: { type: "string", required: true, description: "Name of your tenant." },
        CHECKMARX_BASE_URL: {
          type: "string",
          description: "API address, if you are not on the US region.",
        },
        CHECKMARX_IAM_URL: { type: "string", description: "Sign-in address of the same region." },
      },
    },
  },
  {
    // npm: freelancer-mcp-server, community server.
    slug: "freelancer",
    name: "Freelancer",
    description:
      "Find work on Freelancer.com — search projects, follow your bids and messages, and manage your profile. It can also place bids and send messages in your name. Requires an access token.",
    repoUrl: "https://github.com/godesigntech/freelancer-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y freelancer-mcp-server@2.0.0",
    version: "2.0.0",
    configSchema: {
      properties: {
        FREELANCER_OAUTH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal access token, from the Freelancer.com developer page.",
        },
      },
    },
  },
  {
    // npm: @alanse/fish-audio-mcp-server, community server.
    slug: "fish-audio",
    name: "Fish Audio",
    description:
      "Turn text into speech with Fish Audio, using a voice from its library or your own. Audio is billed by Fish Audio. Requires an API key.",
    repoUrl: "https://github.com/da-okazaki/mcp-fish-audio-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @alanse/fish-audio-mcp-server@0.6.1",
    version: "0.6.1",
    configSchema: {
      properties: {
        FISH_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from your Fish Audio account.",
        },
        FISH_REFERENCE_ID: { type: "string", description: "ID of the voice to use by default." },
        FISH_MODEL_ID: { type: "string", description: "Speech model, e.g. s1." },
      },
    },
  },
  // ── Added 2026-12-25 (niche batch 16) ──
  {
    // npm: @automattic/mcp-server-gravatar, by Automattic.
    slug: "gravatar",
    name: "Gravatar",
    description:
      "Look up public Gravatar profiles from an email address or ID — name, bio, links, avatar and the interests Gravatar infers. Read-only.",
    repoUrl: "https://github.com/Automattic/mcp-server-gravatar",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @automattic/mcp-server-gravatar@0.1.0-beta.4",
    version: "0.1.0-beta.4",
    configSchema: {
      properties: {
        GRAVATAR_API_KEY: {
          type: "string",
          secret: true,
          description: "API key, for higher limits and fuller profiles.",
        },
      },
    },
  },
  {
    // npm: @matthewwolff/google-forms-mcp, community server.
    slug: "google-forms",
    name: "Google Forms",
    description:
      "Build Google Forms and study the answers — add and edit questions, copy a form, read and export responses, and cross-tabulate results. It can also delete forms. Requires Google OAuth details.",
    repoUrl: "https://github.com/MatthewWolff/google-forms-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @matthewwolff/google-forms-mcp@1.0.2",
    version: "1.0.2",
    configSchema: {
      properties: {
        GOOGLE_CLIENT_ID: {
          type: "string",
          required: true,
          description: "OAuth client ID, from the Google Cloud console.",
        },
        GOOGLE_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "OAuth client secret.",
        },
        GOOGLE_REFRESH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "OAuth refresh token for your Google account.",
        },
      },
    },
  },
  {
    // npm: @salshah20/google-classroom-mcp, community server.
    slug: "google-classroom",
    name: "Google Classroom",
    description:
      "Follow your Google Classroom courses — assignments, due dates, materials, announcements and grades. It can also create an assignment. Requires Google OAuth details.",
    repoUrl: "https://github.com/SalShah20/classroom_mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @salshah20/google-classroom-mcp@1.0.1",
    version: "1.0.1",
    configSchema: {
      properties: {
        GOOGLE_CLIENT_ID: {
          type: "string",
          required: true,
          description: "OAuth client ID, from the Google Cloud console.",
        },
        GOOGLE_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "OAuth client secret.",
        },
        GOOGLE_REFRESH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "OAuth refresh token for your Google account.",
        },
      },
    },
  },
  {
    // npm: @amitdeshmukh/google-jules-mcp, community server.
    slug: "google-jules",
    name: "Google Jules",
    description:
      "Hand coding tasks to Jules, Google's coding agent — start a session on a repository, approve its plan, send messages and follow its progress. Requires a Jules API key.",
    repoUrl: "https://github.com/amitdeshmukh/google-jules-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @amitdeshmukh/google-jules-mcp@0.1.6",
    version: "0.1.6",
    configSchema: {
      properties: {
        JULES_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from your Jules settings.",
        },
      },
    },
  },
  {
    // npm: honeybadger-mcp, community server.
    slug: "honeybadger",
    name: "Honeybadger",
    description:
      "Investigate the errors Honeybadger caught — faults, notices, occurrences, affected users and deploys, with an analysis of each issue. Read-only. Requires an auth token.",
    repoUrl: "https://github.com/vishalzambre/honeybadger-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y honeybadger-mcp@0.4.0",
    version: "0.4.0",
    configSchema: {
      properties: {
        HONEYBADGER_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal auth token, from your Honeybadger user settings.",
        },
        HONEYBADGER_PROJECT_ID: {
          type: "string",
          description: "ID of the project to use by default.",
        },
      },
    },
  },
  {
    // npm: langflow-mcp-server, community server.
    slug: "langflow",
    name: "Langflow",
    description:
      "Drive a Langflow instance — create, edit and run flows, and manage projects, variables, files and knowledge bases. It can also delete them. Requires an API key.",
    repoUrl: "https://github.com/nobrainer-tech/langflow-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y langflow-mcp-server@4.13.6",
    version: "4.13.6",
    configSchema: {
      properties: {
        LANGFLOW_BASE_URL: {
          type: "string",
          required: true,
          description: "Public address of your Langflow, e.g. https://langflow.example.com.",
        },
        LANGFLOW_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from your Langflow settings.",
        },
      },
    },
  },
  {
    // npm: livewire-mcp, community server.
    slug: "livewire",
    name: "Livewire Docs",
    description:
      "Search and read the Livewire documentation, the framework for dynamic Laravel pages, with a list of good practices. No key needed.",
    repoUrl: "https://github.com/ajaymahato431/livewire-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y livewire-mcp@2.0.1",
    version: "2.0.1",
    configSchema: { properties: {} },
  },
  {
    // npm: medusa-mcp, community server.
    slug: "medusa",
    name: "Medusa",
    description:
      "Run a Medusa v2 store — orders, payments, returns, products, stock, customers and sales reports. It can take or give back payments and delete data, unless you turn on read-only mode. Requires a secret API key.",
    repoUrl: "https://github.com/trhonpavel/medusa-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y medusa-mcp@0.4.0",
    version: "0.4.0",
    configSchema: {
      properties: {
        MEDUSA_BACKEND_URL: {
          type: "string",
          required: true,
          description: "Public address of your Medusa backend, e.g. https://api.example.com.",
        },
        MEDUSA_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Secret API key, from the Medusa admin.",
        },
        MEDUSA_READ_ONLY: { type: "string", description: "Set to true to allow reading only." },
      },
    },
  },
  {
    // npm: postiz-mcp, community server.
    slug: "postiz",
    name: "Postiz",
    description:
      "Plan social media posts with Postiz — list channels and posts, find a free slot and read the statistics. Read-only unless you turn writes on. Requires an API key.",
    repoUrl: "https://github.com/solomonneas/postiz-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y postiz-mcp@0.2.0",
    version: "0.2.0",
    configSchema: {
      properties: {
        POSTIZ_URL: {
          type: "string",
          required: true,
          description: "Public address of your Postiz, e.g. https://postiz.example.com.",
        },
        POSTIZ_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from your Postiz settings.",
        },
        POSTIZ_ENABLE_WRITE: {
          type: "string",
          description: "Set to true to allow creating and editing posts.",
        },
        POSTIZ_ENABLE_DELETE: {
          type: "string",
          description: "Set to true, with writes on, to allow deleting posts.",
        },
      },
    },
  },
  {
    // npm: rakuten-mcp, community server.
    slug: "rakuten",
    name: "Rakuten",
    description:
      "Search Rakuten Japan — products on Ichiba, books, hotels, recipes and Kobo e-books, with rankings. Read-only. Requires a Rakuten Web Service app.",
    repoUrl: "https://github.com/mrslbt/rakuten-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y rakuten-mcp@1.3.0",
    version: "1.3.0",
    configSchema: {
      properties: {
        RAKUTEN_APP_ID: {
          type: "string",
          required: true,
          description: "Application ID, from Rakuten Web Service.",
        },
        RAKUTEN_ACCESS_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Access key of the same app, starting with pk_.",
        },
        RAKUTEN_AFFILIATE_ID: {
          type: "string",
          description: "Affiliate ID to add to product links.",
        },
      },
    },
  },
  {
    // npm: ikea-mcp, community server.
    slug: "ikea",
    name: "IKEA",
    description:
      "Search IKEA products and check the stock of nearby stores, for one item or a whole shopping list. Read-only. No key needed.",
    repoUrl: "https://github.com/taejin5314/ikea-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y ikea-mcp@2.1.0",
    version: "2.1.0",
    configSchema: { properties: {} },
  },
  {
    // npm: openstreetmap-mcp, community server.
    slug: "openstreetmap",
    name: "OpenStreetMap",
    description:
      "Read OpenStreetMap — map elements and their history, changesets, notes and GPS traces. With an access token, it can also edit the public map in your name.",
    repoUrl: "https://github.com/TracksideTransport/OpenStreetMap-MCP",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y openstreetmap-mcp@0.3.0",
    version: "0.3.0",
    configSchema: {
      properties: {
        OSM_ACCESS_TOKEN: {
          type: "string",
          secret: true,
          description: "OAuth 2 access token, only to edit the map.",
        },
      },
    },
  },
  {
    // npm: sketchfab-mcp-server, community server.
    slug: "sketchfab",
    name: "Sketchfab",
    description:
      "Search 3D models on Sketchfab, read their details and download the ones that allow it. Requires an API token.",
    repoUrl: "https://github.com/gregkop/sketchfab-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y sketchfab-mcp-server@1.0.10",
    version: "1.0.10",
    configSchema: {
      properties: {
        SKETCHFAB_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API token, from your Sketchfab password and API settings.",
        },
      },
    },
  },
  {
    // npm: snowflake-mcp, community server.
    slug: "snowflake",
    name: "Snowflake",
    description:
      "Explore a Snowflake warehouse — databases, schemas, tables and sample rows — and run SQL queries. Read-only mode blocks the usual change queries, but a role limited to reading is safer. Requires a username and password.",
    repoUrl: "https://github.com/faressoft/snowflake-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y snowflake-mcp@1.1.0",
    version: "1.1.0",
    configSchema: {
      properties: {
        SNOWFLAKE_ACCOUNT: {
          type: "string",
          required: true,
          description: "Account identifier, e.g. myorg-myaccount.",
        },
        SNOWFLAKE_USERNAME: { type: "string", required: true, description: "Username." },
        SNOWFLAKE_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Password of that user.",
        },
        SNOWFLAKE_AUTHENTICATOR: {
          type: "string",
          required: true,
          description: "Enter snowflake to sign in with the password.",
        },
        SNOWFLAKE_READONLY: {
          type: "string",
          description: "Set to true to block INSERT, UPDATE, DELETE and similar queries.",
        },
        SNOWFLAKE_WAREHOUSE: { type: "string", description: "Warehouse to use." },
        SNOWFLAKE_ROLE: {
          type: "string",
          description: "Role to use. Choose one that can only read, if you do not want any change.",
        },
      },
    },
  },
  {
    // npm: @florasync/squarespace-mcp, community server.
    slug: "squarespace",
    name: "Squarespace",
    description:
      "Work with a Squarespace shop — products, stock, orders, contacts, discounts and transactions. Read-only unless you turn writes on. It does not edit pages. Requires an API key.",
    repoUrl: "https://github.com/FloraSync/squarespace-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @florasync/squarespace-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        SQUARESPACE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from the developer tools of your Squarespace site.",
        },
        SQUARESPACE_MCP_READ_ONLY: {
          type: "string",
          description: "Set to false to allow changes.",
        },
      },
    },
  },
  {
    // npm: @andreaselmi/threads-mcp, community server.
    slug: "threads",
    name: "Threads",
    description:
      "Publish on Threads and read your own posts with their statistics and your publishing limit. Requires a long-lived access token.",
    repoUrl: "https://github.com/andreaselmi/threads-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @andreaselmi/threads-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        THREADS_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Long-lived access token, from your Meta app.",
        },
        THREADS_USER_ID: {
          type: "string",
          description: "Numeric user ID, if it is not the token's own account.",
        },
      },
    },
  },
  {
    // npm: @kud/mcp-trakt, community server.
    slug: "trakt",
    name: "Trakt",
    description:
      "Find films and shows on Trakt and manage your account — trending titles, calendar, history, collection, watchlist and ratings. Requires an API app and an access token.",
    repoUrl: "https://github.com/kud/mcp-trakt",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @kud/mcp-trakt@1.5.3",
    version: "1.5.3",
    configSchema: {
      properties: {
        MCP_TRAKT_CLIENT_ID: {
          type: "string",
          required: true,
          description: "Client ID of your Trakt API app.",
        },
        MCP_TRAKT_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token of your Trakt account.",
        },
      },
    },
  },
  {
    // npm: ultralytics-mcp, community server.
    slug: "ultralytics",
    name: "Ultralytics",
    description:
      "Manage vision AI on the Ultralytics Platform — projects, datasets, models, training, predictions and deployments. Training and exports are billed by Ultralytics, and it can delete data. Requires an API key.",
    repoUrl: "https://github.com/amanharshx/ultralytics-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y ultralytics-mcp@0.1.17",
    version: "0.1.17",
    configSchema: {
      properties: {
        ULTRALYTICS_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, starting with ul_, from your Ultralytics settings.",
        },
      },
    },
  },
  {
    // npm: vueuse-mcp, community server.
    slug: "vueuse",
    name: "VueUse Docs",
    description:
      "Find the right VueUse function for a Vue project — search, browse by category, read the docs or describe what you need. No key needed.",
    repoUrl: "https://github.com/kovoor/vueuse-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y vueuse-mcp@1.0.0",
    version: "1.0.0",
    configSchema: { properties: {} },
  },
  {
    // npm: preact-mcp, community server.
    slug: "preact",
    name: "Preact Docs",
    description:
      "Search the documentation of Preact, the small alternative to React, and read the guides of its related packages. No key needed.",
    repoUrl: "https://github.com/JoviDeCroock/preact-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y preact-mcp@0.1.1",
    version: "0.1.1",
    configSchema: { properties: {} },
  },
  // ── Added 2026-12-25 (niche batch 17) ──
  {
    // npm: primereact-mcp, community server.
    slug: "primereact",
    name: "PrimeReact Docs",
    description:
      "Look up PrimeReact v10 components for a React project — properties, events, examples and comparisons between components. No key needed.",
    repoUrl: "https://github.com/wisdomrock/primereact-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y primereact-mcp@1.2.4",
    version: "1.2.4",
    configSchema: { properties: {} },
  },
  {
    // npm: @osaidrajput9/gsap-mcp, community server.
    slug: "gsap",
    name: "GSAP",
    description:
      "Get help writing GSAP web animations — guidance, code checks, ready-made patterns and performance advice. No key needed.",
    repoUrl: "https://github.com/osaidrajput9/gsap-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @osaidrajput9/gsap-mcp@2.0.5",
    version: "2.0.5",
    configSchema: { properties: {} },
  },
  {
    // npm: activitypub-mcp, community server.
    slug: "activitypub",
    name: "ActivityPub (Fediverse)",
    description:
      "Explore the Fediverse — Mastodon, Misskey, Lemmy, PeerTube and more: profiles, timelines, threads and trends. Some servers only answer signed-in accounts. Read-only unless you turn writes on. No key needed to read.",
    repoUrl: "https://github.com/cameronrye/activitypub-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y activitypub-mcp@3.2.1",
    version: "3.2.1",
    configSchema: {
      properties: {
        ACTIVITYPUB_DEFAULT_INSTANCE: {
          type: "string",
          description: "Your instance, e.g. mastodon.social.",
        },
        ACTIVITYPUB_DEFAULT_TOKEN: {
          type: "string",
          secret: true,
          description: "Access token of your account, only to act in your name.",
        },
        ACTIVITYPUB_ENABLE_WRITES: {
          type: "string",
          description: "Set to true to allow posting, replying, following and deleting.",
        },
      },
    },
  },
  {
    // npm: @nasdigitaluk/etsy-mcp, community server.
    slug: "etsy",
    name: "Etsy",
    description:
      "Look up public Etsy data — listings, shops, reviews and categories. It cannot open a seller account's private data here. Requires an Etsy API key.",
    repoUrl: "https://github.com/N-Graves/etsy-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @nasdigitaluk/etsy-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        ETSY_KEYSTRING: {
          type: "string",
          required: true,
          secret: true,
          description: "API key (keystring) of your Etsy app.",
        },
        ETSY_SHARED_SECRET: {
          type: "string",
          secret: true,
          description: "Shared secret of the same app.",
        },
      },
    },
  },
  {
    // npm: @dranem05/google-tasks-mcp, community server.
    slug: "google-tasks",
    name: "Google Tasks",
    description:
      "Manage your Google Tasks — read your lists, add, edit, reorder and complete tasks. It can also delete them. Requires Google OAuth details.",
    repoUrl: "https://github.com/dranem05/mcp-servers",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @dranem05/google-tasks-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        GOOGLE_CLIENT_ID: {
          type: "string",
          required: true,
          description: "OAuth client ID, from the Google Cloud console.",
        },
        GOOGLE_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "OAuth client secret.",
        },
        GOOGLE_REFRESH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "OAuth refresh token for your Google account.",
        },
      },
    },
  },
  {
    // npm: @arvoretech/google-chat-mcp, community server.
    slug: "google-chat",
    name: "Google Chat",
    description:
      "Read Google Chat spaces, members and messages, and send or delete messages. It only sees spaces the bot was added to, unless it acts for a user. Requires a service account.",
    repoUrl: "https://github.com/arvoreeducacao/arvore-mcp-servers",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @arvoretech/google-chat-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        GOOGLE_CHAT_CREDENTIALS_JSON: {
          type: "string",
          required: true,
          secret: true,
          description: "Full content of the service account's JSON key.",
        },
        GOOGLE_CHAT_USER_EMAIL: {
          type: "string",
          description: "Email of the user to act for, with domain-wide delegation.",
        },
      },
    },
  },
  {
    // npm: stackblitz-mcp, community server.
    slug: "stackblitz",
    name: "StackBlitz",
    description:
      "Read public StackBlitz projects — list the files, open them and search the code. Read-only. No key needed.",
    repoUrl: "https://github.com/sxzz/stackblitz-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y stackblitz-mcp@0.1.0",
    version: "0.1.0",
    configSchema: { properties: {} },
  },
  {
    // npm: @serhii.zghama/viber-mcp, community server.
    slug: "viber",
    name: "Viber",
    description:
      "Send messages with a Viber bot — text, pictures, files, links and locations, to one subscriber or many — and read account details. Requires a bot token.",
    repoUrl: "https://github.com/serhiizghama/viber-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @serhii.zghama/viber-mcp@0.3.0",
    version: "0.3.0",
    configSchema: {
      properties: {
        VIBER_AUTH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Bot token, from the Viber admin panel.",
        },
        VIBER_SENDER_NAME: { type: "string", description: "Name shown as the sender." },
      },
    },
  },
  {
    // npm: vtex-mcp-server, community server.
    slug: "vtex",
    name: "VTEX",
    description:
      "Work with a VTEX store through its APIs — catalogue, products, prices, stock and orders. It can change store data. Requires an app key and token.",
    repoUrl: "https://github.com/Volve-Tech/vtex-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y vtex-mcp-server@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        VTEX_ACCOUNT_NAME: {
          type: "string",
          required: true,
          description: "Account name, e.g. mystore.",
        },
        VTEX_API_KEY: {
          type: "string",
          required: true,
          description: "App key, from the VTEX admin.",
        },
        VTEX_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "App token that goes with the key.",
        },
        VTEX_ENVIRONMENT: { type: "string", description: "Usually vtexcommercestable." },
      },
    },
  },
  {
    // npm: @getdig/stellar-mcp, community server.
    slug: "stellar",
    name: "Stellar DeFi",
    description:
      "Follow decentralised finance on Stellar — protocols, pools, amounts deposited, fees and network figures, from the public Dig API. Read-only, no wallet. No key needed.",
    repoUrl: "https://github.com/Mael-wnb/dig-stellar",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @getdig/stellar-mcp@0.1.0",
    version: "0.1.0",
    configSchema: { properties: {} },
  },
  {
    // npm: @buffq/substack-mcp, community server.
    slug: "substack",
    name: "Substack",
    description:
      "Read public Substack newsletters — search, author profiles, posts as clean text and category rankings. Read-only. No key needed.",
    repoUrl: "https://github.com/buffq/substack-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @buffq/substack-mcp@1.0.0 serve",
    version: "1.0.0",
    configSchema: { properties: {} },
  },
  {
    // npm: @g7aro/tanstack-mcp, community server.
    slug: "tanstack",
    name: "TanStack Docs",
    description:
      "Search and read the documentation of the TanStack libraries — Query, Router, Table, Form, Start — and list their add-ons and partners. No key needed.",
    repoUrl: "https://github.com/zPeppOz/tanstack-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @g7aro/tanstack-mcp@1.1.1",
    version: "1.1.1",
    configSchema: { properties: {} },
  },
  {
    // npm: @erplinker/bigcommerce-mcp, community server.
    slug: "bigcommerce-docs",
    name: "BigCommerce Docs",
    description:
      "Build on BigCommerce with the right details — endpoints, webhooks, permissions, GraphQL, error codes and code examples. It does not connect to a store. No key needed.",
    repoUrl: "https://github.com/ackm04/bigcommerce-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @erplinker/bigcommerce-mcp@1.0.1",
    version: "1.0.1",
    configSchema: { properties: {} },
  },
  {
    // npm: @b1uesky/binance-mcp, community server.
    slug: "binance",
    name: "Binance Market Data",
    description:
      "Read public Binance prices — current and past prices, order books, recent trades and daily figures. It cannot trade or see an account. Binance refuses requests from some countries. No key needed.",
    repoUrl: "https://github.com/ab0uts/binance-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @b1uesky/binance-mcp@1.0.3",
    version: "1.0.3",
    configSchema: { properties: {} },
  },
  {
    // npm: @theyahia/salla-mcp, community server.
    slug: "salla",
    name: "Salla",
    description:
      "Run a Salla shop, the Saudi e-commerce platform — products, stock, categories, orders, customers, coupons and abandoned carts. It can also delete products. Requires an access token.",
    repoUrl: "https://github.com/theYahia/mcp-servers",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @theyahia/salla-mcp@3.1.0",
    version: "3.1.0",
    configSchema: {
      properties: {
        SALLA_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token of your Salla app.",
        },
      },
    },
  },
  {
    // npm: mcp-brex, community server.
    slug: "brex",
    name: "Brex",
    description:
      "Review company spending on Brex — accounts, transactions, expenses, budgets and limits. It can also edit an expense and attach receipts, but not move money. Requires an API token.",
    repoUrl: "https://github.com/dennisonbertram/mcp-brex",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-brex@0.4.0",
    version: "0.4.0",
    configSchema: {
      properties: {
        BREX_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "User token, from the Brex developer settings.",
        },
      },
    },
  },
  {
    // npm: @ui5/webcomponents-mcp-server, by the UI5 team at SAP.
    slug: "ui5-web-components",
    name: "UI5 Web Components",
    description:
      "Use SAP's UI5 Web Components in a project — component API, documentation and usage guidelines. No key needed.",
    repoUrl: "https://github.com/UI5/webcomponents-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @ui5/webcomponents-mcp-server@0.1.2",
    version: "0.1.2",
    configSchema: { properties: {} },
  },
  {
    // npm: @cesteral/snapchat-mcp, community server.
    slug: "snapchat-ads",
    name: "Snapchat Ads",
    description:
      "Manage Snapchat Ads — campaigns, ad squads, ads, audiences and reports. It can create, change and delete campaigns, which can spend money. Requires an ad account and an access token.",
    repoUrl: "https://github.com/cesteral/mcp-open-advertising",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @cesteral/snapchat-mcp@5.0.0",
    version: "5.0.0",
    configSchema: {
      properties: {
        SNAPCHAT_AD_ACCOUNT_ID: { type: "string", required: true, description: "Ad account ID." },
        SNAPCHAT_APP_ID: {
          type: "string",
          description: "App ID, for a connection that renews itself.",
        },
        SNAPCHAT_APP_SECRET: {
          type: "string",
          secret: true,
          description: "App secret, with the app ID.",
        },
        SNAPCHAT_REFRESH_TOKEN: {
          type: "string",
          secret: true,
          description: "Refresh token, with the app ID and secret.",
        },
        SNAPCHAT_ACCESS_TOKEN: {
          type: "string",
          secret: true,
          description:
            "Access token, if you do not use the three fields above. It expires quickly.",
        },
        SNAPCHAT_ORG_ID: {
          type: "string",
          description: "Organisation ID, to list its ad accounts.",
        },
      },
    },
  },
  {
    // npm: @theyahia/ifood-mcp, community server.
    slug: "ifood",
    name: "iFood",
    description:
      "Run a restaurant on iFood, the Brazilian delivery app — follow, confirm, dispatch and cancel orders, and manage the store and its menu. Requires a merchant app.",
    repoUrl: "https://github.com/theYahia/ifood-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @theyahia/ifood-mcp@1.1.0",
    version: "1.1.0",
    configSchema: {
      properties: {
        IFOOD_CLIENT_ID: {
          type: "string",
          required: true,
          description: "Client ID, from the iFood developer portal.",
        },
        IFOOD_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Client secret of the same app.",
        },
      },
    },
  },
  {
    // npm: buefy-mcp, by the Buefy team.
    slug: "buefy",
    name: "Buefy Docs",
    description:
      "Find Buefy components for a Vue project, with their properties, examples and install steps. No key needed.",
    repoUrl: "https://github.com/buefy/buefy-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y buefy-mcp@0.0.1",
    version: "0.0.1",
    configSchema: { properties: {} },
  },
  // ── Added 2026-12-25 (niche batch 18) ──
  {
    // npm: @arvoretech/gmail-mcp, community server.
    slug: "gmail",
    name: "Gmail",
    description:
      "Search and read your Gmail, write drafts, sort messages with labels and move them to the bin. Sending stays off until you turn it on. Requires Google OAuth details.",
    repoUrl: "https://github.com/arvoreeducacao/arvore-mcp-servers",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @arvoretech/gmail-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        GMAIL_MCP_CLIENT_ID: {
          type: "string",
          required: true,
          description: "OAuth client ID, from the Google Cloud console.",
        },
        GMAIL_MCP_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "OAuth client secret.",
        },
        GMAIL_MCP_REFRESH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "OAuth refresh token with Gmail access. It expires after 7 days while your Google app is in testing mode.",
        },
        GMAIL_MCP_ALLOW_SEND: {
          type: "string",
          description: "Set to true to allow sending emails.",
        },
      },
    },
  },
  {
    // npm: @arvoretech/google-drive-mcp, community server.
    slug: "google-drive",
    name: "Google Drive",
    description:
      "Find, read, upload, move and bin files in Google Drive, shared drives included. Sharing and permanent deletion stay off until you turn them on. Requires Google OAuth details.",
    repoUrl: "https://github.com/arvoreeducacao/arvore-mcp-servers",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @arvoretech/google-drive-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        GDRIVE_MCP_CLIENT_ID: {
          type: "string",
          required: true,
          description: "OAuth client ID, from the Google Cloud console.",
        },
        GDRIVE_MCP_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "OAuth client secret.",
        },
        GDRIVE_MCP_REFRESH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "OAuth refresh token with Drive access. It expires after 7 days while your Google app is in testing mode.",
        },
        GDRIVE_MCP_ALLOW_SHARE: {
          type: "string",
          description: "Set to true to allow sharing files.",
        },
        GDRIVE_MCP_ALLOW_PERMANENT_DELETE: {
          type: "string",
          description: "Set to true to allow permanent deletion.",
        },
      },
    },
  },
  {
    // npm: velog-mcp, community server.
    slug: "velog",
    name: "Velog",
    description:
      "Read Velog, the Korean developer blog platform — search posts, open them and see what is trending. Signing in and publishing do not work here. No key needed.",
    repoUrl: "https://github.com/stoneHee99/velog-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y velog-mcp@0.2.2",
    version: "0.2.2",
    configSchema: { properties: {} },
  },
  {
    // npm: telegraph-mcp, community server.
    slug: "telegraph",
    name: "Telegraph",
    description:
      "Publish and edit public pages on telegra.ph, from Markdown or templates, and see their views. The account token it creates is shown in the chat: keep it to edit your pages later. No key needed.",
    repoUrl: "https://github.com/NehoraiHadad/telegraph-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y telegraph-mcp@1.2.0",
    version: "1.2.0",
    configSchema: { properties: {} },
  },
  {
    // PyPI: mcp-google-sheets, community server.
    slug: "google-sheets",
    name: "Google Sheets",
    description:
      "Read and write Google Sheets — cells, formulas, tabs, charts and new spreadsheets. It can also share a spreadsheet. It only sees the files shared with its service account.",
    repoUrl: "https://github.com/xing5/mcp-google-sheets",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 mcp-google-sheets@0.6.3",
    version: "0.6.3",
    configSchema: {
      properties: {
        CREDENTIALS_CONFIG: {
          type: "string",
          required: true,
          secret: true,
          description: "JSON key of a Google service account, encoded in base64.",
        },
        DRIVE_FOLDER_ID: { type: "string", description: "ID of the Drive folder to work in." },
      },
    },
  },
  {
    // npm: @mcpware/instagram-mcp, community server.
    slug: "instagram",
    name: "Instagram",
    description:
      "Run a professional Instagram account — publish photos, carousels and reels, answer or delete comments, send direct messages and read the stats. Requires a Meta access token.",
    repoUrl: "https://github.com/mcpware/instagram-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @mcpware/instagram-mcp@1.0.4",
    version: "1.0.4",
    configSchema: {
      properties: {
        INSTAGRAM_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Long-lived Meta access token. It expires after 60 days.",
        },
        INSTAGRAM_ACCOUNT_ID: {
          type: "string",
          required: true,
          description: "ID of the Instagram professional account.",
        },
      },
    },
  },
  {
    // npm: @cesteral/pinterest-mcp, community server.
    slug: "pinterest-ads",
    name: "Pinterest Ads",
    description:
      "Manage Pinterest Ads — campaigns, ad groups, ads, targeting and reports. It can create, change and delete campaigns, which can spend money. Requires an ad account and an access token.",
    repoUrl: "https://github.com/cesteral/mcp-open-advertising",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @cesteral/pinterest-mcp@6.0.0",
    version: "6.0.0",
    configSchema: {
      properties: {
        PINTEREST_AD_ACCOUNT_ID: { type: "string", required: true, description: "Ad account ID." },
        PINTEREST_APP_ID: {
          type: "string",
          description: "App ID, for a connection that renews itself.",
        },
        PINTEREST_APP_SECRET: {
          type: "string",
          secret: true,
          description: "App secret, with the app ID.",
        },
        PINTEREST_REFRESH_TOKEN: {
          type: "string",
          secret: true,
          description: "Refresh token, with the app ID and secret.",
        },
        PINTEREST_ACCESS_TOKEN: {
          type: "string",
          secret: true,
          description: "Access token, if you do not use the three fields above.",
        },
      },
    },
  },
  {
    // npm: @cesteral/tiktok-mcp, community server.
    slug: "tiktok-ads",
    name: "TikTok Ads",
    description:
      "Manage TikTok Ads — campaigns, ad groups, ads, videos, targeting and reports. It can create, change and delete campaigns, which can spend money. Requires an advertiser account and an access token.",
    repoUrl: "https://github.com/cesteral/mcp-open-advertising",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @cesteral/tiktok-mcp@5.0.0",
    version: "5.0.0",
    configSchema: {
      properties: {
        TIKTOK_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "TikTok API for Business access token.",
        },
        TIKTOK_ADVERTISER_ID: { type: "string", required: true, description: "Advertiser ID." },
        TIKTOK_APP_ID: {
          type: "string",
          description: "App ID, only to list your advertiser accounts.",
        },
        TIKTOK_APP_SECRET: {
          type: "string",
          secret: true,
          description: "App secret, with the app ID.",
        },
      },
    },
  },
  {
    // npm: mcp-graphql, community server.
    slug: "graphql",
    name: "GraphQL",
    description:
      "Connect any GraphQL API — the assistant reads the schema, then runs queries. Changes (mutations) are refused unless you allow them.",
    repoUrl: "https://github.com/blurrah/mcp-graphql",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-graphql@2.0.4",
    version: "2.0.4",
    configSchema: {
      properties: {
        ENDPOINT: {
          type: "string",
          required: true,
          description: "Address of the API, e.g. https://api.example.com/graphql.",
        },
        HEADERS: {
          type: "string",
          secret: true,
          description: 'Headers in JSON, e.g. {"Authorization":"Bearer your-token"}.',
        },
        ALLOW_MUTATIONS: { type: "string", description: "Set to true to allow changes." },
      },
    },
  },
  {
    // npm: @isteam/bluesky-mcp, community server.
    slug: "bluesky",
    name: "Bluesky",
    description:
      "Use your Bluesky account — read your timeline and notifications, search, post, reply, like, repost and follow. It can also delete your posts. Requires an app password.",
    repoUrl: "https://github.com/isteamhq/bluesky-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @isteam/bluesky-mcp@1.0.1",
    version: "1.0.1",
    configSchema: {
      properties: {
        BLUESKY_IDENTIFIER: {
          type: "string",
          required: true,
          description: "Your handle, e.g. you.bsky.social.",
        },
        BLUESKY_APP_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "App password, from Bluesky settings. Never your main password.",
        },
      },
    },
  },
  {
    // PyPI: addy-mcp, community server.
    slug: "addy-io",
    name: "addy.io",
    description:
      "Manage your addy.io email aliases — create, pause and delete aliases, recipients, domains and rules. A read-only mode hides every change. Requires an API key.",
    repoUrl: "https://github.com/Former-Stranger/addy-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx addy-mcp@0.1.2",
    version: "0.1.2",
    configSchema: {
      properties: {
        ADDY_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "addy.io API key, from Settings → API Keys.",
        },
        ADDY_READ_ONLY: { type: "string", description: "Set to true to only allow reading." },
        ADDY_BASE_URL: {
          type: "string",
          description: "Address of your own addy.io instance, if you host one.",
        },
      },
    },
  },
  {
    // PyPI: fortran-mcp, community server.
    slug: "fortran",
    name: "Fortran Docs",
    description:
      "Search Fortran documentation — language features, compilers, build tools and libraries, with the source of each passage. No key needed.",
    repoUrl: "https://github.com/minhqdao/fortran-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx fortran-mcp@0.3.0",
    version: "0.3.0",
    configSchema: { properties: {} },
  },
  {
    // PyPI: aparat-mcp, community server.
    slug: "aparat",
    name: "Aparat",
    description:
      "Search Aparat, the Iranian video platform — videos, channels, comments and trends. Read-only. No key needed.",
    repoUrl: "https://github.com/sepehr071/aparat-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx aparat-mcp@0.1.3",
    version: "0.1.3",
    configSchema: { properties: {} },
  },
  {
    // PyPI: swarm-mcp, community server.
    slug: "swarm",
    name: "Foursquare Swarm",
    description:
      "Explore your Foursquare Swarm check-ins — by date, city or type of place, with your top venues and stats. Read-only. Requires a Foursquare access token.",
    repoUrl: "https://github.com/alexpriest/swarm-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx swarm-mcp@0.6.0",
    version: "0.6.0",
    configSchema: {
      properties: {
        FOURSQUARE_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Foursquare OAuth access token for your account.",
        },
      },
    },
  },
  {
    // PyPI: imdb-mcp-server, community server.
    slug: "imdb",
    name: "IMDb (via OMDb)",
    description:
      "Look up films and series — plot, cast and ratings from IMDb, Rotten Tomatoes and Metacritic — and keep a list of what you watched. Data comes from OMDb. Requires a free OMDb key.",
    repoUrl: "https://github.com/abdullahh-sheikhh/imdb-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 imdb-mcp-server@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        OMDB_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "OMDb API key, free at omdbapi.com.",
        },
      },
    },
  },
  {
    // PyPI: mcp-modal, community server.
    slug: "modal",
    name: "Modal",
    description:
      "Watch and run your Modal apps — logs, containers, volumes, secrets and costs. It can also stop apps, run commands in containers and delete volumes. Requires a Modal token.",
    repoUrl: "https://github.com/george-bobby/mcp-modal",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-modal@1.0.1",
    version: "1.0.1",
    configSchema: {
      properties: {
        MODAL_TOKEN_ID: {
          type: "string",
          required: true,
          description: "Token ID, from Modal settings → API Tokens.",
        },
        MODAL_TOKEN_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Token secret.",
        },
        MODAL_ENVIRONMENT: {
          type: "string",
          description: "Modal environment, if not the default one.",
        },
      },
    },
  },
  {
    // PyPI: qiskit-mcp-server, official Qiskit server.
    slug: "qiskit",
    name: "Qiskit",
    description:
      "Work on quantum circuits — optimise them for a target machine, measure their complexity and convert between QASM 3 and QPY. No key needed.",
    repoUrl: "https://github.com/Qiskit/mcp-servers",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx qiskit-mcp-server@0.3.3",
    version: "0.3.3",
    configSchema: { properties: {} },
  },
  {
    // PyPI: mcp-frappe, community server.
    slug: "frappe",
    name: "Frappe",
    description:
      "Explore a Frappe site — DocTypes, fields, records and configuration. Made for developers, on a test site. Read-only unless you turn changes on. Requires an API key.",
    repoUrl: "https://github.com/DannyFiallo030503/mcp-frappe",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-frappe@0.4.0",
    version: "0.4.0",
    configSchema: {
      properties: {
        FRAPPE_URL: {
          type: "string",
          required: true,
          description: "Address of the site, in https.",
        },
        FRAPPE_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key of a Frappe user.",
        },
        FRAPPE_API_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "API secret of the same user.",
        },
        FRAPPE_MCP_READ_ONLY: { type: "string", description: "Set to NO to allow changes." },
      },
    },
  },
  {
    // PyPI: patreon-mcp-server, community server.
    slug: "patreon",
    name: "Patreon",
    description:
      "Read your Patreon creator page — campaigns, members and posts. Read-only. Requires a creator access token.",
    repoUrl: "https://github.com/kyurish/patreon-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 patreon-mcp-server@0.1.1",
    version: "0.1.1",
    configSchema: {
      properties: {
        PATREON_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Creator access token, from the Patreon developer portal.",
        },
      },
    },
  },
  {
    // npm: swagger-mcp, community server.
    slug: "swagger",
    name: "Swagger / OpenAPI",
    description:
      "Connect any REST API that has a Swagger or OpenAPI file — read its endpoints, call them and check the answers. Calls can change data if the API allows it.",
    repoUrl: "https://github.com/amrsa1/swagger-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y swagger-mcp@2.0.0",
    version: "2.0.0",
    configSchema: {
      properties: {
        API_BASE_URL: {
          type: "string",
          required: true,
          description: "Address of the API, e.g. https://api.example.com/v1.",
        },
        API_DOCS_URL: {
          type: "string",
          description: "Address of the Swagger or OpenAPI file, if it is not found by itself.",
        },
        API_BEARER_TOKEN: {
          type: "string",
          secret: true,
          description: "Bearer token, if the API needs one.",
        },
        API_KEY: { type: "string", secret: true, description: "API key, if the API needs one." },
      },
    },
  },
  // ── Added 2026-12-25 (niche batch 19) ──
  {
    // npm: @cesteral/meta-mcp, community server.
    slug: "meta-ads",
    name: "Meta Ads",
    description:
      "Read, create and change your Facebook and Instagram ads: campaigns, ad sets, audiences, budgets and results. Every change can be tried as a dry run first. Requires a Meta access token.",
    repoUrl: "https://github.com/cesteral/mcp-open-advertising",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @cesteral/meta-mcp@6.0.0",
    version: "6.0.0",
    configSchema: {
      properties: {
        META_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Meta access token. Give it ads_read only if you do not want changes.",
        },
        META_APP_ID: {
          type: "string",
          description: "App ID, to exchange the token for a long-lived one.",
        },
        META_APP_SECRET: {
          type: "string",
          secret: true,
          description: "App secret, used with the app ID.",
        },
      },
    },
  },
  {
    // npm: @cesteral/dv360-mcp, community server.
    slug: "display-video-360",
    name: "Display & Video 360",
    description:
      "Manage Google Display & Video 360: campaigns, line items, bids, targeting and creatives. It can change and delete live items. Requires a Google service account.",
    repoUrl: "https://github.com/cesteral/mcp-open-advertising",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @cesteral/dv360-mcp@6.0.0",
    version: "6.0.0",
    configSchema: {
      properties: {
        DV360_SERVICE_ACCOUNT_JSON: {
          type: "string",
          required: true,
          secret: true,
          description: "Service account JSON key, encoded in base64.",
        },
      },
    },
  },
  {
    // npm: ant-design-mcp, community server.
    slug: "ant-design",
    name: "Ant Design",
    description:
      "Look up Ant Design components by name or category, with their props and code examples. No account needed.",
    repoUrl: "https://github.com/leonwgc/ant-design-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y ant-design-mcp@1.0.2",
    version: "1.0.2",
    configSchema: { properties: {} },
  },
  {
    // npm: tailwindcss-mcp-server, community server.
    slug: "tailwind-css",
    name: "Tailwind CSS",
    description:
      "Look up Tailwind CSS classes and colours, turn plain CSS into Tailwind classes and generate palettes and component templates. No account needed.",
    repoUrl: "https://github.com/CarbonoDev/tailwindcss-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y tailwindcss-mcp-server@0.1.1",
    version: "0.1.1",
    configSchema: { properties: {} },
  },
  {
    // npm: @easy-mcps/tidb-mcp-server, community server.
    slug: "tidb",
    name: "TiDB",
    description:
      "Query a TiDB database in SQL. Only reading is allowed until you turn on writing, deleting or schema changes. Works with TiDB Cloud.",
    repoUrl: "https://github.com/Code-suphub/easy-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @easy-mcps/tidb-mcp-server@1.0.6",
    version: "1.0.6",
    configSchema: {
      properties: {
        TIDB_HOST: {
          type: "string",
          required: true,
          description: "Database host, reachable from the internet.",
        },
        TIDB_PORT: { type: "string", description: "Port, 4000 by default." },
        TIDB_USER: {
          type: "string",
          required: true,
          description: "Database user. Prefer a read-only one.",
        },
        TIDB_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Password of this user.",
        },
        TIDB_DATABASE: { type: "string", description: "Database name, test by default." },
        TIDB_SSL: { type: "string", description: "Set to true for TiDB Cloud." },
        MCP_PERMISSIONS: {
          type: "string",
          description: "What is allowed, such as read,write. Read only by default.",
        },
      },
    },
  },
  {
    // npm: xendit-mcp, community server.
    slug: "xendit",
    name: "Xendit",
    description:
      "Check your Xendit balance, invoices, transactions and payouts in Southeast Asia. Creating invoices and live keys stay blocked until you allow them. Requires a Xendit API key.",
    repoUrl: "https://github.com/mrslbt/xendit-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y xendit-mcp@0.3.0",
    version: "0.3.0",
    configSchema: {
      properties: {
        XENDIT_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Xendit secret key. Test keys work straight away.",
        },
        XENDIT_ALLOW_LIVE: { type: "string", description: "Set to true to accept a live key." },
        XENDIT_ENABLE_INVOICE_MUTATIONS: {
          type: "string",
          description: "Set to true to create and expire invoices.",
        },
      },
    },
  },
  {
    // npm: phonepe-mcp, community server.
    slug: "phonepe",
    name: "PhonePe",
    description:
      "Create PhonePe payment links in India, follow orders and pay customers back. It uses the sandbox until you switch to production. Requires a PhonePe merchant account.",
    repoUrl: "https://github.com/niravzxv/phonepe-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y phonepe-mcp@0.1.1",
    version: "0.1.1",
    configSchema: {
      properties: {
        PHONEPE_CLIENT_ID: {
          type: "string",
          required: true,
          description: "Client ID, from the PhonePe Business dashboard.",
        },
        PHONEPE_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Client secret, from the same page.",
        },
        PHONEPE_CLIENT_VERSION: {
          type: "string",
          required: true,
          description: "Client version, usually 1.",
        },
        PHONEPE_ENV: {
          type: "string",
          description: "sandbox by default, or production for real payments.",
        },
      },
    },
  },
  {
    // npm: @sveltejs/mcp, official Svelte server.
    slug: "svelte",
    name: "Svelte",
    description:
      "Read the Svelte and SvelteKit docs, check your components for mistakes and get playground links. Made by the Svelte team. No account needed.",
    repoUrl: "https://github.com/sveltejs/ai-tools",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @sveltejs/mcp@0.1.31",
    version: "0.1.31",
    configSchema: { properties: {} },
  },
  {
    // npm: @theyahia/vk-mcp, community server.
    slug: "vk",
    name: "VK",
    description:
      "Read public walls on VK, search posts and look up people and communities. Read-only. Requires a VK access token.",
    repoUrl: "https://github.com/theYahia/vk-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @theyahia/vk-mcp@1.1.1",
    version: "1.1.1",
    configSchema: {
      properties: {
        VK_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "VK access token, from your app on vk.com/dev.",
        },
      },
    },
  },
  {
    // npm: @appmonster/mcp-kakao, community server.
    slug: "kakaotalk",
    name: "KakaoTalk",
    description:
      "Send KakaoTalk messages to yourself or to friends who use your app, and list those friends. Requires a Kakao Developers app.",
    repoUrl: "https://github.com/groove79/kmcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @appmonster/mcp-kakao@0.2.0",
    version: "0.2.0",
    configSchema: {
      properties: {
        KAKAO_REST_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "REST API key of your Kakao app.",
        },
        KAKAO_REFRESH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Refresh token of your Kakao account, with the talk_message permission. It lasts about two months.",
        },
        KAKAO_CLIENT_SECRET: {
          type: "string",
          secret: true,
          description: "Client secret, if your app uses one.",
        },
      },
    },
  },
  {
    // PyPI: mcp-sympy, community server.
    slug: "sympy",
    name: "SymPy",
    description:
      "Do exact maths with SymPy: solve equations, simplify, differentiate, integrate and work with matrices. No account needed.",
    repoUrl: "https://github.com/daedalus/mcp-sympy",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-sympy@0.1.0",
    version: "0.1.0",
    configSchema: { properties: {} },
  },
  {
    // PyPI: mcp-numpy, community server.
    slug: "numpy",
    name: "NumPy",
    description:
      "Calculate on arrays with NumPy: statistics, linear algebra, sorting and random numbers. No account needed.",
    repoUrl: "https://github.com/daedalus/mcp-numpy",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-numpy@0.1.0",
    version: "0.1.0",
    configSchema: { properties: {} },
  },
  {
    // npm: zig-mcp, community server.
    slug: "zig",
    name: "Zig",
    description:
      "Search the Zig standard library and read the docs of its built-in functions, for Zig 0.15. No account needed.",
    repoUrl: "https://github.com/zig-wasm/zig-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y zig-mcp@1.4.1 --version 0.15.1",
    version: "1.4.1",
    configSchema: { properties: {} },
  },
  {
    // npm: @conorbronsdon/apple-podcasts-mcp, community server.
    slug: "apple-podcasts",
    name: "Apple Podcasts",
    description:
      "See the plays, listeners and followers of your own show on Apple Podcasts. Read-only. Requires a paid Apple Podcasters Program membership.",
    repoUrl: "https://github.com/conorbronsdon/apple-podcasts-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @conorbronsdon/apple-podcasts-mcp@0.3.1",
    version: "0.3.1",
    configSchema: {
      properties: {
        APPLE_PODCASTS_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token, made with Apple’s Reporter tool.",
        },
        APPLE_PODCASTS_VENDOR_ID: {
          type: "string",
          required: true,
          description: "Your vendor number, digits only.",
        },
        APPLE_PODCASTS_ACCOUNT_ID: {
          type: "string",
          description: "Only if your token covers several accounts.",
        },
      },
    },
  },
  {
    // npm: openrouter-mcp, community server.
    slug: "openrouter",
    name: "OpenRouter",
    description:
      "Ask another AI model for a second opinion through OpenRouter, among the models you allow. Each question uses your OpenRouter credits. Requires an API key.",
    repoUrl: "https://github.com/minovap/openrouter-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y openrouter-mcp@2.0.1",
    version: "2.0.1",
    configSchema: {
      properties: {
        OPENROUTER_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from openrouter.ai/keys.",
        },
        OPENROUTER_ALLOWED_MODELS: {
          type: "string",
          required: true,
          description: "Allowed model IDs, separated by commas.",
        },
        OPENROUTER_SYSTEM_PROMPT: {
          type: "string",
          description: "Instructions sent with every question.",
        },
      },
    },
  },
  {
    // npm: drupal-mcp-connector, community server.
    slug: "drupal",
    name: "Drupal",
    description:
      "Explore a Drupal site: content, types, taxonomies, users and content audits. Read-only with these settings. Requires JSON:API on the site and an API token.",
    repoUrl: "https://github.com/Wilkes-Liberty/drupal-mcp-connector",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y drupal-mcp-connector@5.11.1",
    version: "5.11.1",
    configSchema: {
      properties: {
        DRUPAL_BASE_URL: {
          type: "string",
          required: true,
          description: "Address of your site, such as https://example.com.",
        },
        DRUPAL_API_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token of a Drupal account with limited rights.",
        },
      },
    },
  },
  {
    // npm: @takescake/1password-mcp, community server.
    slug: "1password",
    name: "1Password",
    description:
      "Find, create and edit items in the 1Password vaults you choose. Secret values stay hidden unless the AI asks to reveal them. Requires a service account token.",
    repoUrl: "https://github.com/CakeRepository/1Password-MCP",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @takescake/1password-mcp@5.2.1",
    version: "5.2.1",
    configSchema: {
      properties: {
        OP_SERVICE_ACCOUNT_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Service account token, limited to the vaults you want to share.",
        },
        OP_MCP_ALLOWED_VAULTS: {
          type: "string",
          required: true,
          description: "Names of the allowed vaults, separated by commas.",
        },
      },
    },
  },
  {
    // npm: @xzxzzx/bilibili-mcp, community server.
    slug: "bilibili",
    name: "Bilibili",
    description:
      "Read the details and comments of Bilibili videos without an account. Search, subtitles and favourites need your login cookie. Read-only.",
    repoUrl: "https://github.com/XZXZZX-Ai/bilibili-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @xzxzzx/bilibili-mcp@1.14.8",
    version: "1.14.8",
    configSchema: {
      properties: {
        BILIBILI_SESSDATA: {
          type: "string",
          secret: true,
          description: "SESSDATA cookie from your browser. It gives access to your account.",
        },
        BILIBILI_BILI_JCT: {
          type: "string",
          secret: true,
          description: "bili_jct cookie, with SESSDATA.",
        },
        BILIBILI_DEDEUSERID: { type: "string", description: "DedeUserID cookie, with SESSDATA." },
      },
    },
  },
  {
    // PyPI: scrapy-mcp, community server.
    slug: "scrapy",
    name: "Scrapy",
    description:
      "Read web pages and pull out text, tables and links, or crawl a small site with Scrapy. It follows robots.txt and does not run JavaScript. No account needed.",
    repoUrl: "https://github.com/eitan3/Scrapy_MCP_Scraper",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 scrapy-mcp@0.1.0",
    version: "0.1.0",
    configSchema: { properties: {} },
  },
  {
    // npm: @mambalabsdev/mcp-dailymotion-video-search, community server.
    slug: "dailymotion",
    name: "Dailymotion",
    description:
      "Search Dailymotion videos by keyword, channel or link, with views, likes and channel details. It runs on Apify, which bills your account per video found. Requires an Apify API token.",
    repoUrl: "https://github.com/mambalabsdev/mcp-dailymotion-video-search",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @mambalabsdev/mcp-dailymotion-video-search@1.0.4",
    version: "1.0.4",
    configSchema: {
      properties: {
        APIFY_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "API token, from your Apify account settings.",
        },
      },
    },
  },
  // ── Added 2026-12-26 (niche batch 20) ──
  {
    // npm: @tomtom-org/tomtom-mcp, official server; 1.0.1 is the last version that runs on Node 20.
    slug: "tomtom",
    name: "TomTom",
    description:
      "Find addresses and places, plan routes with several stops, see live traffic and get map images from TomTom. Requires a TomTom API key.",
    repoUrl: "https://github.com/tomtom-international/tomtom-maps-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @tomtom-org/tomtom-mcp@1.0.1",
    version: "1.0.1",
    configSchema: {
      properties: {
        TOMTOM_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from the TomTom developer portal.",
        },
      },
    },
  },
  {
    // npm: @mui/mcp, official server; 0.1.5 is the last version that runs on Node 20.
    slug: "mui",
    name: "MUI",
    description:
      "Give your AI the current documentation of Material UI and MUI X, so it writes components with the right props. No account needed for the documentation.",
    repoUrl: "https://github.com/mui/mui-x",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @mui/mcp@0.1.5",
    version: "0.1.5",
    configSchema: {
      properties: {
        MUI_RECIPES_API_KEY: {
          type: "string",
          secret: true,
          description: "MUI Recipes key. Only needed to generate components from a prompt.",
        },
      },
    },
  },
  {
    // npm: @angular/cli, official server; 21.x still runs on Node 20.
    slug: "angular",
    name: "Angular",
    description:
      "Give your AI Angular's own best practices, documentation search and tutor, so it writes current Angular code. Runs read-only. No account needed.",
    repoUrl: "https://github.com/angular/angular-cli",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @angular/cli@21.2.34 mcp --read-only",
    version: "21.2.34",
    configSchema: { properties: {} },
  },
  {
    // npm: @alchemy/mcp-server, official server.
    slug: "alchemy",
    name: "Alchemy",
    description:
      "Look up token prices, wallet balances, NFTs and transaction history on many blockchains with Alchemy. Sending funds is not set up here. Requires an Alchemy API key.",
    repoUrl: "https://github.com/alchemyplatform/alchemy-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @alchemy/mcp-server@0.3.0",
    version: "0.3.0",
    configSchema: {
      properties: {
        ALCHEMY_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from the Alchemy dashboard.",
        },
      },
    },
  },
  {
    // npm: mcp-echarts, community server.
    slug: "apache-echarts",
    name: "Apache ECharts",
    description:
      "Turn your numbers into charts with Apache ECharts: bars, lines, pies, maps of heat, funnels, gauges, Sankey diagrams and more, as PNG or SVG. No account needed.",
    repoUrl: "https://github.com/hustcc/mcp-echarts",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-echarts@0.7.1",
    version: "0.7.1",
    configSchema: { properties: {} },
  },
  {
    // npm: mcp-maven-deps, community server.
    slug: "apache-maven",
    name: "Apache Maven",
    description:
      "Check the latest version of a Java or Kotlin library on Maven Central, list its past versions and confirm that one exists. No account needed.",
    repoUrl: "https://github.com/Bigsy/maven-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-maven-deps@0.2.0",
    version: "0.2.0",
    configSchema: { properties: {} },
  },
  {
    // npm: mcp-apifox, community server.
    slug: "apifox",
    name: "Apifox",
    description:
      "Paste an Apifox link and let your AI read that API's definition: address, parameters and responses. Read-only. Requires an Apifox access token.",
    repoUrl: "https://github.com/sujianqingfeng/mcp-apifox",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-apifox@1.0.3",
    version: "1.0.3",
    configSchema: {
      properties: {
        APIFOX_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token, from your Apifox account settings.",
        },
      },
    },
  },
  {
    // npm: @atomgit.com/atomgit-mcp-server, published under the atomgit.com scope.
    slug: "atomgit",
    name: "AtomGit",
    description:
      "Manage your AtomGit repositories, issues, pull requests, releases and pipelines. Deleting, archiving and transferring are blocked by default. Requires an AtomGit token.",
    repoUrl: "https://github.com/kylezhang/AtomGit-MCP-Server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @atomgit.com/atomgit-mcp-server@2.10.0",
    version: "2.10.0",
    configSchema: {
      properties: {
        ATOMGIT_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal access token, from your AtomGit settings.",
        },
      },
    },
  },
  {
    // npm: @socketsecurity/mcp, official server; 0.0.8 is the last version that runs on Node 20.
    slug: "socket",
    name: "Socket",
    description:
      "Check the packages your project uses with Socket: security, quality, upkeep and licence scores for npm, PyPI and more. Read-only. Requires a Socket API key.",
    repoUrl: "https://github.com/SocketDev/socket-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @socketsecurity/mcp@0.0.8",
    version: "0.0.8",
    configSchema: {
      properties: {
        SOCKET_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key with the packages:list permission, from the Socket dashboard.",
        },
      },
    },
  },
  {
    // npm: icloud-mcp, community server.
    slug: "icloud",
    name: "iCloud",
    description:
      "Read, sort and answer your iCloud Mail, and manage iCloud calendars and contacts. It can send and delete, so set the send mode first. Reminders need a Mac and do not work here. Requires an app-specific password.",
    repoUrl: "https://github.com/adamzaidi/icloud-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y icloud-mcp@2.8.0",
    version: "2.8.0",
    configSchema: {
      properties: {
        IMAP_USER: { type: "string", required: true, description: "Your iCloud email address." },
        IMAP_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "App-specific password from account.apple.com, not your Apple password.",
        },
        ICLOUD_MCP_SEND_MODE: {
          type: "string",
          description: "on (default) sends mail, drafts only saves drafts, off refuses.",
        },
      },
    },
  },
  {
    // npm: mdn-mcp, community server.
    slug: "mdn",
    name: "MDN Web Docs",
    description:
      "Search MDN and read its pages on HTML, CSS, JavaScript, HTTP and web APIs, with browser compatibility. No account needed.",
    repoUrl: "https://github.com/anvme/mdn-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mdn-mcp@1.0.0",
    version: "1.0.0",
    configSchema: { properties: {} },
  },
  {
    // npm: mcp-minio, community server.
    slug: "minio",
    name: "MinIO",
    description:
      "List buckets and files on your MinIO server, read and upload files, create buckets and share links. It can also delete files. Your server must be reachable from the internet.",
    repoUrl: "https://github.com/aevsai/mcp-minio",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-minio@1.0.7",
    version: "1.0.7",
    configSchema: {
      properties: {
        MINIO_ENDPOINT: {
          type: "string",
          required: true,
          description: "Server address without https://, for example minio.example.com.",
        },
        MINIO_PORT: { type: "string", description: "Port. 9000 by default, often 443 with SSL." },
        MINIO_SSL: { type: "string", description: "Set true to connect over https." },
        MINIO_ACCESS_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Access key. A key limited to the right buckets is safer.",
        },
        MINIO_SECRET_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Secret key that goes with the access key.",
        },
      },
    },
  },
  {
    // npm: @openzeppelin/contracts-mcp, official server.
    slug: "openzeppelin",
    name: "OpenZeppelin",
    description:
      "Generate smart contracts from the OpenZeppelin libraries: tokens, NFTs, governance and accounts, in Solidity, Cairo, Stylus and Stellar. It writes code and never deploys it. No account needed.",
    repoUrl: "https://github.com/OpenZeppelin/contracts-wizard",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @openzeppelin/contracts-mcp@0.8.1",
    version: "0.8.1",
    configSchema: { properties: {} },
  },
  {
    // npm: @gianpieropuleo/radix-mcp-server, community server.
    slug: "radix-ui",
    name: "Radix UI",
    description:
      "Browse Radix UI themes, primitives and colours: component source code, documentation and install steps. No account needed; a GitHub token raises the hourly limit.",
    repoUrl: "https://github.com/gianpieropuleo/radix-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @gianpieropuleo/radix-mcp-server@2.0.0",
    version: "2.0.0",
    configSchema: {
      properties: {
        GITHUB_PERSONAL_ACCESS_TOKEN: {
          type: "string",
          secret: true,
          description:
            "GitHub token without any permission, to go from 60 to 5,000 requests an hour.",
        },
      },
    },
  },
  {
    // npm: retool-mcp, community server.
    slug: "retool",
    name: "Retool",
    description:
      "Manage a Retool organisation: apps, folders, workflows, resources, users, groups and audit logs. It can create and delete apps and deactivate users. Requires a Retool API token.",
    repoUrl: "https://github.com/TechnicalRhino/retool-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y retool-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        RETOOL_URL: {
          type: "string",
          required: true,
          description: "Address of your Retool, for example https://example.retool.com.",
        },
        RETOOL_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description:
            "API token from Settings > API. Give it read access only if you do not want changes.",
        },
      },
    },
  },
  {
    // npm: ups-mcp, community server.
    slug: "ups",
    name: "UPS",
    description:
      "Track UPS parcels, compare rates and delivery times, find drop-off points, create labels and book pickups. It starts in the UPS test environment. Requires UPS developer credentials.",
    repoUrl: "https://github.com/roscoej/ups-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y ups-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        UPS_CLIENT_ID: {
          type: "string",
          required: true,
          description: "Client ID of your app on developer.ups.com.",
        },
        UPS_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Client secret of the same app.",
        },
        UPS_ACCOUNT_NUMBER: {
          type: "string",
          description: "UPS account number, needed for rates and shipments.",
        },
        UPS_ENVIRONMENT: {
          type: "string",
          description:
            "sandbox (default) or production. In production, labels and pickups are billed.",
        },
      },
    },
  },
  {
    // npm: @vineethnkrishnan/vercel-mcp, community server.
    slug: "vercel",
    name: "Vercel",
    description:
      "List your Vercel projects and deployments and read build logs to see why a deployment failed. It can also create, cancel and promote deployments. Requires a Vercel token.",
    repoUrl: "https://github.com/vineethkrishnan/mcp-pool",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @vineethnkrishnan/vercel-mcp@0.1.4",
    version: "0.1.4",
    configSchema: {
      properties: {
        VERCEL_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token, from your Vercel account settings.",
        },
        VERCEL_TEAM_ID: { type: "string", description: "Team ID, to work on a team's projects." },
      },
    },
  },
  {
    // PyPI: doris-mcp-server, official server.
    slug: "apache-doris",
    name: "Apache Doris",
    description:
      "Query an Apache Doris database in plain words: browse tables, run read-only SQL, explain slow queries and check the cluster. Your database must be reachable from the internet, or the server stops at start.",
    repoUrl: "https://github.com/apache/doris-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx doris-mcp-server@1.0.0 --transport stdio",
    version: "1.0.0",
    configSchema: {
      properties: {
        DORIS_HOST: {
          type: "string",
          required: true,
          description: "Address of the Doris frontend.",
        },
        DORIS_PORT: { type: "string", description: "MySQL port of the frontend. 9030 by default." },
        DORIS_USER: {
          type: "string",
          required: true,
          description: "User name. A read-only user is safer.",
        },
        DORIS_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Password of that user.",
        },
        DORIS_DATABASE: { type: "string", description: "Default database." },
      },
    },
  },
  {
    // PyPI: league-mcp, community server.
    slug: "league-of-legends",
    name: "League of Legends",
    description:
      "Look up League of Legends players, ranks, match history, live games, champion rotation and Clash. Requires a Riot Games API key; a development key expires every 24 hours.",
    repoUrl: "https://github.com/kostadindev/League-of-Legends-MCP",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 league-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        RIOT_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key, from developer.riotgames.com.",
        },
      },
    },
  },
  {
    // PyPI: teradata-mcp-server, official server, started with its smaller eda profile. base_readQuery runs any SQL, so the listing asks for a read-only user.
    slug: "teradata",
    name: "Teradata",
    description:
      "Explore a Teradata database: list tables, preview and profile data, check its quality and run SQL. Nothing blocks SQL that writes, so connect a read-only user. Your database must be reachable from the internet.",
    repoUrl: "https://github.com/Teradata/teradata-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx teradata-mcp-server@0.2.9 --profile eda",
    version: "0.2.9",
    configSchema: {
      properties: {
        DATABASE_URI: {
          type: "string",
          required: true,
          secret: true,
          description: "Address with user and password: teradata://user:password@host:1025/user.",
        },
      },
    },
  },
  // ── Added 2026-12-26 (niche batch 21) ──
  {
    // npm: bambu-lab-mcp, community server. The Bambu Studio and error code tools read files on the user's own computer, so only the wiki tools work when hosted.
    slug: "bambu-lab",
    name: "Bambu Lab",
    description:
      "Get answers about your Bambu Lab 3D printer: search the official wiki and read its guides on setup, upkeep and repairs. The tools that read Bambu Studio files or error codes only work on your own computer, not from here. Community server, no account needed.",
    repoUrl: "https://github.com/Sh0oya/bambu-lab-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y bambu-lab-mcp@1.1.0",
    version: "1.1.0",
    configSchema: { properties: {} },
  },
  {
    // npm: @kiptilyi/basecamp-mcp, community server.
    slug: "basecamp",
    name: "Basecamp",
    description:
      "Work with your Basecamp projects: read and write messages, to-dos, comments, documents and card tables, and look up people. It can edit and archive items. Community server, requires a Basecamp app you register for free.",
    repoUrl: "https://github.com/kiptilyi/basecamp-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @kiptilyi/basecamp-mcp@1.1.1",
    version: "1.1.1",
    configSchema: {
      properties: {
        BASECAMP_CLIENT_ID: {
          type: "string",
          required: true,
          description: "Client ID of your Basecamp app, from launchpad.37signals.com/integrations.",
        },
        BASECAMP_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Client secret of the same app.",
        },
        BASECAMP_REFRESH_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Refresh token obtained when you authorise the app on your account.",
        },
        BASECAMP_ACCOUNT_ID: {
          type: "string",
          required: true,
          description: "Account number: the digits after 3.basecamp.com/ in your address bar.",
        },
        BASECAMP_USER_AGENT: {
          type: "string",
          required: true,
          description: "Name and contact that Basecamp asks for, such as My app (me@example.com).",
        },
      },
    },
  },
  {
    // npm: @fetchswap/cardano-mcp, published by the Fetch aggregator. cardano_build_swap only returns an unsigned transaction.
    slug: "cardano",
    name: "Cardano",
    description:
      "Look up Cardano tokens: find one by name, see its latest price, compare swap quotes across exchanges and browse yield figures. It never signs or sends a transaction. Community server by the Fetch aggregator, no account needed.",
    repoUrl: "https://github.com/ADA-Markets/fetch-cardano-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @fetchswap/cardano-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        FETCH_API_TOKEN: {
          type: "string",
          secret: true,
          description: "Free Fetch partner key. Only needed for higher limits.",
        },
      },
    },
  },
  {
    // npm: codeforces-mcp-server, community server, no public repository.
    slug: "codeforces",
    name: "Codeforces",
    description:
      "Follow competitive programming on Codeforces: look up a player and their rating, upcoming contests, standings, submissions, and search problems by topic. Read-only community server, no account needed.",
    repoUrl: "https://www.npmjs.com/package/codeforces-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y codeforces-mcp-server@1.0.2",
    version: "1.0.2",
    configSchema: { properties: {} },
  },
  {
    // npm: mcp-kafka, community server, no public repository.
    slug: "apache-kafka",
    name: "Apache Kafka",
    description:
      "Look inside an Apache Kafka cluster: list topics and consumer groups, measure how far behind a group is, read recent messages, send one and change settings. Your brokers must be reachable from the internet. Community server.",
    repoUrl: "https://www.npmjs.com/package/mcp-kafka",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mcp-kafka@1.2.6",
    version: "1.2.6",
    configSchema: {
      properties: {
        KAFKA_BROKERS: {
          type: "string",
          required: true,
          description: "Broker addresses separated by commas, such as broker1.example.com:9092.",
        },
        KAFKA_USERNAME: {
          type: "string",
          description: "SASL user name, if your cluster asks for one.",
        },
        KAFKA_PASSWORD: { type: "string", secret: true, description: "SASL password." },
        KAFKA_SASL_MECHANISM: {
          type: "string",
          description: "plain (default), scram-sha-256 or scram-sha-512.",
        },
        KAFKA_SSL: { type: "string", description: "Set to true for an encrypted connection." },
      },
    },
  },
  {
    // npm: igdb-mcp-server, community server; its repository is private.
    slug: "igdb",
    name: "IGDB",
    description:
      "Search the IGDB video game database by title and get a game's full details: release dates, platforms, genres, studios and scores. Read-only community server, requires a free Twitch developer app.",
    repoUrl: "https://www.npmjs.com/package/igdb-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y igdb-mcp-server@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        IGDB_CLIENT_ID: {
          type: "string",
          required: true,
          description: "Client ID of your Twitch app, from dev.twitch.tv/console.",
        },
        IGDB_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Client secret of the same Twitch app.",
        },
      },
    },
  },
  {
    // npm: @line/line-bot-mcp-server, official server; 0.3.2 is the last version without a bundled browser, and 0.5 needs Node 22.
    slug: "line",
    name: "LINE",
    description:
      "Send messages from your LINE Official Account, to one person or to all its followers, read a contact's profile, check your message quota and manage rich menus. Official server, requires a LINE channel access token.",
    repoUrl: "https://github.com/line/line-bot-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @line/line-bot-mcp-server@0.3.2",
    version: "0.3.2",
    configSchema: {
      properties: {
        CHANNEL_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Channel access token of your Messaging API channel, from the LINE Developers Console.",
        },
        DESTINATION_USER_ID: {
          type: "string",
          description: "User ID that receives messages when none is given.",
        },
      },
    },
  },
  {
    // PyPI: looker-mcp-server, community server, started with its explore, query, schema and content groups; the administration groups stay off.
    slug: "looker",
    name: "Looker",
    description:
      "Ask questions about your Looker data: browse models and explores, run queries and SQL, and find dashboards and saved reports. It can also create, change and delete reports and dashboards. User management is turned off here. Community server, requires Looker API credentials.",
    repoUrl: "https://github.com/ultrathink-solutions/looker-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx looker-mcp-server@0.26.1 --groups explore,query,schema,content",
    version: "0.26.1",
    configSchema: {
      properties: {
        LOOKER_BASE_URL: {
          type: "string",
          required: true,
          description: "Address of your Looker, such as https://mycompany.looker.com.",
        },
        LOOKER_CLIENT_ID: {
          type: "string",
          required: true,
          description: "API client ID, from your Looker user's API keys.",
        },
        LOOKER_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "API client secret that goes with it.",
        },
      },
    },
  },
  {
    // npm: mantine-mcp, community server; its repository is private.
    slug: "mantine",
    name: "Mantine",
    description:
      "Give your AI the documentation of the Mantine React components and hooks: search them, read how to use one and get the install command. Read-only community server, no account needed.",
    repoUrl: "https://www.npmjs.com/package/mantine-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y mantine-mcp@1.0.2",
    version: "1.0.2",
    configSchema: { properties: {} },
  },
  {
    // PyPI: polars-mcp, community server, no public repository.
    slug: "polars",
    name: "Polars",
    description:
      "Give your AI the exact documentation of the Polars data library for Python: search functions, read their help and follow guides, including moving from pandas. Read-only community server, no account needed.",
    repoUrl: "https://pypi.org/project/polars-mcp/",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 polars-mcp@0.2.1",
    version: "0.2.1",
    configSchema: { properties: {} },
  },
  {
    // npm: @rigel-protocol/solana-mcp, community server, read-only by design.
    slug: "solana",
    name: "Solana",
    description:
      "Look at the Solana blockchain: check a wallet's balance, inspect a token, see who created it and spot common warning signs of a scam. It never asks for a private key and cannot send funds. Community server, no account needed.",
    repoUrl: "https://github.com/sylenzor/rigelonchain",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @rigel-protocol/solana-mcp@1.2.4",
    version: "1.2.4",
    configSchema: {
      properties: {
        SOLANA_RPC_URL: {
          type: "string",
          secret: true,
          description:
            "Your own RPC address. The free public one is used otherwise, with low limits.",
        },
      },
    },
  },
  {
    // npm: spinnaker-mcp, community server; it downloads its program from its GitHub releases and checks it against checksums shipped in the package.
    slug: "spinnaker",
    name: "Spinnaker",
    description:
      "Follow your Spinnaker deployments: applications, pipelines, past and running executions, clusters and load balancers. Read-only unless you turn on changes. Your Spinnaker Gate must be reachable from the internet. Community server.",
    repoUrl: "https://github.com/GeiserX/spinnaker-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y spinnaker-mcp@0.4.3",
    version: "0.4.3",
    configSchema: {
      properties: {
        GATE_URL: {
          type: "string",
          required: true,
          description: "Address of your Spinnaker Gate, such as https://spin-gate.example.com.",
        },
        GATE_TOKEN: {
          type: "string",
          secret: true,
          description: "Bearer token for Gate, if it asks for one.",
        },
        TOOLSETS: {
          type: "string",
          description:
            "Leave empty for read-only. Set to all to let the AI start, stop and edit pipelines.",
        },
      },
    },
  },
  {
    // npm: starling-bank-mcp, community server. Payments also need a signing key that this listing does not ask for.
    slug: "starling-bank",
    name: "Starling Bank",
    description:
      "See your Starling Bank accounts: balances, transactions, cards, direct debits and savings goals. It can also lock a card and move money to savings, so give the token only the read permissions if you just want to look. Community server.",
    repoUrl: "https://github.com/domdomegg/starling-bank-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y starling-bank-mcp@2.0.0",
    version: "2.0.0",
    configSchema: {
      properties: {
        STARLING_BANK_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Personal access token, from developer.starlingbank.com. Tick only the permissions you need.",
        },
      },
    },
  },
  {
    // PyPI: steamdb-mcp, community server; it reads Steam's own data and SteamSpy, not a SteamDB account.
    slug: "steamdb",
    name: "SteamDB",
    description:
      "Search Steam games and see details, current player counts, top charts and recent news. Community server that reads public Steam and SteamSpy data, no account needed.",
    repoUrl: "https://github.com/irfanmaulanaak/steamdb-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 steamdb-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        STEAM_API_KEY: {
          type: "string",
          secret: true,
          description: "Steam Web API key. Only needed to read a player's library.",
        },
      },
    },
  },
  {
    // npm: @tarasrushchak/storyblok-mcp-server, community server.
    slug: "storyblok",
    name: "Storyblok",
    description:
      "Manage your Storyblok content: find, write, publish and delete stories, and handle components, assets and data sources. Community server, requires a Storyblok personal access token.",
    repoUrl: "https://github.com/TarasKhust/storyblok-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @tarasrushchak/storyblok-mcp-server@0.1.1",
    version: "0.1.1",
    configSchema: {
      properties: {
        STORYBLOK_PERSONAL_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Personal access token, from your Storyblok account settings.",
        },
        STORYBLOK_SPACE_ID: {
          type: "string",
          required: true,
          description: "Number of your space, from its settings.",
        },
        STORYBLOK_REGION: {
          type: "string",
          description: "Region of your space: eu (default), us, ca or ap.",
        },
      },
    },
  },
  {
    // npm: svgo-mcp, community server, no public repository.
    slug: "svgo",
    name: "SVGO",
    description:
      "Paste an SVG image and get a lighter version of it, made with SVGO, along with the size saved. Community server, no account needed.",
    repoUrl: "https://www.npmjs.com/package/svgo-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y svgo-mcp@0.1.1",
    version: "0.1.1",
    configSchema: { properties: {} },
  },
  {
    // npm: tidal-mcp, community server. The login tool opens a page on the machine that runs the server, so account tools do not work when hosted.
    slug: "tidal",
    name: "TIDAL",
    description:
      "Explore the TIDAL catalogue: search tracks, albums, artists and playlists, and find similar music. Your own playlists and favourites are not reachable from here. Community server, requires a free TIDAL developer app.",
    repoUrl: "https://github.com/teobouancheau/tidal-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y tidal-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        TIDAL_CLIENT_ID: {
          type: "string",
          required: true,
          description: "Client ID of your app, from developer.tidal.com.",
        },
        TIDAL_CLIENT_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Client secret of the same app.",
        },
        TIDAL_DEFAULT_COUNTRY: {
          type: "string",
          description: "Two-letter country code, such as FR. US by default.",
        },
      },
    },
  },
  {
    // npm: wakatime-mcp, community server, no public repository.
    slug: "wakatime",
    name: "WakaTime",
    description:
      "Ask how much time you spent coding today or over a period, by project, language and editor, from your WakaTime account. Read-only community server, requires a WakaTime API key.",
    repoUrl: "https://www.npmjs.com/package/wakatime-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y wakatime-mcp@0.0.2",
    version: "0.0.2",
    configSchema: {
      properties: {
        WAKATIME_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Secret API key, from your WakaTime settings.",
        },
      },
    },
  },
  {
    // npm: wasabi-mcp, community server; 1.0.0 is the last version that talks over stdio, 2.x only serves HTTP.
    slug: "wasabi",
    name: "Wasabi",
    description:
      "Manage your Wasabi cloud storage: list, create and delete buckets, browse and delete files, and create temporary download links. Community server, requires a Wasabi access key.",
    repoUrl: "https://github.com/danielrosehill/Wasabi-S3-MCP",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y wasabi-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        WASABI_ACCESS_KEY_ID: {
          type: "string",
          required: true,
          description:
            "Access key, from the Wasabi console. A key limited to the buckets you need is safer.",
        },
        WASABI_SECRET_ACCESS_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Secret key that goes with it.",
        },
        WASABI_REGION: {
          type: "string",
          required: true,
          description: "Region of your buckets, such as eu-central-2.",
        },
        WASABI_ENDPOINT: {
          type: "string",
          required: true,
          description:
            "Address of that region without https, such as s3.eu-central-2.wasabisys.com.",
        },
      },
    },
  },
  // ── Added 2026-12-27 (niche batch 22) ──
  {
    // PyPI: flink-mcp-server, community server.
    slug: "apache-flink",
    name: "Apache Flink",
    description:
      "Monitor your Apache Flink cluster: list jobs, see why one failed, check checkpoints, slow steps, metrics and logs. Read-only, so it cannot stop or change a job. Community server, your Flink address must be reachable from the internet.",
    repoUrl: "https://github.com/hakkiburakalks/flink-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx flink-mcp-server@0.4.4",
    version: "0.4.4",
    configSchema: {
      properties: {
        FLINK_REST_URL: {
          type: "string",
          required: true,
          description: "Address of the Flink REST API, such as https://flink.example.com.",
        },
        FLINK_REST_TOKEN: {
          type: "string",
          secret: true,
          description: "Access token, if your Flink address is protected by one.",
        },
      },
    },
  },
  {
    // PyPI: conan-mcp, official server by the Conan team. Imports mcp.server.fastmcp, removed in mcp 2.x.
    slug: "conan",
    name: "Conan",
    description:
      "Work with C and C++ packages through Conan: find a library, compare its versions and options, check the licences of a project and create a new one. Official server by the Conan team, no account needed.",
    repoUrl: "https://github.com/conan-io/conan-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 conan-mcp@0.1.0",
    version: "0.1.0",
    configSchema: { properties: {} },
  },
  {
    // PyPI: groupme-mcp-server, community server. Telemetry only runs when an OTEL endpoint is set.
    slug: "groupme",
    name: "GroupMe",
    description:
      "Catch up on your GroupMe chats: read groups and direct messages, search the history and reply. It sends messages as you. Community server, requires a free GroupMe access token.",
    repoUrl: "https://github.com/oddrationale/groupme-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx groupme-mcp-server@0.5.0",
    version: "0.5.0",
    configSchema: {
      properties: {
        GROUPME_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Access token, shown when you sign in at dev.groupme.com and click Access Token.",
        },
      },
    },
  },
  {
    // PyPI: mixcloud-mcp-server, community server. Uploads read files from the server machine, so they are not useful when hosted.
    slug: "mixcloud",
    name: "Mixcloud",
    description:
      "Explore Mixcloud radio shows and DJ mixes: search shows, artists and genres, and see what is popular or new. With a token it can also follow, favorite and repost for you. Community server, no account needed to browse.",
    repoUrl: "https://github.com/muntag/mixcloud-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mixcloud-mcp-server@0.1.1",
    version: "0.1.1",
    configSchema: {
      properties: {
        MIXCLOUD_TOKEN: {
          type: "string",
          secret: true,
          description: "Mixcloud access token. Only needed for actions on your account.",
        },
      },
    },
  },
  {
    // PyPI: modelscope-mcp-server, official server.
    slug: "modelscope",
    name: "ModelScope",
    description:
      "Search ModelScope, Alibaba’s open AI community: find models, datasets, demo apps, research papers and MCP servers, and create images from text. Official server, a free token is needed for images.",
    repoUrl: "https://github.com/modelscope/modelscope-mcp-server",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx modelscope-mcp-server@0.2.1",
    version: "0.2.1",
    configSchema: {
      properties: {
        MODELSCOPE_API_TOKEN: {
          type: "string",
          secret: true,
          description: "Free token from modelscope.cn/my/myaccesstoken. Needed to create images.",
        },
      },
    },
  },
  {
    // PyPI: mcp-pastebin, community server.
    slug: "pastebin",
    name: "Pastebin",
    description:
      "Share text and code on Pastebin: create public, unlisted or private pastes, list yours and delete them. Community server, requires the free developer key of your Pastebin account.",
    repoUrl: "https://github.com/neopunisher/py-pastebin-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-pastebin@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        PASTEBIN_DEV_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "Developer API key, shown on pastebin.com/doc_api once signed in.",
        },
        PASTEBIN_USER_KEY: {
          type: "string",
          secret: true,
          description: "User key. Only needed for private pastes, and to list or delete yours.",
        },
      },
    },
  },
  {
    // PyPI: stackexchange-mcp, community server.
    slug: "stack-exchange",
    name: "Stack Exchange",
    description:
      "Search Stack Overflow and the other Stack Exchange sites: paste an error to find matching threads, read a question with its best answers and explore a topic. Read-only community server, no account needed.",
    repoUrl: "https://github.com/YashLimbani/stackexchange-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx stackexchange-mcp@0.1.2",
    version: "0.1.2",
    configSchema: {
      properties: {
        STACKEXCHANGE_KEY: {
          type: "string",
          secret: true,
          description:
            "Free key from stackapps.com. Raises the daily limit from 300 to 10,000 requests.",
        },
        SE_DEFAULT_SITE: {
          type: "string",
          description: "Site searched by default, such as stackoverflow or serverfault.",
        },
      },
    },
  },
  {
    // PyPI: mcp-tablecheck, community server.
    slug: "tablecheck",
    name: "TableCheck",
    description:
      "Manage your restaurant on TableCheck: check free tables, handle bookings, customers and memberships, and block time slots. It can create, change, cancel and delete. Community server, requires a TableCheck API key.",
    repoUrl: "https://github.com/asgard-ai-platform/mcp-tablecheck",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-tablecheck@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        TABLECHECK_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key provided by TableCheck for your restaurant.",
        },
      },
    },
  },
  {
    // PyPI: appstore-mcp, community server. Needs fastmcp 3: it fails to start with the newest release. Anthropic and OpenAI keys are optional, for review digests only.
    slug: "app-store",
    name: "App Store",
    description:
      "Research apps on the Apple App Store: search apps, compare competitors, see the top charts by country, and read reviews and screenshots. Read-only community server, no account needed.",
    repoUrl: "https://github.com/LaurMost/appstore-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with fastmcp~=3.0 appstore-mcp@0.1.0",
    version: "0.1.0",
    configSchema: { properties: {} },
  },
  {
    // PyPI: unity-api-mcp, community server. Downloads a 20-30 MB documentation database on first start.
    slug: "unity",
    name: "Unity",
    description:
      "Give your AI the exact Unity scripting reference: search classes and methods, get the right signature and see what is deprecated, for Unity 2022, 2023 and 6. It does not control your editor. Community server, no account needed.",
    repoUrl: "https://github.com/fuatcankoseoglu/unity-api-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx unity-api-mcp@2.1.2",
    version: "2.1.2",
    configSchema: {
      properties: {
        UNITY_VERSION: {
          type: "string",
          description: "Your Unity version: 2022, 2023, 6 or a precise one such as 6000.3.",
        },
      },
    },
  },
  {
    // npm: @easy-mcps/mariadb-mcp-server, community server. Only the read tool exists unless MCP_PERMISSIONS says otherwise.
    slug: "mariadb",
    name: "MariaDB",
    description:
      "Query your MariaDB database in plain words: explore its tables and read its data. Read-only by default; you choose whether it may also write, delete or change tables. Community server, your database must be reachable from the internet.",
    repoUrl: "https://github.com/Code-suphub/easy-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @easy-mcps/mariadb-mcp-server@1.0.8",
    version: "1.0.8",
    configSchema: {
      properties: {
        MARIADB_HOST: {
          type: "string",
          required: true,
          description: "Address of the database server.",
        },
        MARIADB_PORT: { type: "string", description: "Port, 3306 by default." },
        MARIADB_USER: {
          type: "string",
          required: true,
          description: "User name. A read-only user is safest.",
        },
        MARIADB_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "Password of that user.",
        },
        MARIADB_DATABASE: { type: "string", required: true, description: "Name of the database." },
        MCP_PERMISSIONS: {
          type: "string",
          description:
            "What it may do: read (default), or a list such as read,write. Also delete and ddl.",
        },
      },
    },
  },
  {
    // npm: picnic-mcp, community server. No tool places an order.
    slug: "picnic",
    name: "Picnic",
    description:
      "Prepare your Picnic groceries: search products, fill the cart, find cheaper alternatives, see promotions and pick a delivery slot. It cannot place the order: you confirm in the app. Community server for the Netherlands, Germany and France.",
    repoUrl: "https://github.com/MRVDH/picnic-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y picnic-mcp@1.3.1",
    version: "1.3.1",
    configSchema: {
      properties: {
        PICNIC_AUTH_KEY: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Key printed by the command npx picnic-mcp login, run once on your own computer.",
        },
        PICNIC_COUNTRY_CODE: { type: "string", description: "NL (default), DE or FR." },
      },
    },
  },
  {
    // npm: padlet-mcp, community server.
    slug: "padlet",
    name: "Padlet",
    description:
      "Work with your Padlet boards: create a board from one sentence, read its posts and comments, add posts, reply and react. Community server, requires a Padlet API key, which needs a paid plan.",
    repoUrl: "https://github.com/mathruffian-dot/padlet-mcp",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y padlet-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        PADLET_API_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "API key from the Developer section of your Padlet settings.",
        },
      },
    },
  },
  {
    // npm: @mjyoo2/overleaf-mcp, community server. Works through the Git access of Overleaf.
    slug: "overleaf",
    name: "Overleaf",
    description:
      "Work on your Overleaf documents: read your LaTeX files, move through sections, and edit a file or a section. It writes to your real project. Community server, requires Overleaf’s Git access, included in paid plans.",
    repoUrl: "https://github.com/mjyoo2/OverleafMCP",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y @mjyoo2/overleaf-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        OVERLEAF_PROJECT_ID: {
          type: "string",
          required: true,
          description: "Project ID: the last part of the project address on overleaf.com.",
        },
        OVERLEAF_GIT_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Git authentication token, from the Overleaf account settings.",
        },
      },
    },
  },
  {
    // PyPI: akamai-cloud-mcp, official server.
    slug: "akamai-cloud",
    name: "Akamai Cloud",
    description:
      "See your Akamai Cloud (formerly Linode) account: servers, databases, Kubernetes, storage, domains, invoices and limits, plus prices and cost estimates. Read-only official server; prices work without an account.",
    repoUrl: "https://github.com/akamai-developers/akamai-cloud-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx akamai-cloud-mcp@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        LINODE_TOKEN: {
          type: "string",
          secret: true,
          description:
            "Personal access token with read-only scopes, from cloud.linode.com. Not needed for prices.",
        },
      },
    },
  },
  {
    // PyPI: adonis-docs-mcp, community server. Imports mcp.server.fastmcp, removed in mcp 2.x.
    slug: "adonisjs",
    name: "AdonisJS",
    description:
      "Give your AI the AdonisJS documentation, versions 5 to 7, along with the Edge templates, the Lucid database tool and the official packages. Read-only community server, no account needed.",
    repoUrl: "https://github.com/pimentelleo/adonis-docs-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --with mcp~=1.0 adonis-docs-mcp@0.9.0",
    version: "0.9.0",
    configSchema: { properties: {} },
  },
  {
    // PyPI: siemens-docs-mcp, community server.
    slug: "siemens",
    name: "Siemens",
    description:
      "Search the public Siemens automation manuals, such as TIA Portal, STEP 7 and WinCC: find a page, read it, browse a table of contents and open a product datasheet. Read-only community server, no account needed.",
    repoUrl: "https://github.com/Czarnak/siemens-docs-mcp",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx siemens-docs-mcp@0.3.0",
    version: "0.3.0",
    configSchema: { properties: {} },
  },
  {
    // PyPI: mcp-server-celery, community server.
    slug: "celery",
    name: "Celery",
    description:
      "Check on your Celery background jobs: see which workers are alive and how many tasks are waiting in each queue. Read-only community server, your message broker must be reachable from the internet.",
    repoUrl: "https://github.com/arieleven/mcp-server-celery",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx mcp-server-celery@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        CELERY_BROKER_URL: {
          type: "string",
          required: true,
          secret: true,
          description:
            "Address of your Redis or RabbitMQ broker, with its password, such as rediss://:password@host:6379/0.",
        },
      },
    },
  },
  {
    // npm: blazemeter-mcp, community server. GET requests only.
    slug: "blazemeter",
    name: "BlazeMeter",
    description:
      "Read your BlazeMeter load tests: list projects and test runs, then see the summary, errors, failed criteria and response times of a run. Read-only community server, requires a BlazeMeter API key.",
    repoUrl: "https://github.com/pbandreddy/blazemeter-mcp-server",
    runtime: "node",
    installCmd: "true",
    startCmd: "npx -y blazemeter-mcp@1.0.0",
    version: "1.0.0",
    configSchema: {
      properties: {
        BASE_URL: {
          type: "string",
          required: true,
          description: "Address of BlazeMeter: https://a.blazemeter.com.",
        },
        BZM_USERNAME: {
          type: "string",
          required: true,
          secret: true,
          description: "API key ID, from the API Keys page of your BlazeMeter settings.",
        },
        BZM_PASSWORD: {
          type: "string",
          required: true,
          secret: true,
          description: "API key secret that goes with it.",
        },
        BZM_WORKSPACE_ID: {
          type: "string",
          description: "Workspace used by default to list projects.",
        },
        BZM_ACCOUNT_ID: {
          type: "string",
          description: "Account used by default to list workspaces.",
        },
      },
    },
  },
  {
    // PyPI: mcp-plurk, community server, needs Python 3.14.
    slug: "plurk",
    name: "Plurk",
    description:
      "Use the Plurk social network: read your timeline and replies, search public posts, look up a profile, post and reply. It posts as you. Community server, requires the free keys of a Plurk app.",
    repoUrl: "https://github.com/asgard-ai-platform/mcp-plurk",
    runtime: "node",
    installCmd: "command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh",
    startCmd: "uvx --python 3.14 mcp-plurk@0.1.0",
    version: "0.1.0",
    configSchema: {
      properties: {
        PLURK_CONSUMER_KEY: {
          type: "string",
          required: true,
          secret: true,
          description: "App key, from plurk.com/PlurkApp once your app is created.",
        },
        PLURK_CONSUMER_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "App secret, from the same page.",
        },
        PLURK_ACCESS_TOKEN: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token, made with the test console link of your app.",
        },
        PLURK_ACCESS_TOKEN_SECRET: {
          type: "string",
          required: true,
          secret: true,
          description: "Access token secret that goes with it.",
        },
      },
    },
  },
];

// Servers with no viable runtime in a Node box: github (Go/Docker-only) and the
// old postgres server (deprecated + Docker-only successor; no docker in the box).
// n8n (n8n-mcp) was listed for a day: npm refuses the tarballs of its latest
// versions (HTTP 403 since 2026-12-19), so it cannot install.
// Unpublished (not deleted — installs keep their FK).
export const RETIRED_SLUGS: string[] = ["github", "postgres-readonly", "n8n"];

// Marketplace category per official slug (keeps the entries above uncluttered).
export const CATEGORY: Record<string, string> = {
  "twinmcp-docs": "docs",
  filesystem: "dev",
  git: "dev",
  shell: "dev",
  memory: "utility",
  time: "utility",
  calculator: "utility",
  everything: "utility",
  "sequential-thinking": "ai",
  fetch: "web",
  duckduckgo: "web",
  wikipedia: "web",
  arxiv: "web",
  youtube: "web",
  sqlite: "data",
  duckdb: "data",
  markitdown: "data",
  chart: "data",
  blender: "creative",
  revit: "creative",
  // Connectors
  context7: "docs",
  "brave-search": "web",
  "google-maps": "web",
  gitlab: "dev",
  sentry: "dev",
  slack: "productivity",
  notion: "productivity",
  todoist: "productivity",
  airtable: "data",
  exa: "web",
  tavily: "web",
  firecrawl: "web",
  linear: "dev",
  stripe: "dev",
  postgres: "data",
  mongodb: "data",
  excel: "data",
  perplexity: "web",
  apify: "web",
  airbnb: "web",
  hackernews: "web",
  figma: "creative",
  elasticsearch: "data",
  redis: "data",
  e2b: "dev",
  supabase: "dev",
  neon: "data",
  dbhub: "data",
  browserbase: "web",
  "youtube-data": "web",
  qdrant: "data",
  chroma: "data",
  "yahoo-finance": "data",
  elevenlabs: "creative",
  replicate: "ai",
  clickhouse: "data",
  trello: "productivity",
  "shopify-dev": "dev",
  kubernetes: "dev",
  reddit: "web",
  hubspot: "productivity",
  clickup: "productivity",
  discord: "productivity",
  prometheus: "data",
  kagi: "web",
  coingecko: "data",
  nasa: "web",
  pinecone: "ai",
  neo4j: "data",
  milvus: "data",
  netlify: "dev",
  digitalocean: "dev",
  searxng: "web",
  // Marketing stack
  shopify: "productivity",
  wordpress: "productivity",
  "google-analytics": "data",
  "search-console": "web",
  dataforseo: "web",
  // Added 2026-12-19
  mapbox: "web",
  resend: "productivity",
  contentful: "productivity",
  postman: "dev",
  mysql: "data",
  atlassian: "productivity",
  odoo: "productivity",
  meilisearch: "data",
  // Added 2026-12-19 (second batch)
  huggingface: "ai",
  mailgun: "productivity",
  circleci: "dev",
  datadog: "dev",
  influxdb: "data",
  paddle: "dev",
  xero: "productivity",
  argocd: "dev",
  cloudinary: "creative",
  bitbucket: "dev",
  mailtrap: "dev",
  rollbar: "dev",
  pagerduty: "dev",
  couchbase: "data",
  opensearch: "data",
  appwrite: "dev",
  zotero: "productivity",
  jupyter: "data",
  grafana: "dev",
  // Added 2026-12-20 (niche batch)
  ghost: "web",
  directus: "data",
  plausible: "data",
  deepl: "ai",
  webflow: "web",
  plane: "productivity",
  virustotal: "dev",
  tmdb: "creative",
  discogs: "creative",
  strava: "utility",
  "home-assistant": "utility",
  zendesk: "productivity",
  prismic: "web",
  musicbrainz: "creative",
  jellyfin: "creative",
  anilist: "creative",
  umami: "data",
  steam: "utility",
  pulumi: "dev",
  karakeep: "productivity",
  // Added 2026-12-21 (niche batch 2)
  adyen: "dev",
  "roam-research": "productivity",
  coda: "productivity",
  "help-scout": "productivity",
  coolify: "dev",
  bookstack: "productivity",
  "actual-budget": "productivity",
  immich: "creative",
  truenas: "dev",
  chatwoot: "productivity",
  airflow: "data",
  rabbitmq: "data",
  outline: "productivity",
  paperless: "productivity",
  unraid: "dev",
  vikunja: "productivity",
  mealie: "utility",
  gitea: "dev",
  pfsense: "dev",
  proxmox: "dev",
  // Added 2026-12-21 (niche batch 3)
  metabase: "data",
  redash: "data",
  brevo: "productivity",
  plex: "creative",
  erpnext: "productivity",
  twenty: "productivity",
  twitch: "creative",
  listmonk: "productivity",
  "node-red": "dev",
  nomad: "dev",
  mlflow: "ai",
  portainer: "dev",
  authentik: "dev",
  mailchimp: "productivity",
  "adguard-home": "utility",
  clockify: "productivity",
  woocommerce: "web",
  freshrss: "utility",
  prefect: "data",
  toggl: "productivity",
  // Added 2026-12-21 (niche batch 4)
  superset: "data",
  mattermost: "productivity",
  cockroachdb: "data",
  jenkins: "dev",
  hetzner: "dev",
  traefik: "dev",
  vultr: "dev",
  "semantic-scholar": "web",
  "rocket-chat": "productivity",
  wikijs: "productivity",
  octoprint: "utility",
  gumroad: "productivity",
  "wolfram-alpha": "ai",
  "firefly-iii": "productivity",
  calendly: "productivity",
  ntfy: "utility",
  ollama: "ai",
  consul: "dev",
  matomo: "data",
  graylog: "dev",
  // Added 2026-12-21 (niche batch 5)
  upstash: "dev",
  sncf: "utility",
  pexels: "creative",
  sonarr: "creative",
  radarr: "creative",
  openproject: "productivity",
  teamcity: "dev",
  "octopus-deploy": "dev",
  opsgenie: "dev",
  "new-relic": "dev",
  jaeger: "dev",
  rancher: "dev",
  loops: "productivity",
  telegram: "productivity",
  mistral: "ai",
  emby: "creative",
  dynatrace: "dev",
  vonage: "productivity",
  pusher: "dev",
  // Added 2026-12-21 (niche batch 6)
  shortcut: "productivity",
  "canvas-lms": "productivity",
  langsmith: "ai",
  tripadvisor: "utility",
  surrealdb: "data",
  gitbook: "productivity",
  accuweather: "utility",
  okta: "dev",
  arangodb: "data",
  trino: "data",
  timescaledb: "data",
  moodle: "productivity",
  hasura: "dev",
  pocketbase: "data",
  strapi: "web",
  deepseek: "ai",
  redmine: "productivity",
  codecov: "dev",
  "x-twitter": "web",
  forgejo: "dev",
  // Added 2026-12-21 (niche batch 7)
  producthunt: "web",
  "better-stack": "dev",
  square: "productivity",
  make: "productivity",
  zulip: "productivity",
  "terraform-registry": "dev",
  sonarqube: "dev",
  gemini: "ai",
  "lemon-squeezy": "productivity",
  databricks: "data",
  lastfm: "creative",
  lichess: "creative",
  "pi-hole": "utility",
  opnsense: "dev",
  giphy: "creative",
  "cal-com": "productivity",
  myanimelist: "creative",
  typeform: "productivity",
  "uptime-kuma": "dev",
  mixpanel: "data",
  // Added 2026-12-22 (niche batch 8)
  pixabay: "creative",
  flightaware: "utility",
  koyeb: "dev",
  iconify: "creative",
  wallabag: "productivity",
  "stack-overflow": "dev",
  pypi: "dev",
  pubmed: "web",
  npm: "dev",
  mendeley: "productivity",
  malt: "productivity",
  dropbox: "productivity",
  "docker-hub": "dev",
  airbyte: "data",
  wise: "productivity",
  zenodo: "web",
  // Added 2026-12-22 (niche batch 8, replacements)
  pinboard: "productivity",
  gerrit: "dev",
  audiobookshelf: "creative",
  caddy: "dev",
  // Added 2026-12-22 (niche batch 9)
  codacy: "dev",
  unsplash: "creative",
  mainwp: "web",
  "onlyoffice-docspace": "productivity",
  kibana: "data",
  appsignal: "dev",
  "pagespeed-insights": "web",
  cratedb: "data",
  ghostfolio: "data",
  greptimedb: "data",
  limesurvey: "productivity",
  mastodon: "web",
  "deutsche-bahn": "utility",
  nixos: "dev",
  nextcloud: "productivity",
  porkbun: "dev",
  scaleway: "dev",
  migadu: "productivity",
  orcid: "web",
  // Added 2026-12-22 (niche batch 9, replacement)
  changedetection: "web",
  // Added 2026-12-22 (niche batch 10)
  "antv-chart": "creative",
  vuetify: "dev",
  "chakra-ui": "dev",
  "shadcn-ui": "dev",
  tailscale: "dev",
  "google-tag-manager": "web",
  testrail: "dev",
  hashnode: "web",
  "sumo-logic": "data",
  codemagic: "dev",
  printables: "creative",
  pythonanywhere: "dev",
  roboflow: "ai",
  "srg-ssr": "web",
  favro: "productivity",
  transmission: "utility",
  simplenote: "productivity",
  "nginx-proxy-manager": "dev",
  "inspire-hep": "web",
  hevy: "utility",
  // Added 2026-12-22 (niche batch 11)
  thunderstore: "utility",
  curseforge: "utility",
  grocy: "utility",
  qualys: "dev",
  mikrotik: "dev",
  temporal: "dev",
  siyuan: "productivity",
  teamspeak: "productivity",
  matrix: "productivity",
  mqtt: "dev",
  valorant: "utility",
  scopus: "web",
  duplicati: "utility",
  hostinger: "dev",
  faceit: "utility",
  "google-fonts": "creative",
  tangled: "dev",
  keenetic: "dev",
  // Added 2026-12-22 (niche batch 11, replacement)
  kiwix: "web",
  // Added 2026-12-22 (niche batch 11, replacement)
  openwrt: "dev",
  // Added 2026-12-22 (niche batch 12)
  asana: "productivity",
  posthog: "data",
  railway: "dev",
  leetcode: "dev",
  zoom: "productivity",
  ticktick: "productivity",
  opentofu: "dev",
  phabricator: "dev",
  modrinth: "dev",
  osu: "creative",
  splunk: "data",
  coinmarketcap: "data",
  godaddy: "web",
  kaggle: "ai",
  hackmd: "productivity",
  syncthing: "utility",
  hackerone: "dev",
  devto: "web",
  cloudflare: "web",
  // Added 2026-12-22 (niche batch 12, replacement)
  bandcamp: "creative",
  // Added 2026-12-22 (niche batch 13)
  brandfetch: "creative",
  buffer: "productivity",
  bunny: "web",
  civicrm: "productivity",
  civo: "dev",
  cloudron: "dev",
  dataiku: "data",
  drone: "dev",
  gocd: "dev",
  grav: "web",
  instatus: "dev",
  "invoice-ninja": "productivity",
  languagetool: "productivity",
  "mercado-pago": "productivity",
  nats: "dev",
  personio: "productivity",
  pterodactyl: "dev",
  ravelry: "creative",
  rundeck: "dev",
  simplelocalize: "dev",
  // Added 2026-12-24 (niche batch 14)
  aftership: "productivity",
  airbrake: "dev",
  "apache-druid": "data",
  "buy-me-a-coffee": "creative",
  "campaign-monitor": "productivity",
  "google-ads": "productivity",
  hibob: "productivity",
  intercom: "productivity",
  jsdelivr: "dev",
  "noun-project": "creative",
  opencritic: "utility",
  openverse: "creative",
  penpot: "creative",
  prestashop: "productivity",
  qiita: "dev",
  sefaria: "data",
  "sonatype-nexus": "dev",
  "start-gg": "utility",
  ticketmaster: "utility",
  turso: "data",
  // Added 2026-12-24 (niche batch 15)
  opentelemetry: "dev",
  "pine-script": "dev",
  "protocols-io": "data",
  "facebook-pages": "productivity",
  coze: "ai",
  camunda: "productivity",
  dovetail: "data",
  daisyui: "dev",
  firewalla: "utility",
  eraser: "creative",
  codechef: "dev",
  django: "dev",
  filament: "dev",
  faker: "dev",
  blogger: "productivity",
  untappd: "data",
  semrush: "web",
  checkmarx: "dev",
  freelancer: "productivity",
  "fish-audio": "ai",
  // Added 2026-12-25 (niche batch 16)
  gravatar: "web",
  "google-forms": "productivity",
  "google-classroom": "productivity",
  "google-jules": "dev",
  honeybadger: "dev",
  langflow: "ai",
  livewire: "dev",
  medusa: "data",
  postiz: "productivity",
  rakuten: "data",
  ikea: "utility",
  openstreetmap: "data",
  sketchfab: "creative",
  snowflake: "data",
  squarespace: "data",
  threads: "productivity",
  trakt: "data",
  ultralytics: "ai",
  vueuse: "dev",
  preact: "dev",
  // Added 2026-12-25 (niche batch 17)
  primereact: "dev",
  gsap: "dev",
  activitypub: "productivity",
  etsy: "data",
  "google-tasks": "productivity",
  "google-chat": "productivity",
  stackblitz: "dev",
  viber: "productivity",
  vtex: "data",
  stellar: "data",
  substack: "web",
  tanstack: "dev",
  "bigcommerce-docs": "dev",
  binance: "data",
  salla: "data",
  brex: "data",
  "ui5-web-components": "dev",
  "snapchat-ads": "data",
  ifood: "data",
  buefy: "dev",
  // Added 2026-12-25 (niche batch 18)
  gmail: "productivity",
  "google-drive": "productivity",
  velog: "web",
  telegraph: "productivity",
  "google-sheets": "productivity",
  instagram: "productivity",
  "pinterest-ads": "data",
  "tiktok-ads": "data",
  graphql: "dev",
  bluesky: "productivity",
  "addy-io": "utility",
  fortran: "dev",
  aparat: "web",
  swarm: "data",
  imdb: "data",
  modal: "dev",
  qiskit: "dev",
  frappe: "dev",
  patreon: "data",
  swagger: "dev",
  // Added 2026-12-25 (niche batch 19)
  "meta-ads": "productivity",
  "display-video-360": "productivity",
  "ant-design": "dev",
  "tailwind-css": "dev",
  tidb: "data",
  xendit: "data",
  phonepe: "data",
  svelte: "dev",
  vk: "web",
  kakaotalk: "productivity",
  sympy: "data",
  numpy: "data",
  zig: "dev",
  "apple-podcasts": "data",
  openrouter: "ai",
  drupal: "web",
  "1password": "productivity",
  bilibili: "web",
  scrapy: "web",
  dailymotion: "web",
  // Added 2026-12-26 (niche batch 20)
  tomtom: "utility",
  mui: "dev",
  angular: "dev",
  alchemy: "data",
  "apache-echarts": "data",
  "apache-maven": "dev",
  apifox: "dev",
  atomgit: "dev",
  socket: "dev",
  icloud: "productivity",
  mdn: "dev",
  minio: "data",
  openzeppelin: "dev",
  "radix-ui": "dev",
  retool: "dev",
  ups: "utility",
  vercel: "dev",
  "apache-doris": "data",
  "league-of-legends": "utility",
  teradata: "data",
  // Added 2026-12-26 (niche batch 21)
  "bambu-lab": "creative",
  basecamp: "productivity",
  cardano: "data",
  codeforces: "dev",
  "apache-kafka": "data",
  igdb: "utility",
  line: "productivity",
  looker: "data",
  mantine: "dev",
  polars: "dev",
  solana: "data",
  spinnaker: "dev",
  "starling-bank": "productivity",
  steamdb: "utility",
  storyblok: "web",
  svgo: "web",
  tidal: "creative",
  wakatime: "dev",
  wasabi: "data",
  // Added 2026-12-27 (niche batch 22)
  "apache-flink": "data",
  conan: "dev",
  groupme: "productivity",
  mixcloud: "creative",
  modelscope: "ai",
  pastebin: "dev",
  "stack-exchange": "dev",
  tablecheck: "productivity",
  "app-store": "data",
  unity: "dev",
  mariadb: "data",
  picnic: "utility",
  padlet: "productivity",
  overleaf: "productivity",
  "akamai-cloud": "dev",
  adonisjs: "dev",
  siemens: "dev",
  celery: "dev",
  blazemeter: "dev",
  plurk: "productivity",
};
