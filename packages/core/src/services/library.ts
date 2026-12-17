/**
 * Core library search and management service
 * Pure business logic - no HTTP, no MCP, no framework dependencies
 */

import type {
  Library,
  LibrarySearchParams,
  LibrarySearchResult,
  ILibraryService,
  ContextParams,
  ContextResult,
  IContextService,
  CodeSnippet,
  InfoSnippet,
} from "../types";
import { TwinMCPError, ErrorCodes, NotFoundError } from "../errors";
import { validateLibrarySearchParams, validateContextParams } from "../schemas";

/**
 * Service dependencies interface - allows easy testing and different implementations
 */
export interface LibraryServiceDeps {
  /** Database/client for library metadata */
  libraryRepository: ILibraryRepository;
  /** Search/embedding service for relevance ranking */
  searchService: ISearchService;
  /** Cache service for performance */
  cache?: ICacheService;
}

/**
 * Repository interface for library data access
 */
export interface ILibraryRepository {
  findByName(name: string): Promise<Library | null>;
  searchByName(query: string, limit: number): Promise<Library[]>;
  findById(id: string): Promise<Library | null>;
  getVersions(libraryId: string): Promise<string[]>;
  getAll(limit: number, offset: number): Promise<{ libraries: Library[]; total: number }>;
}

/**
 * Search service interface for relevance ranking
 */
export interface ISearchService {
  rankLibraries(query: string, libraries: Library[]): Promise<Library[]>;
  rankSnippets(query: string, snippets: (CodeSnippet | InfoSnippet)[]): Promise<(CodeSnippet | InfoSnippet)[]>;
}

/**
 * Cache service interface
 */
export interface ICacheService {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  delete(key: string): Promise<void>;
}

/**
 * Default in-memory implementations for testing/development
 */
export class InMemoryLibraryRepository implements ILibraryRepository {
  private libraries: Map<string, Library> = new Map();

  constructor(initialLibraries?: Library[]) {
    if (initialLibraries) {
      for (const lib of initialLibraries) {
        this.libraries.set(lib.id, lib);
      }
    }
  }

  async findByName(name: string): Promise<Library | null> {
    for (const lib of this.libraries.values()) {
      if (lib.name.toLowerCase() === name.toLowerCase()) {
        return lib;
      }
    }
    return null;
  }

  async searchByName(query: string, limit: number): Promise<Library[]> {
    const results: Library[] = [];
    const lowerQuery = query.toLowerCase();

    for (const lib of this.libraries.values()) {
      if (
        lib.name.toLowerCase().includes(lowerQuery) ||
        lib.description.toLowerCase().includes(lowerQuery) ||
        lib.tags?.some((tag: string) => tag.toLowerCase().includes(lowerQuery))
      ) {
        results.push(lib);
      }
    }

    return results.slice(0, limit);
  }

  async findById(id: string): Promise<Library | null> {
    return this.libraries.get(id) ?? null;
  }

  async getVersions(libraryId: string): Promise<string[]> {
    const lib = this.libraries.get(libraryId);
    return lib?.versions ?? [];
  }

  async getAll(limit: number, offset: number): Promise<{ libraries: Library[]; total: number }> {
    const all = Array.from(this.libraries.values());
    return {
      libraries: all.slice(offset, offset + limit),
      total: all.length,
    };
  }

  // Test helper
  addLibrary(library: Library): void {
    this.libraries.set(library.id, library);
  }
}

export class InMemorySearchService implements ISearchService {
  async rankLibraries(query: string, libraries: Library[]): Promise<Library[]> {
    const lowerQuery = query.toLowerCase();

    return libraries
      .map((lib) => ({
        library: lib,
        score: this.calculateRelevanceScore(lowerQuery, lib),
      }))
      .sort((a, b) => b.score - a.score)
      .map(({ library }) => library);
  }

  async rankSnippets(query: string, snippets: (CodeSnippet | InfoSnippet)[]): Promise<(CodeSnippet | InfoSnippet)[]> {
    const lowerQuery = query.toLowerCase();

    return snippets
      .map((snippet) => ({
        snippet,
        score: this.calculateSnippetRelevance(lowerQuery, snippet),
      }))
      .sort((a, b) => b.score - a.score)
      .map(({ snippet }) => snippet);
  }

  private calculateRelevanceScore(query: string, lib: Library): number {
    let score = 0;

    // Exact name match
    if (lib.name.toLowerCase() === query) score += 100;
    // Name starts with query
    else if (lib.name.toLowerCase().startsWith(query)) score += 50;
    // Name contains query
    else if (lib.name.toLowerCase().includes(query)) score += 25;

    // Description match
    if (lib.description.toLowerCase().includes(query)) score += 10;

    // Tag matches
    if (lib.tags) {
      for (const tag of lib.tags) {
        if (tag.toLowerCase().includes(query)) score += 15;
      }
    }

    // Boost by reputation and benchmark
    const reputationBoost: Record<string, number> = { high: 20, medium: 10, low: 5, unknown: 0 };
    score += reputationBoost[lib.sourceReputation] ?? 0;
    score += reputationBoost;

    const benchmarkBoost = Math.floor(lib.benchmarkScore / 10);
    score += benchmarkBoost;

    // Boost by code snippet count (more docs = better)
    score += Math.min(lib.codeSnippets, 50);

    return score;
  }

  private calculateSnippetRelevance(query: string, snippet: CodeSnippet | InfoSnippet): number {
    let score = 0;
    const searchableText = [
      snippet.title,
      snippet.description ?? "",
      "content" in snippet ? snippet.content : snippet.code,
      ...(snippet.tags ?? []),
    ].join(" ").toLowerCase();

    // Count occurrences
    const occurrences = (searchableText.match(new RegExp(query, "g")) ?? []).length;
    score += occurrences * 10;

    // Title match bonus
    if (snippet.title.toLowerCase().includes(query)) score += 20;

    // Existing score (from vector search, etc.)
    if (snippet.score) score += snippet.score;

    return score;
  }
}

/**
 * Main Library Service - Pure Business Logic
 */
export class LibraryService implements ILibraryService {
  private repository: ILibraryRepository;
  private searchService: ISearchService;
  private cache?: ICacheService;

  constructor(deps: LibraryServiceDeps) {
    this.repository = deps.libraryRepository;
    this.searchService = deps.searchService;
    this.cache = deps.cache;
  }

  async search(params: LibrarySearchParams): Promise<LibrarySearchResult> {
    // Validate input
    const validated = validateLibrarySearchParams(params);

    // Check cache first
    const cacheKey = `search:${validated.libraryName}:${validated.query}:${validated.limit}:${validated.offset}`;
    if (this.cache) {
      const cached = await this.cache.get<LibrarySearchResult>(cacheKey);
      if (cached) return cached;
    }

    // Search by name
    const libraries = await this.repository.searchByName(validated.libraryName, validated.limit + validated.offset);

    // Rank by relevance to query
    const ranked = await this.searchService.rankLibraries(validated.query, libraries);

    // Apply pagination
    const paginated = ranked.slice(validated.offset, validated.offset + validated.limit);

    const result: LibrarySearchResult = {
      libraries: paginated,
      total: ranked.length,
      page: Math.floor(validated.offset / validated.limit) + 1,
      limit: validated.limit,
      hasMore: validated.offset + validated.limit < ranked.length,
    };

    // Cache result
    if (this.cache) {
      await this.cache.set(cacheKey, result, 300); // 5 min TTL
    }

    return result;
  }

  async getById(id: string): Promise<Library | null> {
    // Validate library ID format
    if (!id.startsWith("/")) {
      throw new TwinMCPError({
        code: ErrorCodes.INVALID_LIBRARY_ID,
        message: "Library ID must start with '/'",
        statusCode: 400,
      });
    }

    // Check cache
    const cacheKey = `library:${id}`;
    if (this.cache) {
      const cached = await this.cache.get<Library>(cacheKey);
      if (cached) return cached;
    }

    const library = await this.repository.findById(id);

    if (library && this.cache) {
      await this.cache.set(cacheKey, library, 600); // 10 min TTL
    }

    return library;
  }

  async getVersions(libraryId: string): Promise<string[]> {
    return this.repository.getVersions(libraryId);
  }
}

/**
 * Context Service - Pure Business Logic for Documentation Retrieval
 */
export class ContextService implements IContextService {
  private contextRepository: IContextRepository;
  private searchService: ISearchService;
  private cache?: ICacheService;

  constructor(deps: {
    contextRepository: IContextRepository;
    searchService: ISearchService;
    cache?: ICacheService;
  }) {
    this.contextRepository = deps.contextRepository;
    this.searchService = deps.searchService;
    this.cache = deps.cache;
  }

  async getContext(params: ContextParams): Promise<ContextResult> {
    const validated = validateContextParams(params);

    // Verify library exists
    const library = await this.contextRepository.getLibrary(validated.libraryId);
    if (!library) {
      throw NotFoundError.library(validated.libraryId);
    }

    // Check cache
    const cacheKey = `context:${validated.libraryId}:${validated.query}:${validated.limit}:${validated.version ?? "latest"}`;
    if (this.cache) {
      const cached = await this.cache.get<ContextResult>(cacheKey);
      if (cached) return cached;
    }

    // Fetch snippets
    const [codeSnippets, infoSnippets] = await Promise.all([
      this.contextRepository.getCodeSnippets(validated.libraryId, validated.version, validated.limit * 2),
      this.contextRepository.getInfoSnippets(validated.libraryId, validated.version, validated.limit * 2),
    ]);

    // Rank by relevance
    const [rankedCode, rankedInfo] = await Promise.all([
      this.searchService.rankSnippets(validated.query, codeSnippets),
      this.searchService.rankSnippets(validated.query, infoSnippets),
    ]);

    // Apply limit
    const result: ContextResult = {
      codeSnippets: rankedCode.slice(0, validated.limit),
      infoSnippets: rankedInfo.slice(0, validated.limit),
      libraryId: validated.libraryId,
      query: validated.query,
    };

    // Cache result
    if (this.cache) {
      await this.cache.set(cacheKey, result, 300);
    }

    return result;
  }
}

/**
 * Repository interface for context/documentation data
 */
export interface IContextRepository {
  getLibrary(libraryId: string): Promise<Library | null>;
  getCodeSnippets(libraryId: string, version: string | undefined, limit: number): Promise<CodeSnippet[]>;
  getInfoSnippets(libraryId: string, version: string | undefined, limit: number): Promise<InfoSnippet[]>;
}

/**
 * In-memory context repository for testing
 */
export class InMemoryContextRepository implements IContextRepository {
  private libraries: Map<string, Library> = new Map();
  private codeSnippets: Map<string, CodeSnippet[]> = new Map();
  private infoSnippets: Map<string, InfoSnippet[]> = new Map();

  constructor(libraries?: Library[]) {
    if (libraries) {
      for (const lib of libraries) {
        this.libraries.set(lib.id, lib);
      }
    }
  }

  async getLibrary(libraryId: string): Promise<Library | null> {
    return this.libraries.get(libraryId) ?? null;
  }

  async getCodeSnippets(libraryId: string, version: string | undefined, limit: number): Promise<CodeSnippet[]> {
    const key = `${libraryId}:${version ?? "latest"}`;
    return this.codeSnippets.get(key)?.slice(0, limit) ?? [];
  }

  async getInfoSnippets(libraryId: string, version: string | undefined, limit: number): Promise<InfoSnippet[]> {
    const key = `${libraryId}:${version ?? "latest"}`;
    return this.infoSnippets.get(key)?.slice(0, limit) ?? [];
  }

  // Test helpers
  addLibrary(library: Library): void {
    this.libraries.set(library.id, library);
  }

  addCodeSnippets(libraryId: string, version: string | undefined, snippets: CodeSnippet[]): void {
    const key = `${libraryId}:${version ?? "latest"}`;
    this.codeSnippets.set(key, snippets);
  }

  addInfoSnippets(libraryId: string, version: string | undefined, snippets: InfoSnippet[]): void {
    const key = `${libraryId}:${version ?? "latest"}`;
    this.infoSnippets.set(key, snippets);
  }
}