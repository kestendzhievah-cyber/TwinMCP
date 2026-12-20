import { describe, test, expect, vi } from "vitest";
import { TwinMCP } from "./client";
import { TwinMCPError } from "@error";

const realApiKey = process.env.TWINMCP_API_KEY || process.env.API_KEY;
const apiKey = realApiKey ?? "test-skip-placeholder";

// Pure constructor checks: no network, so they always run.
describe("TwinMCP constructor", () => {
  test("accepts an explicit API key", () => {
    expect(new TwinMCP({ apiKey: "ctx7sk-test" })).toBeDefined();
  });

  test("reads the API key from the environment", () => {
    vi.stubEnv("TWINMCP_API_KEY", "ctx7sk-from-env");
    try {
      expect(new TwinMCP()).toBeDefined();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  test("throws when no API key is available", () => {
    vi.stubEnv("TWINMCP_API_KEY", "");
    vi.stubEnv("API_KEY", "");
    try {
      expect(() => new TwinMCP({ apiKey: "" })).toThrow(TwinMCPError);
      expect(() => new TwinMCP({})).toThrow(TwinMCPError);
      expect(() => new TwinMCP()).toThrow("API key is required");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

// Live API checks: they run only when a real key is configured.
describe.skipIf(!realApiKey)("TwinMCP Client (live API)", () => {
  describe("searchLibrary", () => {
    const client = new TwinMCP({ apiKey });

    test("should search for libraries and return array directly", async () => {
      const result = await client.searchLibrary("I need to build a UI", "react");

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    test("should return Library objects with all fields", async () => {
      const result = await client.searchLibrary("I want to use TypeScript", "typescript");

      expect(result.length).toBeGreaterThan(0);
      const library = result[0];

      expect(library).toHaveProperty("id");
      expect(library).toHaveProperty("name");
      expect(library).toHaveProperty("description");
      expect(library).toHaveProperty("totalSnippets");
      expect(library).toHaveProperty("trustScore");
      expect(library).toHaveProperty("benchmarkScore");
    });

    test("should search with different queries", async () => {
      const queries = ["vue", "express", "next"];

      for (const query of queries) {
        const result = await client.searchLibrary(`I want to use ${query}`, query);
        expect(result.length).toBeGreaterThan(0);
      }
    }, 15000);
  });

  describe("getContext - JSON format (default)", () => {
    const client = new TwinMCP({ apiKey });

    test("should get context as Documentation array (default)", async () => {
      const result = await client.getContext("How to use hooks", "/facebook/react");

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    test("should get context with explicit json type", async () => {
      const result = await client.getContext("How to use hooks", "/facebook/react", {
        type: "json",
      });

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    test("should have correct Documentation structure", async () => {
      const result = await client.getContext("How to use hooks", "/facebook/react", {
        type: "json",
      });

      expect(result.length).toBeGreaterThan(0);
      const doc = result[0];
      expect(doc).toHaveProperty("title");
      expect(doc).toHaveProperty("content");
      expect(doc).toHaveProperty("source");
      expect(typeof doc.title).toBe("string");
      expect(typeof doc.content).toBe("string");
      expect(typeof doc.source).toBe("string");
    });
  });

  describe("getContext - text format", () => {
    const client = new TwinMCP({ apiKey });

    test("should get context as text string with type: txt", async () => {
      const result = await client.getContext("How to use hooks", "/facebook/react", {
        type: "txt",
      });

      expect(result).toBeDefined();
      expect(typeof result).toBe("string");
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe("getContext - different libraries", () => {
    const client = new TwinMCP({ apiKey });

    test("should get context for Vue", async () => {
      const result = await client.getContext("How to create components", "/vuejs/core");

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    test("should get context for Express", async () => {
      const result = await client.getContext("How to create routes", "/expressjs/express");

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe("error handling", () => {
    const client = new TwinMCP({ apiKey });

    test("should handle invalid library ID gracefully", async () => {
      await expect(client.getContext("test query", "/nonexistent/library")).rejects.toThrow();
    });

    test("should handle invalid search query", async () => {
      await expect(client.searchLibrary("", "")).rejects.toThrow(TwinMCPError);
    });
  });

  describe("type inference", () => {
    const client = new TwinMCP({ apiKey });

    test("should infer Documentation[] for default (json) format", async () => {
      const result = await client.getContext("How to use hooks", "/facebook/react");

      expect(Array.isArray(result)).toBe(true);
      expect(result[0]).toHaveProperty("title");
      expect(result[0]).toHaveProperty("content");
      expect(result[0]).toHaveProperty("source");
    });

    test("should infer string type for txt format", async () => {
      const result = await client.getContext("How to use hooks", "/facebook/react", {
        type: "txt",
      });

      expect(typeof result).toBe("string");
    });
  });
});
