/**
 * Context API Routes
 * GET /api/v2/context - Get documentation context for a library
 */

import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { getAuthContext } from "../../../middleware/auth";
import { contextRateLimit } from "../../../middleware/rate-limit";
import { asyncHandler, ApiError } from "../../../middleware/error-handler";
import { ContextService, InMemoryContextRepository, InMemorySearchService } from "@twinmcp/core/services/library";
import { validateContextParams, ContextParamsSchema } from "@twinmcp/core/schemas";
import type { ContextParams } from "@twinmcp/core/types";

// Initialize services
const contextRepository = new InMemoryContextRepository();
const searchService = new InMemorySearchService();
const contextService = new ContextService({ contextRepository, searchService });

// Add sample data
const sampleLibraries = [
  {
    id: "/vercel/next.js",
    name: "Next.js",
    description: "The React Framework for Production",
    codeSnippets: 150,
    sourceReputation: "high" as const,
    benchmarkScore: 95,
    versions: ["v14.0.0", "v13.5.0"],
    tags: ["react", "framework", "ssr", "fullstack"],
  },
  {
    id: "/facebook/react",
    name: "React",
    description: "A JavaScript library for building user interfaces",
    codeSnippets: 200,
    sourceReputation: "high" as const,
    benchmarkScore: 98,
    versions: ["v18.2.0", "v17.0.0"],
    tags: ["react", "ui", "library", "frontend"],
  },
];

for (const lib of sampleLibraries) {
  contextRepository.addLibrary(lib);
}

// Sample code snippets
contextRepository.addCodeSnippets("/vercel/next.js", "v14.0.0", [
  {
    id: "snip-next-1",
    title: "Next.js App Router Basic Page",
    description: "Basic page component in App Router",
    code: 'export default function Page() {\n  return <h1>Hello, Next.js!</h1>;\n}',
    language: "tsx",
    libraryId: "/vercel/next.js",
    version: "v14.0.0",
    tags: ["app-router", "page", "basic"],
  },
  {
    id: "snip-next-2",
    title: "Next.js Server Component with Data Fetching",
    description: "Fetching data in a Server Component",
    code: 'async function getData() {\n  const res = await fetch("https://api.example.com/data");\n  return res.json();\n}\n\nexport default async function Page() {\n  const data = await getData();\n  return <main>{data.title}</main>;\n}',
    language: "tsx",
    libraryId: "/vercel/next.js",
    version: "v14.0.0",
    tags: ["app-router", "server-component", "data-fetching"],
  },
  {
    id: "snip-next-3",
    title: "Next.js Dynamic Route",
    description: "Dynamic route with params",
    code: 'export async function generateStaticParams() {\n  return [{ slug: "post-1" }, { slug: "post-2" }];\n}\n\nexport default function Page({ params }: { params: { slug: string } }) {\n  return <h1>{params.slug}</h1>;\n}',
    language: "tsx",
    libraryId: "/vercel/next.js",
    version: "v14.0.0",
    tags: ["app-router", "dynamic-route", "params"],
  },
]);

contextRepository.addCodeSnippets("/facebook/react", "v18.2.0", [
  {
    id: "snip-react-1",
    title: "React useState Hook",
    description: "Basic state management with useState",
    code: "import { useState } from 'react';\n\nfunction Counter() {\n  const [count, setCount] = useState(0);\n  return (\n    <button onClick={() => setCount(count + 1)}>\n      Count: {count}\n    </button>\n  );\n}",
    language: "tsx",
    libraryId: "/facebook/react",
    version: "v18.2.0",
    tags: ["hooks", "state", "useState"],
  },
  {
    id: "snip-react-2",
    title: "React useEffect Hook",
    description: "Side effects with useEffect",
    code: "import { useEffect, useState } from 'react';\n\nfunction UserProfile({ userId }: { userId: string }) {\n  const [user, setUser] = useState(null);\n\n  useEffect(() => {\n    fetch(`/api/users/${userId}`)\n      .then(res => res.json())\n      .then(data => setUser(data));\n  }, [userId]);\n\n  return user ? <div>{user.name}</div> : <div>Loading...</div>;\n}",
    language: "tsx",
    libraryId: "/facebook/react",
    version: "v18.2.0",
    tags: ["hooks", "effects", "useEffect", "data-fetching"],
  },
]);

// Sample info snippets
contextRepository.addInfoSnippets("/vercel/next.js", "v14.0.0", [
  {
    id: "info-next-1",
    title: "Next.js 14 App Router Migration",
    content: "The App Router is a new paradigm for building Next.js applications. Key changes include: Server Components by default, nested layouts, streaming, and more. Migration from Pages Router involves restructuring your file system and updating data fetching patterns.",
    libraryId: "/vercel/next.js",
    version: "v14.0.0",
    category: "migration",
  },
  {
    id: "info-next-2",
    title: "Next.js Server Actions",
    content: "Server Actions allow you to define server-side functions that can be called directly from Client Components. They are defined with 'use server' directive and provide a secure way to mutate data without creating API routes.",
    libraryId: "/vercel/next.js",
    version: "v14.0.0",
    category: "features",
  },
]);

const contextRouter = new Hono();

const contextQuerySchema = z.object({
  query: z.string().min(1).max(1000).describe("The question or task to find relevant documentation for"),
  libraryId: z.string().regex(/^\/[a-z0-9-]+\/[a-z0-9.-]+$/i, "Invalid library ID format"),
  type: z.enum(["json", "txt"]).default("json"),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  version: z.string().optional(),
});

/**
 * GET /api/v2/context
 * Get documentation context for a library
 */
contextRouter.get(
  "/",
  contextRateLimit,
  zValidator("query", contextQuerySchema),
  asyncHandler(async (c) => {
    const params = c.req.valid("query") as ContextParams;
    const validated = validateContextParams(params);

    const result = await contextService.getContext(validated);

    if (validated.type === "txt") {
      // Format as plain text
      const textParts = [
        `Query: ${validated.query}`,
        `Library: ${validated.libraryId}`,
        "",
        "=== CODE SNIPPETS ===",
        ...result.codeSnippets.map((s) => `--- ${s.title} ---\n${s.code}\n`),
        "",
        "=== INFO SNIPPETS ===",
        ...result.infoSnippets.map((s) => `--- ${s.title} ---\n${s.content}\n`),
      ];
      return c.text(textParts.join("\n"));
    }

    return c.json({
      data: result,
      meta: {
        requestId: c.get("requestId"),
      },
    });
  })
);

/**
 * POST /api/v2/context
 * Get documentation context (POST for larger queries)
 */
contextRouter.post(
  "/",
  contextRateLimit,
  zValidator("json", contextQuerySchema),
  asyncHandler(async (c) => {
    const params = c.req.valid("json") as ContextParams;
    const validated = validateContextParams(params);

    const result = await contextService.getContext(validated);

    if (validated.type === "txt") {
      const textParts = [
        `Query: ${validated.query}`,
        `Library: ${validated.libraryId}`,
        "",
        "=== CODE SNIPPETS ===",
        ...result.codeSnippets.map((s) => `--- ${s.title} ---\n${s.code}\n`),
        "",
        "=== INFO SNIPPETS ===",
        ...result.infoSnippets.map((s) => `--- ${s.title} ---\n${s.content}\n`),
      ];
      return c.text(textParts.join("\n"));
    }

    return c.json({
      data: result,
      meta: {
        requestId: c.get("requestId"),
      },
    });
  })
);

export { contextRouter };