/**
 * @twinmcp/sdk - TypeScript SDK for TwinMCP
 *
 * @packageDocumentation
 */

export { TwinMCP, createTwinMCP } from "./client";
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
export { HttpClient, createHttpClient } from "@twinmcp/core/utils/http-client";

export const VERSION = "0.3.0";