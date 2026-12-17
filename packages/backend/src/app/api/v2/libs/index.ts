/**
 * Libraries API Routes
 * GET /api/v2/libs/search - Search for libraries
 * GET /api/v2/libs/:id - Get library by ID
 * GET /api/v2/libs/:id/versions - Get library versions
 */

import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { getAuthContext, requirePermission } from "../../../middleware/auth";
import { searchRateLimit } from "../../../middleware/rate-limit";
import { asyncHandler, ApiError } from "../../../middleware/error-handler";
import { LibraryService, InMemoryLibraryRepository, InMemorySearchService } from "@twinmcp/core/services/library";
import { validateLibrarySearchParams, LibrarySearchParamsSchema } from "@twinmcp/core/schemas";
import type { LibrarySearchParams } from "@twinmcp/core/types";

// Initialize services (in production, these would use real database repositories)
const libraryRepository = new InMemoryLibraryRepository();
const searchService = new InMemorySearchService();
const libraryService = new LibraryService({ libraryRepository, searchService });

// Add some sample data for development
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
  {
    id: "/tailwindlabs/tailwindcss",
    name: "Tailwind CSS",
    description: "A utility-first CSS framework",
    codeSnippets: 80,
    sourceReputation: "medium" as const,
    benchmarkScore: 85,
    versions: ["v3.4.0"],
    tags: ["css", "framework", "utility", "styling"],
  },
  {
    id: "/prisma/prisma",
    name: "Prisma",
    description: "Next-generation ORM for Node.js and TypeScript",
    codeSnippets: 120,
    sourceReputation: "high" as const,
    benchmarkScore: 92,
    versions: ["v5.0.0", "v4.16.0"],
    tags: ["orm", "database", "typescript", "nodejs"],
  },
  {
    id: "/trpc/trpc",
    name: "tRPC",
    description: "End-to-end typesafe APIs made easy",
    codeSnippets: 60,
    sourceReputation: "high" as const,
    benchmarkScore: 90,
    versions: ["v10.0.0", "v9.0.0"],
    tags: ["api", "typescript", "rpc", "typesafe"],
  },
];

for (const lib of sampleLibraries) {
  libraryRepository.addLibrary(lib);
}

const libsRouter = new Hono();

// Validation schemas
const searchQuerySchema = z.object({
  query: z.string().min(1).max(500).describe("Search query for relevance ranking"),
  libraryName: z.string().min(1).max(100).describe("Library name to search for"),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

const libraryIdParam = z.object({
  id: z.string().regex(/^\/[a-z0-9-]+\/[a-z0-9.-]+$/i, "Invalid library ID format"),
});

/**
 * GET /api/v2/libs/search
 * Search for libraries matching the given query
 */
libsRouter.get(
  "/search",
  searchRateLimit,
  zValidator("query", searchQuerySchema),
  asyncHandler(async (c) => {
    const params = c.req.valid("query") as LibrarySearchParams;
    const validated = validateLibrarySearchParams(params);

    const result = await libraryService.search(validated);

    return c.json({
      data: {
        libraries: result.libraries,
        total: result.total,
        page: result.page,
        limit: result.limit,
        hasMore: result.hasMore,
      },
      meta: {
        requestId: c.get("requestId"),
      },
    });
  })
);

/**
 * GET /api/v2/libs/:id
 * Get library by ID
 */
libsRouter.get(
  "/:id",
  zValidator("param", libraryIdParam),
  asyncHandler(async (c) => {
    const { id } = c.req.valid("param");
    const library = await libraryService.getById(id);

    if (!library) {
      throw ApiError.notFound("Library", id);
    }

    return c.json({
      data: library,
      meta: {
        requestId: c.get("requestId"),
      },
    });
  })
);

/**
 * GET /api/v2/libs/:id/versions
 * Get available versions for a library
 */
libsRouter.get(
  "/:id/versions",
  zValidator("param", libraryIdParam),
  asyncHandler(async (c) => {
    const { id } = c.req.valid("param");
    const library = await libraryService.getById(id);

    if (!library) {
      throw ApiError.notFound("Library", id);
    }

    const versions = await libraryService.getVersions(id);

    return c.json({
      data: { libraryId: id, versions },
      meta: {
        requestId: c.get("requestId"),
      },
    });
  })
);

/**
 * GET /api/v2/libs
 * List all libraries with pagination
 */
libsRouter.get(
  "/",
  zValidator("query", z.object({
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).default(0),
  })),
  asyncHandler(async (c) => {
    const { limit, offset } = c.req.valid("query");
    const result = await libraryRepository.getAll(limit, offset);

    return c.json({
      data: {
        libraries: result.libraries,
        total: result.total,
        page: Math.floor(offset / limit) + 1,
        limit,
        hasMore: offset + limit < result.total,
      },
      meta: {
        requestId: c.get("requestId"),
      },
    });
  })
);

export { libsRouter as librariesRouter };