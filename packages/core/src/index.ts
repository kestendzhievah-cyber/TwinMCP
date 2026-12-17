/**
 * @twinmcp/core - Shared core types, schemas, and business logic for TwinMCP
 *
 * This package is the single source of truth for:
 * - Type definitions (Library, Context, Auth, Config, etc.)
 * - Zod validation schemas
 * - Error classes and codes
 * - Authentication utilities
 * - Pure business logic services (LibraryService, ContextService)
 * - Shared HTTP client for API communication
 */

// Types
export * from "./types";

// Schemas (Zod validation)
export * from "./schemas";

// Errors
export * from "./errors";

// Authentication
export * from "./auth";

// Services (Pure Business Logic)
export * from "./services/library";

// Utilities
export * from "./utils/http-client";

// ============================================================================
// Version
// ============================================================================

export const VERSION = "0.1.0";

// ============================================================================
// Package Info
// ============================================================================

export const PACKAGE_NAME = "@twinmcp/core";