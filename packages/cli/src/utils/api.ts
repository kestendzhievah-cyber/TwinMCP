import type { DownloadResponse, LibrarySearchResponse, ContextResponse } from "../types.js";
import { downloadSkillFromGitHub, getSkillFromGitHub } from "./github.js";
import { VERSION } from "../constants.js";
import { HttpClient, createHttpClient } from "@twinmcp/core/utils/http-client";
import { validateLibrarySearchParams, validateContextParams } from "@twinmcp/core/schemas";
import type { LibrarySearchParams, ContextParams } from "@twinmcp/core/types";

// Create HTTP client for backend API
const httpClient = createHttpClient({
  baseUrl: "https://twinmcp.fr/api",
  defaultHeaders: {
    "X-TwinMCP-Source": "cli",
    "X-TwinMCP-Client-IDE": "twinmcp-cli",
    "X-TwinMCP-Client-Version": VERSION,
    "X-TwinMCP-Transport": "cli",
  },
});

export function getBaseUrl(): string {
  return "https://twinmcp.fr";
}

export function setBaseUrl(url: string): void {
  httpClient.baseUrl = url.replace(/\/api$/, "") + "/api";
}

/**
 * The static find-docs skill (and any skill named by `setup --cli`) comes
 * straight from its GitHub repository: twinmcp.fr serves no skills registry
 * (/api/v2/skills does not exist), so the old registry-first lookup only 404'd.
 */
export async function downloadSkill(project: string, skillName: string): Promise<DownloadResponse> {
  const ghResult = await getSkillFromGitHub(project, skillName);
  if (ghResult.status !== "ok" || !ghResult.skill) {
    return {
      skill: { name: skillName, description: "", url: "", project },
      files: [],
      error:
        ghResult.status === "error"
          ? ghResult.error
          : ghResult.status === "repo_not_found"
            ? `Repository not found: ${project}`
            : `Skill not found: ${skillName}`,
    };
  }

  const { files, error } = await downloadSkillFromGitHub(ghResult.skill);
  if (error) {
    return { skill: ghResult.skill, files: [], error };
  }
  return { skill: ghResult.skill, files };
}

export async function searchLibraries(
  query: string,
  accessToken?: string
): Promise<LibrarySearchResponse> {
  const params = validateLibrarySearchParams({ query, libraryName: query });

  const response = await httpClient.get<{ data: LibrarySearchResponse }>(
    "/v2/libs/search",
    { query: { query: params.query, libraryName: params.libraryName, limit: params.limit, offset: params.offset } }
  );

  return response.data;
}

export async function resolveLibrary(
  libraryName: string,
  query?: string,
  accessToken?: string
): Promise<LibrarySearchResponse> {
  const params = validateLibrarySearchParams({
    query: query ?? libraryName,
    libraryName,
  });

  const response = await httpClient.get<{ data: LibrarySearchResponse }>(
    "/v2/libs/search",
    { query: { query: params.query, libraryName: params.libraryName, limit: params.limit, offset: params.offset } }
  );

  return response.data;
}

export interface GetContextOptions {
  type?: "json" | "txt";
}

export async function getLibraryContext(
  libraryId: string,
  query: string,
  options?: GetContextOptions,
  accessToken?: string
): Promise<ContextResponse | string> {
  const params = validateContextParams({
    query,
    libraryId,
    type: options?.type ?? "json",
  });

  if (params.type === "txt") {
    const response = await httpClient.get<string>(
      "/v2/context",
      { query: { query: params.query, libraryId: params.libraryId, type: "txt" } }
    );
    return response.data;
  }

  const response = await httpClient.get<{ data: ContextResponse }>(
    "/v2/context",
    { query: { query: params.query, libraryId: params.libraryId, type: "json", limit: params.limit, version: params.version } }
  );

  return response.data;
}