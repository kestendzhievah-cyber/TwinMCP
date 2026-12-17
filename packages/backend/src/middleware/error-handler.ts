/**
 * Global Error Handler Middleware for Hono
 * Converts all errors to consistent JSON responses
 */

import { HTTPException } from "hono/http-exception";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { env } from "../config/env";
import { TwinMCPError, ErrorCodes, ValidationError, formatErrorForLogging, isOperationalError } from "@twinmcp/core/errors";
import type { Context } from "hono";

// Custom error for HTTP exceptions with our format
export class ApiError extends TwinMCPError {
  constructor(
    code: string,
    message: string,
    statusCode: number,
    details?: Record<string, unknown>,
    requestId?: string
  ) {
    super({ code, message, statusCode, details, requestId });
  }

  static badRequest(message: string, details?: Record<string, unknown>, requestId?: string) {
    return new ApiError(ErrorCodes.VALIDATION_ERROR, message, 400, details, requestId);
  }

  static unauthorized(message: string = "Unauthorized", requestId?: string) {
    return new ApiError(ErrorCodes.UNAUTHORIZED, message, 401, undefined, requestId);
  }

  static forbidden(message: string = "Forbidden", requestId?: string) {
    return new ApiError(ErrorCodes.FORBIDDEN, message, 403, undefined, requestId);
  }

  static notFound(resource: string, identifier: string, requestId?: string) {
    return new ApiError(
      ErrorCodes.LIBRARY_NOT_FOUND,
      `${resource} not found: ${identifier}`,
      404,
      { resource, identifier },
      requestId
    );
  }

  static rateLimited(message: string, rateLimit: any, requestId?: string) {
    return new ApiError(ErrorCodes.RATE_LIMIT_EXCEEDED, message, 429, { rateLimit }, requestId);
  }

  static internal(message: string = "Internal server error", details?: Record<string, unknown>, requestId?: string) {
    return new ApiError(ErrorCodes.INTERNAL_ERROR, message, 500, details, requestId);
  }

  static upstream(service: string, message: string, requestId?: string) {
    return new ApiError(ErrorCodes.UPSTREAM_ERROR, `Upstream service error (${service}): ${message}`, 502, { service }, requestId);
  }
}

export const errorHandler = (err: Error, c: Context) => {
  const requestId = c.get("requestId") ?? crypto.randomUUID();
  const path = c.req.path;
  const method = c.req.method;

  // Log error
  const errorLog = formatErrorForLogging(err);
  console.error(`[${requestId}] ${method} ${path} - Error:`, errorLog);

  // Handle known error types
  let statusCode = 500;
  let code = ErrorCodes.INTERNAL_ERROR;
  let message = "Internal server error";
  let details: Record<string, unknown> | undefined;

  if (err instanceof TwinMCPError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  } else if (err instanceof HTTPException) {
    statusCode = err.status;
    code = `HTTP_${err.status}`;
    message = err.message;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = ErrorCodes.VALIDATION_ERROR;
    message = "Validation failed";
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const path = issue.path.join(".");
      if (!fieldErrors[path]) fieldErrors[path] = [];
      fieldErrors[path].push(issue.message);
    }
    details = { fieldErrors };
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // Handle Prisma-specific errors
    if (err.code === "P2002") {
      statusCode = 409;
      code = ErrorCodes.VALIDATION_ERROR;
      message = "A record with this value already exists";
      details = { field: err.meta?.target };
    } else if (err.code === "P2025") {
      statusCode = 404;
      code = ErrorCodes.LIBRARY_NOT_FOUND;
      message = "Record not found";
    } else {
      statusCode = 500;
      code = ErrorCodes.DATABASE_ERROR;
      message = "Database error";
    }
  } else if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    code = ErrorCodes.VALIDATION_ERROR;
    message = "Invalid database query";
  } else if (err instanceof SyntaxError && err.message.includes("JSON")) {
    statusCode = 400;
    code = ErrorCodes.VALIDATION_ERROR;
    message = "Invalid JSON in request body";
  } else {
    // Unknown error - don't expose details in production
    if (env.NODE_ENV === "production" && !isOperationalError(err)) {
      message = "Internal server error";
      details = undefined;
    } else {
      message = err.message;
      details = { name: err.name, stack: err.stack };
    }
  }

  // Build response
  const response = {
    error: code,
    message,
    ...(details && { details }),
    requestId,
    timestamp: new Date().toISOString(),
    path,
    method,
  };

  // Set appropriate headers
  c.res.headers.set("Content-Type", "application/json");
  c.res.headers.set("X-Request-Id", requestId);

  // Add rate limit headers if available
  const auth = c.get("auth");
  if (auth?.rateLimit) {
    c.res.headers.set("X-RateLimit-Limit", auth.rateLimit.limit.toString());
    c.res.headers.set("X-RateLimit-Remaining", auth.rateLimit.remaining.toString());
    c.res.headers.set("X-RateLimit-Reset", auth.rateLimit.reset.toString());
  }

  return c.json(response, statusCode as any);
};

// Async error wrapper for route handlers
export function asyncHandler(
  handler: (c: Context) => Promise<Response>
) {
  return async (c: Context) => {
    try {
      return await handler(c);
    } catch (error) {
      return errorHandler(error as Error, c);
    }
  };
}

// Validation error helper
export function validateRequest<T>(schema: { parse: (data: unknown) => T }, data: unknown): T {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new ValidationError("Validation failed", {}, "");
    }
    throw error;
  }
}