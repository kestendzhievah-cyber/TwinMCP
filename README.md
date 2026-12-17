# TwinMCP

> **TwinMCP** - Documentation tools and SDKs for AI-assisted development

A monorepo containing the TwinMCP ecosystem: a backend API, MCP server, TypeScript SDK, CLI, and AI SDK integrations.

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        @twinmcp/core                            │
│  (Types, Zod schemas, errors, auth, pure business logic)       │
└──────────────────────────┬──────────────────────────────────────┘
                           │
           ┌───────────────┼───────────────┐
           ▼               ▼               ▼
    ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
    │ @twinmcp/   │ │ @twinmcp/   │ │ @twinmcp/   │
    │ backend     │ │ mcp         │ │ sdk         │
    │ (REST API)  │ │ (MCP Server)│ │ (TS Client) │
    │             │ │             │ │             │
    │ - Hono      │ │ - stdio     │ │ - HttpClient│
    │ - Prisma    │ │ - HTTP      │ │ - TwinMCP   │
    │ - Redis     │ │ - Tools     │ │   class     │
    └──────┬──────┘ └──────┬──────┘ └──────┬──────┘
           │               │               │
           └───────────────┼───────────────┘
                           ▼
                  ┌─────────────────┐
                  │  PostgreSQL +   │
                  │  Redis          │
                  └─────────────────┘
```

### Packages

| Package | Description | Role |
|---------|-------------|------|
| `@twinmcp/core` | Shared types, schemas, errors, auth, services | **Foundation** - Single source of truth |
| `@twinmcp/backend` | REST API (Hono + Prisma + Redis) | **Backend** - Core API server |
| `@twinmcp/mcp` | MCP Server (stdio + HTTP) | **Transport** - MCP protocol adapter |
| `@twinmcp/sdk` | TypeScript SDK | **Client** - Type-safe API client |
| `@twinmcp/cli` | Command-line interface | **CLI** - Developer tooling |
| `@twinmcp/tools-ai-sdk` | Vercel AI SDK integration | **AI** - Agent tools |
| `@twinmcp/reddit-drafts` | Reddit MCP Server | **Specialized** - Community tool |

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- pnpm 9+
- PostgreSQL 16+ with pgvector extension
- Redis 7+

### Local Development

```bash
# Clone and install
git clone https://github.com/kestendzhievah-cyber/TwinMCP.git
cd TwinMCP
pnpm install

# Start infrastructure
docker-compose up -d

# Setup backend
cd packages/backend
cp .env.example .env
# Edit .env with your configuration
pnpm db:generate
pnpm db:push
pnpm db:seed

# Start development servers
pnpm dev:backend    # Backend API on http://localhost:3000
pnpm dev:core       # Core package watch mode
```

### Using the SDK

```bash
# Install in your project
pnpm add @twinmcp/sdk
```

```typescript
import { TwinMCP } from "@twinmcp/sdk";

const twinmcp = new TwinMCP({ apiKey: "ctx7sk_..." });

// Search for libraries
const libraries = await twinmcp.searchLibrary(
  "How to set up authentication?",
  "Next.js"
);

// Get documentation context
const context = await twinmcp.getContext(
  "How to use useState hook?",
  "/facebook/react"
);
```

### Using the CLI

```bash
# Install globally
pnpm add -g @twinmcp/cli

# Or use via npx
npx twinmcp --help
```

## 📦 Package Details

### @twinmcp/core

The foundation package containing:

- **Types**: `Library`, `ContextResult`, `AuthContext`, `TwinMCPConfig`, etc.
- **Schemas**: Zod validation schemas for all API inputs/outputs
- **Errors**: Standardized error classes (`TwinMCPError`, `AuthenticationError`, `RateLimitError`, etc.)
- **Auth**: API key generation, validation, JWT tokens, rate limiting
- **Services**: Pure business logic (`LibraryService`, `ContextService`) with in-memory implementations for testing
- **HTTP Client**: Shared `HttpClient` with retry, caching, rate limit handling

```typescript
import {
  TwinMCPError,
  ErrorCodes,
  validateLibrarySearchParams,
  LibraryService,
  InMemoryLibraryRepository,
  HttpClient,
  createHttpClient,
} from "@twinmcp/core";
```

### @twinmcp/backend

Production-ready REST API built with:

- **Hono** - Fast, lightweight web framework
- **Prisma** - Type-safe database ORM
- **Redis** - Caching, rate limiting, BullMQ queues
- **Zod** - Request validation
- **JWT** - Token-based authentication

#### API Endpoints

```
GET  /health                    - Health check
GET  /api/v2/libs/search        - Search libraries
GET  /api/v2/libs/:id           - Get library by ID
GET  /api/v2/libs/:id/versions  - Get library versions
GET  /api/v2/libs               - List all libraries
GET  /api/v2/context            - Get documentation context
POST /api/v2/context            - Get context (POST for large queries)
GET  /api/v2/auth/me            - Current user info
POST /api/v2/auth/api-keys      - Create API key
GET  /api/v2/auth/api-keys      - List API keys
DELETE /api/v2/auth/api-keys/:id - Revoke API key
GET  /api/v2/admin/users        - List users (admin)
GET  /api/v2/admin/stats        - System stats (admin)
GET  /api/v2/admin/usage        - Usage analytics (admin)
```

#### Rate Limits

| Tier | Requests/hour |
|------|---------------|
| Free | 100 |
| Pro | 1,000 |
| Enterprise | 10,000 |

### @twinmcp/mcp

MCP (Model Context Protocol) server that exposes TwinMCP functionality to AI assistants.

#### Transports

- **stdio** - For local MCP clients (Claude Desktop, Cursor, etc.)
- **HTTP** - For remote MCP clients

#### Tools

1. `resolve-library-id` - Search for library IDs
2. `query-docs` - Get documentation context

```bash
# Run via stdio (for MCP clients)
npx @twinmcp/mcp

# Run via HTTP
npx @twinmcp/mcp --transport http --port 3000
```

### @twinmcp/sdk

Type-safe TypeScript client for the TwinMCP API.

```typescript
import { TwinMCP, createTwinMCP } from "@twinmcp/sdk";

// Simple usage
const twinmcp = createTwinMCP(); // Reads TWINMCP_API_KEY from env

// Or with config
const twinmcp = new TwinMCP({
  apiKey: "ctx7sk_...",
  baseUrl: "https://twinmcp.fr/api",
  timeout: 30000,
  retry: { maxRetries: 5, baseDelayMs: 50 },
});

// Search libraries
const result = await twinmcp.searchLibrary(
  "How to use Server Components?",
  "Next.js"
);

// Get documentation
const context = await twinmcp.getContext(
  "How to use useState?",
  "/facebook/react"
);

// Advanced: access HTTP client directly
const httpClient = twinmcp.getHttpClient();
```

### @twinmcp/cli

Command-line interface for TwinMCP.

```bash
# Authentication
twinmcp auth login
twinmcp auth logout
twinmcp auth status

# MCP Server management
twinmcp mcp start
twinmcp mcp stop
twinmcp mcp status

# Skills
twinmcp skills install <skill>
twinmcp skills list

# Documentation
twinmcp docs search "React hooks"
twinmcp docs get "/facebook/react" "useState"
```

### @twinmcp/tools-ai-sdk

Integration with Vercel AI SDK for building AI agents.

```typescript
import { twinmcpTools } from "@twinmcp/tools-ai-sdk";
import { generateText } from "ai";

const result = await generateText({
  model: yourModel,
  tools: twinmcpTools,
  prompt: "How do I use React Server Components in Next.js 14?",
});
```

## 🔧 Configuration

### Environment Variables

#### Backend

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `JWT_SECRET` | JWT signing secret (32+ chars) | Required |
| `AUTH_ENABLED` | Enable authentication | `true` |
| `RATE_LIMIT_ENABLED` | Enable rate limiting | `true` |
| `OPENAI_API_KEY` | OpenAI API key for embeddings | Optional |
| `LOG_LEVEL` | Log level | `info` |

#### MCP Server

| Variable | Description | Default |
|----------|-------------|---------|
| `TWINMCP_API_KEY` | API key for backend | Optional |
| `TWINMCP_API_URL` | Backend API URL | `https://twinmcp.fr/api` |
| `RESOURCE_URL` | OAuth resource URL | `https://twinmcp.fr` |
| `AUTH_SERVER_URL` | OAuth auth server | `https://twinmcp.fr` |

## 🧪 Testing

```bash
# Run all tests
pnpm test

# Run specific package tests
pnpm test:core
pnpm test:backend
pnpm test:sdk
pnpm test:cli

# With coverage
pnpm test:backend --coverage
```

## 📦 Building

```bash
# Build all packages
pnpm build

# Build specific package
pnpm build:core
pnpm build:backend
pnpm build:sdk
pnpm build:mcp
pnpm build:cli
pnpm build:ai-sdk
```

## 🚢 Deployment

### Backend (Docker)

```bash
# Build image
docker build -t twinmcp-backend -f packages/backend/Dockerfile .

# Run with docker-compose
docker-compose up -d
```

### MCP Server

```bash
# Build
pnpm build:mcp

# Run as MCP server
node packages/mcp/dist/index.js --transport http --port 3000
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a PR

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

## 🔗 Links

- **Website**: https://twinmcp.fr
- **Documentation**: https://twinmcp.fr/docs
- **GitHub**: https://github.com/kestendzhievah-cyber/TwinMCP
- **Issues**: https://github.com/kestendzhievah-cyber/TwinMCP/issues