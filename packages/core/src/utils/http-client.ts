/**
 * Shared HTTP client for calling the TwinMCP Backend API
 * Used by @twinmcp/sdk, @twinmcp/cli, and @twinmcp/mcp (internal calls)
 */

import type { TwinMCPConfig, RetryConfig, CacheConfig, RateLimitInfo } from "../types";
import { TwinMCPError, ErrorCodes, AuthenticationError, RateLimitError, ValidationError, NotFoundError, UpstreamError } from "../errors";
import { validateTwinMCPConfig, ApiKeySchema } from "../schemas";

// ============================================================================
// Types
// ============================================================================

export interface HttpClientOptions {
  baseUrl: string;
  apiKey?: string;
  defaultHeaders?: Record<string, string>;
  timeout?: number;
  retry?: RetryConfig;
  cache?: CacheConfig;
  onRateLimit?: (info: RateLimitInfo) => void;
  onError?: (error: TwinMCPError) => void;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  headers?: Record<string, string>;
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  signal?: AbortSignal;
  cache?: "default" | "no-store" | "reload" | "no-cache" | "force-cache" | "only-if-cached";
}

export interface ParsedResponse<T> {
  data: T;
  meta?: ResponseMeta;
}

export interface ResponseMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasNext?: boolean;
  hasPrev?: boolean;
  requestId?: string;
  rateLimit?: RateLimitInfo;
}

// ============================================================================
// Default Configuration
// ============================================================================

const DEFAULT_TIMEOUT = 30000;
const DEFAULT_RETRY: Required<RetryConfig> = {
  maxRetries: 5,
  baseDelayMs: 50,
  maxDelayMs: 30000,
  backoffMultiplier: 2,
  retryableStatusCodes: [408, 429, 500, 502, 503, 504],
};

const RETRYABLE_STATUS_CODES = new Set(DEFAULT_RETRY.retryableStatusCodes);

// ============================================================================
// HTTP Client Class
// ============================================================================

export class HttpClient {
  private baseUrl: string;
  private apiKey?: string;
  private defaultHeaders: Record<string, string>;
  private timeout: number;
  private retryConfig: Required<RetryConfig>;
  private cacheConfig: CacheConfig;
  private onRateLimit?: (info: RateLimitInfo) => void;
  private onError?: (error: TwinMCPError) => void;
  private cache = new Map<string, { data: unknown; expires: number }>();

  constructor(options: HttpClientOptions) {
    // Validate config
    const config = validateTwinMCPConfig({
      apiBaseUrl: options.baseUrl,
      apiKey: options.apiKey,
      timeout: options.timeout,
      retry: options.retry,
      cache: options.cache,
    });

    this.baseUrl = config.apiBaseUrl.replace(/\/$/, "");
    this.apiKey = config.apiKey;
    this.defaultHeaders = {
      "Content-Type": "application/json",
      "User-Agent": "twinmcp-core/0.1.0",
      ...options.defaultHeaders,
    };
    this.timeout = config.timeout ?? DEFAULT_TIMEOUT;
    this.retryConfig = { ...DEFAULT_RETRY, ...config.retry };
    this.cacheConfig = { ...{ enabled: true, ttlSeconds: 300, maxSize: 1000 }, ...config.cache };
    this.onRateLimit = options.onRateLimit;
    this.onError = options.onError;

    // Add API key to default headers if provided
    if (this.apiKey) {
      this.defaultHeaders.Authorization = `Bearer ${this.apiKey}`;
    }
  }

  /**
   * Set or update the API key
   */
  setApiKey(apiKey: string): void {
    ApiKeySchema.parse(apiKey); // Validate
    this.apiKey = apiKey;
    this.defaultHeaders.Authorization = `Bearer ${apiKey}`;
  }

  /**
   * Clear the API key
   */
  clearApiKey(): void {
    this.apiKey = undefined;
    delete this.defaultHeaders.Authorization;
  }

  /**
   * Make an HTTP request with retry logic
   */
  async request<T>(path: string, options: RequestOptions = {}): Promise<ParsedResponse<T>> {
    const url = this.buildUrl(path, options.query);
    const method = options.method ?? "GET";
    const headers = { ...this.defaultHeaders, ...options.headers };
    const signal = options.signal ?? AbortSignal.timeout(this.timeout);

    const requestOptions: RequestInit = {
      method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal,
      // Cache control
      cache: options.cache ?? (this.cacheConfig.enabled ? "default" : "no-store"),
    };

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.retryConfig.maxRetries; attempt++) {
      try {
        const response = await fetch(url, requestOptions);

        // Handle rate limit headers
        const rateLimit = this.parseRateLimitHeaders(response.headers);
        if (rateLimit) {
          this.onRateLimit?.(rateLimit);
        }

        // Handle non-ok responses
        if (!response.ok) {
          const error = await this.parseErrorResponse(response, rateLimit);
          this.onError?.(error);

          // Don't retry on client errors (4xx) except 429
          if (response.status >= 400 && response.status < 500 && response.status !== 429) {
            throw error;
          }

          // For 429, retry after delay
          if (response.status === 429 && attempt < this.retryConfig.maxRetries) {
            const retryAfter = response.headers.get("Retry-After");
            const delay = retryAfter ? parseInt(retryAfter, 10) * 1000 : this.calculateBackoff(attempt);
            await this.sleep(delay);
            continue;
          }

          throw error;
        }

        // Parse successful response
        const contentType = response.headers.get("Content-Type") ?? "";
        let data: T;

        if (contentType.includes("application/json")) {
          const json = await response.json();
          data = json.data ?? json; // Handle both { data: ... } and direct response
        } else {
          data = (await response.text()) as T;
        }

        const meta = this.parseResponseMeta(response.headers, rateLimit);

        return { data, meta };
      } catch (error) {
        lastError = error as Error;

        // Don't retry on abort
        if (error instanceof DOMException && error.name === "AbortError") {
          throw new TwinMCPError({
            code: ErrorCodes.UPSTREAM_TIMEOUT,
            message: "Request timeout",
            statusCode: 504,
          });
        }

        // Don't retry our own errors
        if (error instanceof TwinMCPError && error.statusCode < 500 && error.code !== ErrorCodes.RATE_LIMIT_EXCEEDED) {
          throw error;
        }

        // Retry logic
        if (attempt < this.retryConfig.maxRetries && this.shouldRetry(error)) {
          const delay = this.calculateBackoff(attempt);
          await this.sleep(delay);
          continue;
        }

        throw error;
      }
    }

    throw lastError ?? new TwinMCPError({
      code: ErrorCodes.INTERNAL_ERROR,
      message: "Max retries exceeded",
      statusCode: 500,
    });
  }

  /**
   * GET request
   */
  async get<T>(path: string, options?: Omit<RequestOptions, "method" | "body">): Promise<ParsedResponse<T>> {
    return this.request<T>(path, { ...options, method: "GET" });
  }

  /**
   * POST request
   */
  async post<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">): Promise<ParsedResponse<T>> {
    return this.request<T>(path, { ...options, method: "POST", body });
  }

  /**
   * PUT request
   */
  async put<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">): Promise<ParsedResponse<T>> {
    return this.request<T>(path, { ...options, method: "PUT", body });
  }

  /**
   * DELETE request
   */
  async delete<T>(path: string, options?: Omit<RequestOptions, "method" | "body">): Promise<ParsedResponse<T>> {
    return this.request<T>(path, { ...options, method: "DELETE" });
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  private buildUrl(path: string, query?: Record<string, string | number | boolean | undefined>): string {
    const url = new URL(`${this.baseUrl}${path}`);

    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined) {
          url.searchParams.append(key, String(value));
        }
      }
    }

    return url.toString();
  }

  private shouldRetry(error: unknown): boolean {
    if (error instanceof TwinMCPError) {
      return RETRYABLE_STATUS_CODES.has(error.statusCode);
    }
    if (error instanceof TypeError && error.message.includes("fetch")) {
      return true; // Network error
    }
    return false;
  }

  private calculateBackoff(attempt: number): number {
    const delay = this.retryConfig.baseDelayMs * Math.pow(this.retryConfig.backoffMultiplier, attempt);
    return Math.min(delay, this.retryConfig.maxDelayMs);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private parseRateLimitHeaders(headers: Headers): RateLimitInfo | null {
    const limit = headers.get("X-RateLimit-Limit");
    const remaining = headers.get("X-RateLimit-Remaining");
    const reset = headers.get("X-RateLimit-Reset");
    const tier = headers.get("X-RateLimit-Tier") as "free" | "pro" | "enterprise" | null;

    if (!limit || !remaining || !reset) return null;

    return {
      limit: parseInt(limit, 10),
      remaining: parseInt(remaining, 10),
      reset: parseInt(reset, 10),
      tier: tier ?? "free",
    };
  }

  private parseResponseMeta(headers: Headers, rateLimit: RateLimitInfo | null): ResponseMeta {
    return {
      page: parseInt(headers.get("X-Page") ?? "", 10) || undefined,
      limit: parseInt(headers.get("X-Limit") ?? "", 10) || undefined,
      total: parseInt(headers.get("X-Total") ?? "", 10) || undefined,
      totalPages: parseInt(headers.get("X-Total-Pages") ?? "", 10) || undefined,
      hasNext: headers.get("X-Has-Next") === "true",
      hasPrev: headers.get("X-Has-Prev") === "true",
      requestId: headers.get("X-Request-Id") ?? undefined,
      rateLimit,
    };
  }

  private async parseErrorResponse(response: Response, rateLimit: RateLimitInfo | null): Promise<TwinMCPError> {
    let errorBody: Record<string, unknown> = {};

    try {
      errorBody = (await response.json()) as Record<string, unknown>;
    } catch {
      // Ignore JSON parse errors
    }

    const code = (errorBody.code as string) || `HTTP_${response.status}`;
    const message = (errorBody.message as string) || response.statusText;
    const details = errorBody.details as Record<string, unknown> | undefined;
    const requestId = errorBody.requestId as string | undefined;

    // Map to specific error classes
    switch (response.status) {
      case 401:
        return new AuthenticationError(message, requestId);
      case 403:
        return new TwinMCPError({
          code: ErrorCodes.FORBIDDEN,
          message,
          statusCode: 403,
          details,
          requestId,
        });
      case 404:
        return new NotFoundError(
          errorBody.resource as string || "Resource",
          errorBody.identifier as string || "unknown",
          requestId
        );
      case 422:
        return new ValidationError(message, details?.fieldErrors as Record<string, string[]> || {}, requestId);
      case 429:
        return new RateLimitError(
          message,
          rateLimit ?? { limit: 0, remaining: 0, reset: 0, tier: "free" },
          requestId
        );
      case 500:
      case 502:
      case 503:
      case 504:
        return new UpstreamError("API", message, requestId);
      default:
        return new TwinMCPError({
          code: code as any,
          message,
          statusCode: response.status,
          details,
          requestId,
        });
    }
  }

  // ============================================================================
  // Cache Management
  // ============================================================================

  private getCacheKey(path: string, options: RequestOptions): string {
    const queryStr = options.query ? JSON.stringify(options.query) : "";
    return `${options.method ?? "GET"}:${path}:${queryStr}`;
  }

  private getCached<T>(key: string): T | null {
    if (!this.cacheConfig.enabled) return null;

    const entry = this.cache.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expires) {
      this.cache.delete(key);
      return null;
    }

    return entry.data as T;
  }

  private setCache(key: string, data: unknown): void {
    if (!this.cacheConfig.enabled) return;

    // Enforce max size
    if (this.cache.size >= this.cacheConfig.maxSize) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) this.cache.delete(firstKey);
    }

    this.cache.set(key, {
      data,
      expires: Date.now() + this.cacheConfig.ttlSeconds * 1000,
    });
  }

  clearCache(): void {
    this.cache.clear();
  }
}

// ============================================================================
// Factory Functions
// ============================================================================

export function createHttpClient(config: TwinMCPConfig): HttpClient {
  return new HttpClient({
    baseUrl: config.apiBaseUrl,
    apiKey: config.apiKey,
    timeout: config.timeout,
    retry: config.retry,
    cache: config.cache,
  });
}

export function createBackendHttpClient(baseUrl: string, apiKey?: string): HttpClient {
  return new HttpClient({
    baseUrl,
    apiKey,
    defaultHeaders: {
      "X-TwinMCP-Source": "backend-internal",
    },
  });
}