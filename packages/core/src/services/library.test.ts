/**
 * Tests for core library services
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  LibraryService,
  ContextService,
  InMemoryLibraryRepository,
  InMemorySearchService,
  InMemoryContextRepository,
} from "./library";
import { validateLibrarySearchParams, validateContextParams } from "../schemas";
import { TwinMCPError, ErrorCodes, NotFoundError } from "../errors";
import type { Library, CodeSnippet, InfoSnippet } from "../types";

// Test data
const mockLibraries: Library[] = [
  {
    id: "/vercel/next.js",
    name: "Next.js",
    description: "The React Framework for Production",
    codeSnippets: 150,
    sourceReputation: "high",
    benchmarkScore: 95,
    versions: ["v14.0.0", "v13.5.0"],
    tags: ["react", "framework", "ssr"],
  },
  {
    id: "/facebook/react",
    name: "React",
    description: "A JavaScript library for building user interfaces",
    codeSnippets: 200,
    sourceReputation: "high",
    benchmarkScore: 98,
    versions: ["v18.2.0", "v17.0.0"],
    tags: ["react", "ui", "library"],
  },
  {
    id: "/tailwindlabs/tailwindcss",
    name: "Tailwind CSS",
    description: "A utility-first CSS framework",
    codeSnippets: 80,
    sourceReputation: "medium",
    benchmarkScore: 85,
    versions: ["v3.4.0"],
    tags: ["css", "framework", "utility"],
  },
];

const mockCodeSnippets: CodeSnippet[] = [
  {
    id: "snip-1",
    title: "Next.js App Router Setup",
    description: "Basic app router configuration",
    code: 'export default function Page() { return <h1>Hello</h1> }',
    language: "tsx",
    libraryId: "/vercel/next.js",
    version: "v14.0.0",
    tags: ["app-router", "setup"],
  },
  {
    id: "snip-2",
    title: "React useState Hook",
    description: "Basic state management",
    code: "const [count, setCount] = useState(0);",
    language: "tsx",
    libraryId: "/facebook/react",
    version: "v18.2.0",
    tags: ["hooks", "state"],
  },
];

const mockInfoSnippets: InfoSnippet[] = [
  {
    id: "info-1",
    title: "Next.js 14 Migration Guide",
    content: "Migrating from Pages Router to App Router...",
    libraryId: "/vercel/next.js",
    version: "v14.0.0",
    category: "migration",
  },
];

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

  it("rejects empty query", () => {
    expect(() =>
      validateLibrarySearchParams({
        query: "",
        libraryName: "test",
      })
    ).toThrow();
  });
});

describe("validateContextParams", () => {
  it("validates correct input", () => {
    const result = validateContextParams({
      query: "How to use useState?",
      libraryId: "/facebook/react",
      type: "json",
      limit: 10,
    });
    expect(result.libraryId).toBe("/facebook/react");
    expect(result.type).toBe("json");
  });

  it("rejects invalid library ID format", () => {
    expect(() =>
      validateContextParams({
        query: "test",
        libraryId: "invalid-id",
      })
    ).toThrow();
  });
});

describe("LibraryService", () => {
  let service: LibraryService;
  let repository: InMemoryLibraryRepository;
  let searchService: InMemorySearchService;

  beforeEach(() => {
    repository = new InMemoryLibraryRepository(mockLibraries);
    searchService = new InMemorySearchService();
    service = new LibraryService({ libraryRepository: repository, searchService });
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

  it("returns empty results for non-matching query", async () => {
    const result = await service.search({
      query: "vue framework",
      libraryName: "Vue.js",
      limit: 10,
    });

    expect(result.libraries).toHaveLength(0);
    expect(result.total).toBe(0);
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

  it("throws on invalid library ID format", async () => {
    await expect(service.getById("invalid-id")).rejects.toThrow(TwinMCPError);
  });

  it("gets versions for library", async () => {
    const versions = await service.getVersions("/vercel/next.js");
    expect(versions).toContain("v14.0.0");
    expect(versions).toContain("v13.5.0");
  });
});

describe("ContextService", () => {
  let service: ContextService;
  let contextRepo: InMemoryContextRepository;
  let searchService: InMemorySearchService;

  beforeEach(() => {
    contextRepo = new InMemoryContextRepository(mockLibraries);
    contextRepo.addCodeSnippets("/vercel/next.js", "v14.0.0", mockCodeSnippets);
    contextRepo.addInfoSnippets("/vercel/next.js", "v14.0.0", mockInfoSnippets);
    searchService = new InMemorySearchService();
    service = new ContextService({ contextRepository: contextRepo, searchService });
  });

  it("retrieves context for a library", async () => {
    const result = await service.getContext({
      query: "app router setup",
      libraryId: "/vercel/next.js",
      limit: 5,
    });

    expect(result.codeSnippets).toHaveLength(1);
    expect(result.codeSnippets[0].title).toBe("Next.js App Router Setup");
    expect(result.infoSnippets).toHaveLength(1);
  });

  it("throws NotFoundError for non-existent library", async () => {
    await expect(
      service.getContext({
        query: "test",
        libraryId: "/nonexistent/lib",
      })
    ).rejects.toThrow(NotFoundError);
  });

  it("ranks snippets by relevance", async () => {
    // Add more snippets to test ranking
    contextRepo.addCodeSnippets("/facebook/react", "v18.2.0", [
      ...mockCodeSnippets,
      {
        id: "snip-3",
        title: "React useEffect Hook",
        description: "Side effects in components",
        code: "useEffect(() => {}, []);",
        language: "tsx",
        libraryId: "/facebook/react",
        version: "v18.2.0",
        tags: ["hooks", "effects"],
      },
    ]);

    const result = await service.getContext({
      query: "state management",
      libraryId: "/facebook/react",
      limit: 2,
    });

    // useState should rank higher for "state management" query
    expect(result.codeSnippets[0].title).toBe("React useState Hook");
  });
});

describe("InMemorySearchService", () => {
  let searchService: InMemorySearchService;

  beforeEach(() => {
    searchService = new InMemorySearchService();
  });

  it("ranks exact name matches highest", async () => {
    const ranked = await searchService.rankLibraries("Next.js", mockLibraries);
    expect(ranked[0].id).toBe("/vercel/next.js");
  });

  it("boosts high reputation libraries", async () => {
    const ranked = await searchService.rankLibraries("framework", mockLibraries);
    // Next.js and React both have high reputation, but Next.js has more code snippets
    expect(ranked[0].sourceReputation).toBe("high");
  });
});