/**
 * Zod schemas for validation across all TwinMCP packages
 * Single source of truth for input validation
 */

import { z } from "zod";
import type {
  LibrarySearchParams,
  ContextParams,
  UserTier,
  TwinMCPConfig,
  RetryConfig,
  CacheConfig,
} from "../types";

// ============================================================================
// Primitive Schemas
// ============================================================================

export const LibraryIdSchema = z.string().regex(/^\/[a-z0-9-]+\/[a-z0-9.-]+(\/[a-z0-9.-]+)?$/i, {
  message: "Invalid library ID format. Expected: /org/project or /org/project/version",
});

export const ApiKeySchema = z.string().regex(/^ctx7sk_[a-zA-Z0-9_-]+$/, {
  message: "Invalid API key format. Must start with 'ctx7sk_'",
});

export const NonEmptyStringSchema = z.string().min(1, "String cannot be empty");

export const PositiveIntSchema = z.number().int().positive();

export const NonNegativeIntSchema = z.number().int().nonnegative();

// ============================================================================
// Library Schemas
// ============================================================================

export const LibrarySearchParamsSchema: z.ZodType<LibrarySearchParams> = z.object({
  query: NonEmptyStringSchema.describe("The user's question or task for relevance ranking"),
  libraryName: NonEmptyStringSchema.describe("Library name to search for (e.g., 'Next.js', 'React')"),
  limit: PositiveIntSchema.max(100).optional().default(20),
  offset: NonNegativeIntSchema.optional().default(0),
});

export const LibrarySchema = z.object({
  id: LibraryIdSchema,
  name: NonEmptyStringSchema,
  description: z.string(),
  codeSnippets: NonNegativeIntSchema,
  sourceReputation: z.enum(["high", "medium", "low", "unknown"]),
  benchmarkScore: z.number().min(0).max(100),
  versions: z.array(z.string()).optional(),
  repositoryUrl: z.string().url().optional(),
  homepageUrl: z.string().url().optional(),
  tags: z.array(z.string()).optional(),
  createdAt: z.string().datetime().optional(),
  updatedAt: z.string().datetime().optional(),
});

export const LibrarySearchResultSchema = z.object({
  libraries: z.array(LibrarySchema),
  total: NonNegativeIntSchema,
  page: PositiveIntSchema,
  limit: PositiveIntSchema,
  hasMore: z.boolean(),
});

// ============================================================================
// Context/Documentation Schemas
// ============================================================================

export const ContextParamsSchema: z.ZodType<ContextParams> = z.object({
  query: NonEmptyStringSchema.describe("The question or task to find relevant documentation for"),
  libraryId: LibraryIdSchema,
  type: z.enum(["json", "txt"]).optional().default("json"),
  limit: PositiveIntSchema.max(50).optional().default(10),
  version: z.string().optional(),
});

export const CodeSnippetSchema = z.object({
  id: z.string(),
  title: NonEmptyStringSchema,
  description: z.string(),
  code: z.string(),
  language: z.string(),
  libraryId: LibraryIdSchema,
  version: z.string().optional(),
  tags: z.array(z.string()).optional(),
  sourceUrl: z.string().url().optional(),
  score: z.number().optional(),
});

export const InfoSnippetSchema = z.object({
  id: z.string(),
  title: NonEmptyStringSchema,
  content: z.string(),
  libraryId: LibraryIdSchema,
  version: z.string().optional(),
  category: z.string().optional(),
  sourceUrl: z.string().url().optional(),
  score: z.number().optional(),
});

export const ContextResultSchema = z.object({
  codeSnippets: z.array(CodeSnippetSchema),
  infoSnippets: z.array(InfoSnippetSchema),
  totalTokens: z.number().optional(),
  libraryId: LibraryIdSchema,
  query: NonEmptyStringSchema,
});

// ============================================================================
// API Response Schemas
// ============================================================================

export const RateLimitInfoSchema = z.object({
  limit: PositiveIntSchema,
  remaining: NonNegativeIntSchema,
  reset: z.number().int().positive(),
  tier: z.enum(["free", "pro", "enterprise"]),
});

export const ResponseMetaSchema = z.object({
  page: PositiveIntSchema.optional(),
  limit: PositiveIntSchema.optional(),
  total: NonNegativeIntSchema.optional(),
  totalPages: PositiveIntSchema.optional(),
  hasNext: z.boolean().optional(),
  hasPrev: z.boolean().optional(),
  requestId: z.string().uuid().optional(),
  rateLimit: RateLimitInfoSchema.optional(),
});

export const ApiErrorResponseSchema = z.object({
  error: z.string(),
  message: z.string().optional(),
  details: z.record(z.unknown()).optional(),
  code: z.string().optional(),
  requestId: z.string().uuid().optional(),
});

export const ApiSuccessResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    data: dataSchema,
    meta: ResponseMetaSchema.optional(),
  });

// ============================================================================
// Authentication Schemas
// ============================================================================

export const UserTierSchema: z.ZodType<UserTier> = z.enum(["free", "pro", "enterprise"]);

export const CreateApiKeyRequestSchema = z.object({
  name: NonEmptyStringSchema.max(100),
  tier: UserTierSchema.optional().default("free"),
  expiresInDays: PositiveIntSchema.max(365).optional(),
});

export const ApiKeyResponseSchema = z.object({
  apiKey: ApiKeySchema,
  keyId: z.string().uuid(),
  name: z.string(),
  tier: UserTierSchema,
  rateLimit: PositiveIntSchema,
  expiresAt: z.string().datetime().optional(),
  createdAt: z.string().datetime(),
});

export const AuthContextSchema = z.object({
  userId: z.string().uuid(),
  email: z.string().email(),
  tier: UserTierSchema,
  apiKeyId: z.string().uuid(),
  apiKeyPrefix: z.string(),
  rateLimit: RateLimitInfoSchema,
  permissions: z.array(z.string()),
});

// ============================================================================
// Configuration Schemas
// ============================================================================

export const RetryConfigSchema: z.ZodType<RetryConfig> = z.object({
  maxRetries: PositiveIntSchema.max(10).default(5),
  baseDelayMs: PositiveIntSchema.default(50),
  maxDelayMs: PositiveIntSchema.default(30000),
  backoffMultiplier: z.number().min(1).max(10).default(2),
  retryableStatusCodes: z.array(z.number().int()).default([408, 429, 500, 502, 503, 504]),
});

export const CacheConfigSchema: z.ZodType<CacheConfig> = z.object({
  enabled: z.boolean().default(true),
  ttlSeconds: PositiveIntSchema.max(86400).default(300),
  maxSize: PositiveIntSchema.max(10000).default(1000),
});

export const TwinMCPConfigSchema: z.ZodType<TwinMCPConfig> = z.object({
  apiBaseUrl: z.string().url().default("https://twinmcp.fr/api"),
  apiKey: ApiKeySchema.optional(),
  timeout: PositiveIntSchema.max(120000).default(30000),
  retry: RetryConfigSchema.optional(),
  cache: CacheConfigSchema.optional(),
});

// ============================================================================
// MCP Tool Schemas (for @twinmcp/mcp)
// ============================================================================

export const ResolveLibraryIdInputSchema = z.object({
  query: NonEmptyStringSchema.describe("The question or task you need help with"),
  libraryName: NonEmptyStringSchema.describe("Library name to search for (e.g., 'Next.js', 'React')"),
});

export const QueryDocsInputSchema = z.object({
  libraryId: LibraryIdSchema.describe("Exact TwinMCP-compatible library ID from resolve-library-id"),
  query: NonEmptyStringSchema.describe("The question or task you need help with"),
});

// ============================================================================
// Validation Helpers
// ============================================================================

export function validateLibrarySearchParams(input: unknown): LibrarySearchParams {
  return LibrarySearchParamsSchema.parse(input);
}

export function validateContextParams(input: unknown): ContextParams {
  return ContextParamsSchema.parse(input);
}

export function validateTwinMCPConfig(input: unknown): TwinMCPConfig {
  return TwinMCPConfigSchema.parse(input);
}

export function validateApiKey(input: unknown): string {
  return ApiKeySchema.parse(input);
}

export function validateLibraryId(input: unknown): string {
  return LibraryIdSchema.parse(input);
}

// Safe parse versions that return result objects
export function safeParseLibrarySearchParams(input: unknown) {
  return LibrarySearchParamsSchema.safeParse(input);
}

export function safeParseContextParams(input: unknown) {
  return ContextParamsSchema.safeParse(input);
}

export function safeParseTwinMCPConfig(input: unknown) {
  return TwinMCPConfigSchema.safeParse(input);
}

// Type inference helpers
export type LibrarySearchParamsInput = z.input<typeof LibrarySearchParamsSchema>;
export type ContextParamsInput = z.input<typeof ContextParamsSchema>;
export type TwinMCPConfigInput = z.input<typeof TwinMCPConfigSchema>;
export type CreateApiKeyRequestInput = z.input<typeof CreateApiKeyRequestSchema>;
export type ResolveLibraryIdInput = z.input<typeof ResolveLibraryIdInputSchema>;
export type QueryDocsInput = z.input<typeof QueryDocsInputSchema>;