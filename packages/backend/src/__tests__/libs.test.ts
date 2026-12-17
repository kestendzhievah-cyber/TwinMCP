/**
 * Tests for Libraries API
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { Hono } from "hono";
import { librariesRouter } from "../app/api/v2/libs";
import { validateLibrarySearchParams } from "@twinmcp/core/schemas";
import { LibraryService, InMemoryLibraryRepository, InMemorySearchService } from "@twinmcp/core/services/library";

// Test app
const app = new Hono().route("/api/v2/libs", librariesRouter);

describe("validateLibrarySearchParams", () => {
  it("validates correct input", () => {
    const result = validateLibrarySearchParams({
      query: "How to use Next.js?",
      libraryName: "Next.js",
      limit: 10,
      offset: 0,
    });
    expect(result.query).toBe("How to use Next.js?");
    expect(result.limit).toBe(10);
  });

  it("uses defaults for optional fields", () => {
    const result = validateLibrarySearchParams({
      query: "test",
      libraryName: "test",
    });
    expect(result.limit).toBe(20);
    expect(result.offset).toBe(0);
  });
});

describe("LibraryService", () => {
  let service: LibraryService;
  let repository: InMemoryLibraryRepository;
  let searchService: InMemorySearchService;

  beforeEach(() => {
    repository = new InMemoryLibraryRepository();
    searchService = new InMemorySearchService();
    service = new LibraryService({ libraryRepository: repository, searchService });

    // Add test data
    repository.addLibrary({
      id: "/vercel/next.js",
      name: "Next.js",
      description: "The React Framework for Production",
      codeSnippets: 150,
      sourceReputation: "high",
      benchmarkScore: 95,
      versions: ["v14.0.0", "v13.5.0"],
      tags: ["react", "framework", "ssr"],
    });
    repository.addLibrary({
      id: "/facebook/react",
      name: "React",
      description: "A JavaScript library for building user interfaces",
      codeSnippets: 200,
      sourceReputation: "high",
      benchmarkScore: 98,
      versions: ["v18.2.0", "v17.0.0"],
      tags: ["react", "ui", "library"],
    });
  });

  it("searches libraries by name and ranks by relevance", async () => {
    const result = await service.search({
      query: "React framework for production",
      libraryName: "Next.js",
      limit: 10,
    });

    expect(result.libraries).toHaveLength(1);
    expect(result.libraries[0].id).toBe("/vercel/next.js");
    expect(result.total).toBe(1);
  });

  it("gets library by ID", async () => {
    const library = await service.getById("/vercel/next.js");
    expect(library).not.toBeNull();
    expect(library?.name).toBe("Next.js");
  });

  it("returns null for non-existent library", async () => {
    const library = await service.getById("/nonexistent/lib");
    expect(library).toBeNull();
  });
});

describe("GET /api/v2/libs/search", () => {
  it("returns libraries matching the query", async () => {
    const res = await app.request("/api/v2/libs/search?query=Next.js%20framework&libraryName=Next.js");
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.data.libraries).toBeDefined();
    expect(Array.isArray(data.data.libraries)).toBe(true);
  });

  it("returns 400 for missing required parameters", async () => {
    const res = await app.request("/api/v2/libs/search");
    expect(res.status).toBe(400);
  });

  it("returns 400 for empty query", async () => {
    const res = await app.request("/api/v2/libs/search?query=&libraryName=Next.js");
    expect(res.status).toBe(400);
  });
});

describe("GET /api/v2/libs/:id", () => {
  it("returns library by ID", async () => {
    const res = await app.request("/api/v2/libs/vercel/next.js");
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.data.id).toBe("/vercel/next.js");
    expect(data.data.name).toBe("Next.js");
  });

  it("returns 404 for non-existent library", async () => {
    const res = await app.request("/api/v2/libs/nonexistent/lib");
    expect(res.status).toBe(404);
  });

  it("returns 400 for invalid library ID format", async () => {
    const res = await app.request("/api/v2/libs/invalid-id");
    expect(res.status).toBe(400);
  });
});

describe("GET /api/v2/libs/:id/versions", () => {
  it("returns versions for a library", async () => {
    const res = await app.request("/api/v2/libs/vercel/next.js/versions");
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.data.libraryId).toBe("/vercel/next.js");
    expect(data.data.versions).toContain("v14.0.0");
  });
});

describe("GET /api/v2/libs", () => {
  it("returns paginated list of libraries", async () => {
    const res = await app.request("/api/v2/libs?limit=10&offset=0");
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.data.libraries).toBeDefined();
    expect(data.data.total).toBeDefined();
  });
});