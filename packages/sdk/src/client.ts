/**
 * @twinmcp/sdk - TypeScript SDK for TwinMCP
 *
 * This is a thin wrapper around the core HTTP client that provides
 * a clean, typed API for interacting with the TwinMCP Backend.
 */

import {
  HttpClient,
  createHttpClient,
  type HttpClientOptions,
  type ParsedResponse,
} from "@twinmcp/core/utils/http-client";
import {
  TwinMCPError,
  ErrorCodes,
  AuthenticationError,
  RateLimitError,
  ValidationError,
  NotFoundError,
} from "@twinmcp/core/errors";
import type {
  TwinMCPConfig,
  Library,
  LibrarySearchResult,
  ContextParams,
  ContextResult,
  CodeSnippet,
  InfoSnippet,
  RateLimitInfo,
} from "@twinmcp/core/types";
import { validateLibrarySearchParams, validateContextParams } from "@twinmcp/core/schemas";

const DEFAULT_BASE_URL = "https://twinmcp.fr/api";
const API_KEY_PREFIX = "ctx7sk";

export type {
  TwinMCPConfig,
  Library,
  LibrarySearchResult,
  ContextParams,
  ContextResult,
  CodeSnippet,
  InfoSnippet,
  RateLimitInfo,
} from "@twinmcp/core/types";

export {
  TwinMCPError,
  ErrorCodes,
  AuthenticationError,
  RateLimitError,
  ValidationError,
  NotFoundError,
} from "@twinmcp/core/errors";

/**
 * TwinMCP SDK Client
 *
 * @example
 * ```typescript
 * const twinmcp = new TwinMCP({ apiKey: "ctx7sk_..." });
 *
 * // Search for libraries
 * const libraries = await twinmcp.searchLibrary("How to use Next.js?", "Next.js");
 *
 * // Get documentation context
 * const context = await twinmcp.getContext("How to use useState?", "/facebook/react");
 * ```
 */
export class TwinMCP {
  private httpClient: HttpClient;
  private apiKey: string;

  /**
   * Create a new TwinMCP client
   * @param config - Configuration options
   * @param config.apiKey - API key (or set TWINMCP_API_KEY env var)
   * @param config.baseUrl - Base URL for the API (default: https://twinmcp.fr/api)
   * @param config.timeout - Request timeout in ms (default: 30000)
   * @param config.retry - Retry configuration
   * @param config.cache - Cache configuration
   */
  constructor(config: TwinMCPConfig = {}) {
    const apiKey = config.apiKey || process.env.TWINMCP_API_KEY;

    if (!apiKey) {
      throw new TwinMCPError({
        code: ErrorCodes.INVALID_API_KEY,
        message: "API key is required. Pass it in the config or set TWINMCP_API_KEY environment variable.",
        statusCode: 401,
      });
    }

    if (!apiKey.startsWith(API_KEY_PREFIX)) {
      console.warn(`API key should start with '${API_KEY_PREFIX}'`);
    }

    this.apiKey = apiKey;
    this.httpClient = createHttpClient({
      apiBaseUrl: config.apiBaseUrl || DEFAULT_BASE_URL,
      apiKey,
      timeout: config.timeout,
      retry: config.retry,
      cache: config.cache,
    });
  }

  /**
   * Search for libraries matching the given query
   *
   * @param query - The user's question or task (used for relevance ranking)
   * @param libraryName - The library name to search for (e.g., "Next.js", "React")
   * @param options - Search options
   * @returns Array of matching libraries
   *
   * @example
   * ```typescript
   * const libraries = await twinmcp.searchLibrary(
   *   "How to set up authentication?",
   *   "Next.js"
   * );
   * ```
   */
  async searchLibrary(
    query: string,
    libraryName: string,
    options: {
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<LibrarySearchResult> {
    const params = validateLibrarySearchParams({
      query,
      libraryName,
      limit: options.limit ?? 20,
      offset: options.offset ?? 0,
    });

    const response = await this.httpClient.get<{ data: LibrarySearchResult }>(
      "/v2/libs/search",
      { query: params }
    );

    return response.data;
  }

  /**
   * Get documentation context for a library
   *
   * @param query - The question or task to find relevant documentation for
   * @param libraryId - TwinMCP library ID (e.g., "/facebook/react")
   * @param options - Context options
   * @returns Documentation snippets (code and info)
   *
   * @example
   * ```typescript
   * const context = await twinmcp.getContext(
   *   "How to use useState hook?",
   *   "/facebook/react"
   * );
   * ```
   */
  async getContext(
    query: string,
    libraryId: string,
    options: {
      type?: "json" | "txt";
      limit?: number;
      version?: string;
    } = {}
  ): Promise<ContextResult | string> {
    const params = validateContextParams({
      query,
      libraryId,
      type: options.type ?? "json",
      limit: options.limit ?? 10,
      version: options.version,
    });

    if (params.type === "txt") {
      const response = await this.httpClient.get<string>(
        "/v2/context",
        { query: params }
      );
      return response.data;
    }

    const response = await this.httpClient.get<{ data: ContextResult }>(
      "/v2/context",
      { query: params }
    );

    return response.data;
  }

  /**
   * Get a library by ID
   *
   * @param libraryId - TwinMCP library ID (e.g., "/vercel/next.js")
   * @returns Library details or null if not found
   */
  async getLibrary(libraryId: string): Promise<Library | null> {
    const response = await this.httpClient.get<{ data: Library }>(
      `/v2/libs/${encodeURIComponent(libraryId)}`
    ).catch(() => null);

    return response?.data ?? null;
  }

  /**
   * Get available versions for a library
   *
   * @param libraryId - TwinMCP library ID
   * @returns Array of version strings
   */
  async getLibraryVersions(libraryId: string): Promise<string[]> {
    const response = await this.httpClient.get<{ data: { versions: string[] } }>(
      `/v2/libs/${encodeURIComponent(libraryId)}/versions`
    ).catch(() => ({ data: { versions: [] } }));

    return response.data.versions;
  }

  /**
   * List all libraries with pagination
   *
   * @param options - Pagination options
   * @returns Paginated list of libraries
   */
  async listLibraries(options: {
    limit?: number;
    offset?: number;
  } = {}): Promise<{ libraries: Library[]; total: number; page: number; limit: number; hasMore: boolean }> {
    const response = await this.httpClient.get<{ data: { libraries: Library[]; total: number; page: number; limit: number; hasMore: boolean } }>(
      "/v2/libs",
      { query: { limit: options.limit ?? 20, offset: options.offset ?? 0 } }
    );

    return response.data;
  }

  /**
   * Get the current API key (useful for debugging)
   */
  getApiKey(): string {
    return this.apiKey;
  }

  /**
   * Update the API key
   */
  setApiKey(apiKey: string): void {
    if (!apiKey.startsWith(API_KEY_PREFIX)) {
      console.warn(`API key should start with '${API_KEY_PREFIX}'`);
    }
    this.apiKey = apiKey;
    this.httpClient.setApiKey(apiKey);
  }

  /**
   * Get the underlying HTTP client for advanced usage
   */
  getHttpClient(): HttpClient {
    return this.httpClient;
  }
}

/**
 * Create a TwinMCP client with default configuration
 * Reads API key from TWINMCP_API_KEY environment variable
 */
export function createTwinMCP(config?: TwinMCPConfig): TwinMCP {
  return new TwinMCP(config);
}

export default TwinMCP;