/**
 * Standardized error classes and codes for TwinMCP
 * Used across all packages for consistent error handling
 */

import type { TwinMCPErrorDetails } from "../types";

// ============================================================================
// Error Codes
// ============================================================================

export const ErrorCodes = {
  // Authentication & Authorization
  INVALID_API_KEY: "INVALID_API_KEY",
  API_KEY_REVOKED: "API_KEY_REVOKED",
  API_KEY_EXPIRED: "API_KEY_EXPIRED",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  INSUFFICIENT_PERMISSIONS: "INSUFFICIENT_PERMISSIONS",

  // Rate Limiting
  RATE_LIMIT_EXCEEDED: "RATE_LIMIT_EXCEEDED",
  QUOTA_EXCEEDED: "QUOTA_EXCEEDED",

  // Validation
  VALIDATION_ERROR: "VALIDATION_ERROR",
  INVALID_LIBRARY_ID: "INVALID_LIBRARY_ID",
  INVALID_QUERY: "INVALID_QUERY",
  MISSING_REQUIRED_PARAM: "MISSING_REQUIRED_PARAM",

  // Resources
  LIBRARY_NOT_FOUND: "LIBRARY_NOT_FOUND",
  LIBRARY_REDIRECTED: "LIBRARY_REDIRECTED",
  DOCUMENTATION_NOT_FOUND: "DOCUMENTATION_NOT_FOUND",
  VERSION_NOT_FOUND: "VERSION_NOT_FOUND",

  // External Services
  UPSTREAM_ERROR: "UPSTREAM_ERROR",
  UPSTREAM_TIMEOUT: "UPSTREAM_TIMEOUT",
  DATABASE_ERROR: "DATABASE_ERROR",
  CACHE_ERROR: "CACHE_ERROR",
  EMBEDDING_SERVICE_ERROR: "EMBEDDING_SERVICE_ERROR",

  // Internal
  INTERNAL_ERROR: "INTERNAL_ERROR",
  NOT_IMPLEMENTED: "NOT_IMPLEMENTED",
  SERVICE_UNAVAILABLE: "SERVICE_UNAVAILABLE",

  // MCP Specific
  MCP_TOOL_ERROR: "MCP_TOOL_ERROR",
  MCP_TRANSPORT_ERROR: "MCP_TRANSPORT_ERROR",
  MCP_PROTOCOL_ERROR: "MCP_PROTOCOL_ERROR",
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ============================================================================
// HTTP Status Code Mapping
// ============================================================================

export const ErrorStatusCodes: Record<ErrorCode, number> = {
  [ErrorCodes.INVALID_API_KEY]: 401,
  [ErrorCodes.API_KEY_REVOKED]: 401,
  [ErrorCodes.API_KEY_EXPIRED]: 401,
  [ErrorCodes.UNAUTHORIZED]: 401,
  [ErrorCodes.FORBIDDEN]: 403,
  [ErrorCodes.INSUFFICIENT_PERMISSIONS]: 403,
  [ErrorCodes.RATE_LIMIT_EXCEEDED]: 429,
  [ErrorCodes.QUOTA_EXCEEDED]: 429,
  [ErrorCodes.VALIDATION_ERROR]: 400,
  [ErrorCodes.INVALID_LIBRARY_ID]: 400,
  [ErrorCodes.INVALID_QUERY]: 400,
  [ErrorCodes.MISSING_REQUIRED_PARAM]: 400,
  [ErrorCodes.LIBRARY_NOT_FOUND]: 404,
  [ErrorCodes.LIBRARY_REDIRECTED]: 301,
  [ErrorCodes.DOCUMENTATION_NOT_FOUND]: 404,
  [ErrorCodes.VERSION_NOT_FOUND]: 404,
  [ErrorCodes.UPSTREAM_ERROR]: 502,
  [ErrorCodes.UPSTREAM_TIMEOUT]: 504,
  [ErrorCodes.DATABASE_ERROR]: 500,
  [ErrorCodes.CACHE_ERROR]: 500,
  [ErrorCodes.EMBEDDING_SERVICE_ERROR]: 500,
  [ErrorCodes.INTERNAL_ERROR]: 500,
  [ErrorCodes.NOT_IMPLEMENTED]: 501,
  [ErrorCodes.SERVICE_UNAVAILABLE]: 503,
  [ErrorCodes.MCP_TOOL_ERROR]: 500,
  [ErrorCodes.MCP_TRANSPORT_ERROR]: 500,
  [ErrorCodes.MCP_PROTOCOL_ERROR]: 400,
};

// ============================================================================
// Base Error Class
// ============================================================================

export class TwinMCPError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly requestId?: string;
  public readonly timestamp: string;
  public readonly isOperational: boolean;

  constructor(details: TwinMCPErrorDetails & { isOperational?: boolean }) {
    super(details.message);
    this.name = "TwinMCPError";
    this.code = details.code as ErrorCode;
    this.statusCode = details.statusCode ?? ErrorStatusCodes[details.code as ErrorCode] ?? 500;
    this.details = details.details;
    this.requestId = details.requestId;
    this.timestamp = new Date().toISOString();
    this.isOperational = details.isOperational ?? true;

    Object.setPrototypeOf(this, TwinMCPError.prototype);
  }

  static fromCode(code: ErrorCode, message?: string, details?: Record<string, unknown>, requestId?: string): TwinMCPError {
    return new TwinMCPError({
      code,
      message: message ?? getDefaultMessage(code),
      statusCode: ErrorStatusCodes[code],
      details,
      requestId,
    });
  }

  static fromResponse(response: Response, body: unknown, requestId?: string): TwinMCPError {
    const errorBody = body as Record<string, unknown> | null;
    const code = (errorBody?.code as ErrorCode) || `HTTP_${response.status}`;
    return new TwinMCPError({
      code,
      message: (errorBody?.message as string) || response.statusText,
      statusCode: response.status,
      details: errorBody?.details as Record<string, unknown> | undefined,
      requestId,
    });
  }

  static fromUnknown(error: unknown, requestId?: string): TwinMCPError {
    if (error instanceof TwinMCPError) {
      return error;
    }
    if (error instanceof Error) {
      return new TwinMCPError({
        code: ErrorCodes.INTERNAL_ERROR,
        message: error.message,
        statusCode: 500,
        details: { originalError: error.name, stack: error.stack },
        requestId,
        isOperational: false,
      });
    }
    return new TwinMCPError({
      code: ErrorCodes.INTERNAL_ERROR,
      message: "Unknown error occurred",
      statusCode: 500,
      details: { originalError: String(error) },
      requestId,
      isOperational: false,
    });
  }

  toJSON(): TwinMCPErrorDetails & { timestamp: string; isOperational: boolean } {
    return {
      code: this.code,
      message: this.message,
      statusCode: this.statusCode,
      details: this.details,
      requestId: this.requestId,
      timestamp: this.timestamp,
      isOperational: this.isOperational,
    };
  }

  toResponse(): { statusCode: number; body: TwinMCPErrorDetails } {
    return {
      statusCode: this.statusCode,
      body: this.toJSON(),
    };
  }
}

// ============================================================================
// Specific Error Classes
// ============================================================================

export class AuthenticationError extends TwinMCPError {
  constructor(message: string = "Authentication required", requestId?: string) {
    super({
      code: ErrorCodes.UNAUTHORIZED,
      message,
      statusCode: 401,
      requestId,
    });
    this.name = "AuthenticationError";
    Object.setPrototypeOf(this, AuthenticationError.prototype);
  }

  static invalidApiKey(requestId?: string): AuthenticationError {
    return new AuthenticationError("Invalid API key. Please check your API key.", requestId);
  }

  static apiKeyRevoked(requestId?: string): AuthenticationError {
    return new AuthenticationError("API key has been revoked", requestId);
  }

  static apiKeyExpired(requestId?: string): AuthenticationError {
    return new AuthenticationError("API key has expired", requestId);
  }
}

export class AuthorizationError extends TwinMCPError {
  constructor(message: string = "Insufficient permissions", requestId?: string) {
    super({
      code: ErrorCodes.FORBIDDEN,
      message,
      statusCode: 403,
      requestId,
    });
    this.name = "AuthorizationError";
    Object.setPrototypeOf(this, AuthorizationError.prototype);
  }

  static insufficientPermissions(permission: string, requestId?: string): AuthorizationError {
    return new AuthorizationError(`Required permission: ${permission}`, requestId);
  }
}

export class RateLimitError extends TwinMCPError {
  public readonly retryAfter: number;
  public readonly limit: number;
  public readonly remaining: number;
  public readonly reset: number;

  constructor(
    message: string,
    rateLimit: { limit: number; remaining: number; reset: number },
    requestId?: string
  ) {
    super({
      code: ErrorCodes.RATE_LIMIT_EXCEEDED,
      message,
      statusCode: 429,
      details: { rateLimit },
      requestId,
    });
    this.name = "RateLimitError";
    this.retryAfter = Math.max(0, rateLimit.reset - Math.floor(Date.now() / 1000));
    this.limit = rateLimit.limit;
    this.remaining = rateLimit.remaining;
    this.reset = rateLimit.reset;
    Object.setPrototypeOf(this, RateLimitError.prototype);
  }

  toJSON() {
    return {
      ...super.toJSON(),
      retryAfter: this.retryAfter,
      limit: this.limit,
      remaining: this.remaining,
      reset: this.reset,
    };
  }
}

export class ValidationError extends TwinMCPError {
  public readonly fieldErrors: Record<string, string[]>;

  constructor(message: string, fieldErrors: Record<string, string[]> = {}, requestId?: string) {
    super({
      code: ErrorCodes.VALIDATION_ERROR,
      message,
      statusCode: 400,
      details: { fieldErrors },
      requestId,
    });
    this.name = "ValidationError";
    this.fieldErrors = fieldErrors;
    Object.setPrototypeOf(this, ValidationError.prototype);
  }

  static fromZodError(zodError: import("zod").ZodError, requestId?: string): ValidationError {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of zodError.issues) {
      const path = issue.path.join(".");
      if (!fieldErrors[path]) fieldErrors[path] = [];
      fieldErrors[path].push(issue.message);
    }
    return new ValidationError("Validation failed", fieldErrors, requestId);
  }
}

export class NotFoundError extends TwinMCPError {
  constructor(resource: string, identifier: string, requestId?: string) {
    super({
      code: ErrorCodes.LIBRARY_NOT_FOUND,
      message: `${resource} not found: ${identifier}`,
      statusCode: 404,
      details: { resource, identifier },
      requestId,
    });
    this.name = "NotFoundError";
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }

  static library(libraryId: string, requestId?: string): NotFoundError {
    return new NotFoundError("Library", libraryId, requestId);
  }

  static documentation(libraryId: string, query: string, requestId?: string): NotFoundError {
    return new NotFoundError("Documentation", `${libraryId} for query: ${query}`, requestId);
  }
}

export class UpstreamError extends TwinMCPError {
  constructor(service: string, message: string, requestId?: string, originalError?: Error) {
    super({
      code: ErrorCodes.UPSTREAM_ERROR,
      message: `Upstream service error (${service}): ${message}`,
      statusCode: 502,
      details: { service, originalError: originalError?.message },
      requestId,
    });
    this.name = "UpstreamError";
    Object.setPrototypeOf(this, UpstreamError.prototype);
  }
}

export class MCPToolError extends TwinMCPError {
  constructor(toolName: string, message: string, requestId?: string) {
    super({
      code: ErrorCodes.MCP_TOOL_ERROR,
      message: `MCP tool error (${toolName}): ${message}`,
      statusCode: 500,
      details: { toolName },
      requestId,
    });
    this.name = "MCPToolError";
    Object.setPrototypeOf(this, MCPToolError.prototype);
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

function getDefaultMessage(code: ErrorCode): string {
  const messages: Record<ErrorCode, string> = {
    [ErrorCodes.INVALID_API_KEY]: "Invalid API key format",
    [ErrorCodes.API_KEY_REVOKED]: "API key has been revoked",
    [ErrorCodes.API_KEY_EXPIRED]: "API key has expired",
    [ErrorCodes.UNAUTHORIZED]: "Authentication required",
    [ErrorCodes.FORBIDDEN]: "Access denied",
    [ErrorCodes.INSUFFICIENT_PERMISSIONS]: "Insufficient permissions",
    [ErrorCodes.RATE_LIMIT_EXCEEDED]: "Rate limit exceeded",
    [ErrorCodes.QUOTA_EXCEEDED]: "Quota exceeded",
    [ErrorCodes.VALIDATION_ERROR]: "Validation failed",
    [ErrorCodes.INVALID_LIBRARY_ID]: "Invalid library ID format",
    [ErrorCodes.INVALID_QUERY]: "Invalid query",
    [ErrorCodes.MISSING_REQUIRED_PARAM]: "Missing required parameter",
    [ErrorCodes.LIBRARY_NOT_FOUND]: "Library not found",
    [ErrorCodes.LIBRARY_REDIRECTED]: "Library has been moved",
    [ErrorCodes.DOCUMENTATION_NOT_FOUND]: "Documentation not found",
    [ErrorCodes.VERSION_NOT_FOUND]: "Version not found",
    [ErrorCodes.UPSTREAM_ERROR]: "Upstream service error",
    [ErrorCodes.UPSTREAM_TIMEOUT]: "Upstream service timeout",
    [ErrorCodes.DATABASE_ERROR]: "Database error",
    [ErrorCodes.CACHE_ERROR]: "Cache error",
    [ErrorCodes.EMBEDDING_SERVICE_ERROR]: "Embedding service error",
    [ErrorCodes.INTERNAL_ERROR]: "Internal server error",
    [ErrorCodes.NOT_IMPLEMENTED]: "Not implemented",
    [ErrorCodes.SERVICE_UNAVAILABLE]: "Service unavailable",
    [ErrorCodes.MCP_TOOL_ERROR]: "MCP tool error",
    [ErrorCodes.MCP_TRANSPORT_ERROR]: "MCP transport error",
    [ErrorCodes.MCP_PROTOCOL_ERROR]: "MCP protocol error",
  };
  return messages[code] ?? "Unknown error";
}

export function isOperationalError(error: unknown): error is TwinMCPError {
  return error instanceof TwinMCPError && error.isOperational;
}

export function getErrorStatusCode(error: unknown): number {
  if (error instanceof TwinMCPError) {
    return error.statusCode;
  }
  return 500;
}

export function formatErrorForLogging(error: unknown): Record<string, unknown> {
  if (error instanceof TwinMCPError) {
    return error.toJSON();
  }
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
      isOperational: false,
    };
  }
  return { message: String(error), isOperational: false };
}