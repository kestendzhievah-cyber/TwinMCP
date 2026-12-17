/**
 * Basic tests for @twinmcp/core package exports
 */

import { describe, it, expect } from "vitest";
import * as core from "./index";

describe("@twinmcp/core exports", () => {
  it("exports types", () => {
    expect(core.Library).toBeUndefined(); // Type only
    expect(core.ContextResult).toBeUndefined(); // Type only
  });

  it("exports schemas", () => {
    expect(core.LibrarySearchParamsSchema).toBeDefined();
    expect(core.ContextParamsSchema).toBeDefined();
    expect(core.validateLibrarySearchParams).toBeDefined();
    expect(core.validateContextParams).toBeDefined();
  });

  it("exports errors", () => {
    expect(core.TwinMCPError).toBeDefined();
    expect(core.ErrorCodes).toBeDefined();
    expect(core.AuthenticationError).toBeDefined();
    expect(core.RateLimitError).toBeDefined();
    expect(core.ValidationError).toBeDefined();
    expect(core.NotFoundError).toBeDefined();
  });

  it("exports auth utilities", () => {
    expect(core.generateApiKey).toBeDefined();
    expect(core.hashApiKey).toBeDefined();
    expect(core.verifyApiKey).toBeDefined();
    expect(core.extractApiKeyFromHeaders).toBeDefined();
    expect(core.createAuthContext).toBeDefined();
    expect(core.checkRateLimit).toBeDefined();
  });

  it("exports services", () => {
    expect(core.LibraryService).toBeDefined();
    expect(core.ContextService).toBeDefined();
    expect(core.InMemoryLibraryRepository).toBeDefined();
    expect(core.InMemorySearchService).toBeDefined();
    expect(core.InMemoryContextRepository).toBeDefined();
  });

  it("exports HTTP client", () => {
    expect(core.HttpClient).toBeDefined();
    expect(core.createHttpClient).toBeDefined();
  });

  it("exports constants", () => {
    expect(core.VERSION).toBe("0.1.0");
    expect(core.PACKAGE_NAME).toBe("@twinmcp/core");
  });
});