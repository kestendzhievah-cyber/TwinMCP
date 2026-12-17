/**
 * Core type definitions for TwinMCP
 * These types are shared across all packages (backend, mcp, sdk, cli, tools-ai-sdk)
 */

// ============================================================================
// Library Types
// ============================================================================

export interface Library {
  id: string;
  name: string;
  description: string;
  codeSnippets: number;
  sourceReputation: "high" | "medium" | "low" | "unknown";
  benchmarkScore: number;
  versions?: string[];
  repositoryUrl?: string;
  homepageUrl?: string;
  tags?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface LibrarySearchParams {
  query: string;
  libraryName: string;
  limit?: number;
  offset?: number;
}

export interface LibrarySearchResult {
  libraries: Library[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// ============================================================================
// Documentation/Context Types
// ============================================================================

export interface CodeSnippet {
  id: string;
  title: string;
  description: string;
  code: string;
  language: string;
  libraryId: string;
  version?: string;
  tags?: string[];
  sourceUrl?: string;
  score?: number;
}

export interface InfoSnippet {
  id: string;
  title: string;
  content: string;
  libraryId: string;
  version?: string;
  category?: string;
  sourceUrl?: string;
  score?: number;
}

export interface ContextParams {
  query: string;
  libraryId: string;
  type?: "json" | "txt";
  limit?: number;
  version?: string;
}

export interface ContextResult {
  codeSnippets: CodeSnippet[];
  infoSnippets: InfoSnippet[];
  totalTokens?: number;
  libraryId: string;
  query: string;
}

// ============================================================================
// API Response Types
// ============================================================================

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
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

export interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset: number; // Unix timestamp in seconds
  tier: "free" | "pro" | "enterprise";
}

// ============================================================================
// Authentication & User Types
// ============================================================================

export interface User {
  id: string;
  email: string;
  name?: string;
  tier: UserTier;
  createdAt: string;
  updatedAt: string;
  apiKeys?: ApiKey[];
}

export type UserTier = "free" | "pro" | "enterprise";

export interface ApiKey {
  id: string;
  prefix: string;
  keyHash: string;
  name: string;
  userId: string;
  tier: UserTier;
  rateLimit: number;
  lastUsedAt?: string;
  expiresAt?: string;
  revokedAt?: string;
  createdAt: string;
}

export interface AuthContext {
  userId: string;
  email: string;
  tier: UserTier;
  apiKeyId: string;
  apiKeyPrefix: string;
  rateLimit: RateLimitInfo;
  permissions: Permission[];
}

export type Permission =
  | "libraries:read"
  | "libraries:search"
  | "context:read"
  | "admin:users"
  | "admin:analytics";

// ============================================================================
// Configuration Types
// ============================================================================

export interface TwinMCPConfig {
  apiBaseUrl: string;
  apiKey?: string;
  timeout?: number;
  retry?: RetryConfig;
  cache?: CacheConfig;
}

export interface RetryConfig {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
  retryableStatusCodes: number[];
}

export interface CacheConfig {
  enabled: boolean;
  ttlSeconds: number;
  maxSize: number;
}

// ============================================================================
// Service Interfaces (for dependency injection)
// ============================================================================

export interface ILibraryService {
  search(params: LibrarySearchParams): Promise<LibrarySearchResult>;
  getById(id: string): Promise<Library | null>;
  getVersions(libraryId: string): Promise<string[]>;
}

export interface IContextService {
  getContext(params: ContextParams): Promise<ContextResult>;
}

export interface IAuthService {
  validateApiKey(apiKey: string): Promise<AuthContext | null>;
  createApiKey(userId: string, name: string, tier: UserTier): Promise<{ apiKey: string; keyId: string }>;
  revokeApiKey(keyId: string, userId: string): Promise<boolean>;
  checkRateLimit(context: AuthContext): Promise<RateLimitInfo>;
}

export interface ICacheService {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
}

export interface IEmbeddingService {
  embed(text: string): Promise<number[]>;
  embedBatch(texts: string[]): Promise<number[][]>;
  similarity(vecA: number[], vecB: number[]): number;
}

// ============================================================================
// Error Types
// ============================================================================

export interface TwinMCPErrorDetails {
  code: string;
  message: string;
  statusCode: number;
  details?: Record<string, unknown>;
  requestId?: string;
}

// TwinMCPError class is defined in @twinmcp/core/errors for full implementation
// with specific error subclasses (AuthenticationError, RateLimitError, etc.)

export { TwinMCPError } from "./errors";
    return {
      code: this.code,
      message: this.message,
      statusCode: this.statusCode,
      details: this.details,
      requestId: this.requestId,
    };
  }
}

// ============================================================================
// Constants
// ============================================================================

export const DEFAULT_API_BASE_URL = "https://twinmcp.fr/api";
export const API_KEY_PREFIX = "ctx7sk";
export const DEFAULT_RATE_LIMITS: Record<UserTier, number> = {
  free: 100,
  pro: 1000,
  enterprise: 10000,
};
export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 5,
  baseDelayMs: 50,
  maxDelayMs: 30000,
  backoffMultiplier: 2,
  retryableStatusCodes: [408, 429, 500, 502, 503, 504],
};
export const DEFAULT_CACHE_CONFIG: CacheConfig = {
  enabled: true,
  ttlSeconds: 300,
  maxSize: 1000,
};