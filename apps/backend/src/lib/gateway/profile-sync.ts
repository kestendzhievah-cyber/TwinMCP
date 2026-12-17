// Gateway Profile Sync — generates YAML config for docker/mcp-gateway from DB
//
// This module is called by the admin API after profile changes to regenerate
// the gateway's profile configuration. The gateway runs with --watch=true
// so it auto-reloads when the YAML file changes.

import { and, eq, count } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getDb } from "@/db";
import {
  gatewayProfiles,
  gatewayProfileServers,
  gatewayProfileSecrets,
  mcpServers,
} from "@/db/schema";
import { decryptConfig } from "@/lib/crypto/config-encryption";

export interface GatewayProfileConfig {
  version: number;
  id: string;
  name: string;
  servers: GatewayServerConfig[];
  secrets: GatewaySecretsConfig;
}

export interface GatewayServerConfig {
  type: "image";
  name: string;
  image: string;
  title: string;
  description: string;
  category?: string;
  longLived: boolean;
  secrets: string[];
  config: GatewayServerUserConfig[];
}

export interface GatewayServerUserConfig {
  name: string;
  description: string;
  type: "object";
  properties: Record<string, {
    type: string;
    description: string;
  }>;
  required?: string[];
}

export interface GatewaySecretsConfig {
  default: {
    provider: "file";
    path: string;
  };
}

/**
 * Generate gateway profile YAML from database for a user.
 * Returns the profile config object (caller writes to file).
 */
export async function generateGatewayProfile(userId: string): Promise<GatewayProfileConfig | null> {
  const db = getDb();

  const [profile] = await db
    .select()
    .from(gatewayProfiles)
    .where(eq(gatewayProfiles.userId, userId))
    .limit(1);

  if (!profile) return null;

  // Get servers
  const servers = await db
    .select({
      id: gatewayProfileServers.id,
      config: gatewayProfileServers.config,
      enabled: gatewayProfileServers.enabled,
      toolPolicy: gatewayProfileServers.toolPolicy,
      mcpName: mcpServers.name,
      mcpSlug: mcpServers.slug,
      mcpCategory: mcpServers.category,
      dockerImage: mcpServers.dockerImage,
      dockerEntrypoint: mcpServers.dockerEntrypoint,
    })
    .from(gatewayProfileServers)
    .innerJoin(mcpServers, eq(gatewayProfileServers.mcpServerId, mcpServers.id))
    .where(
      and(
        eq(gatewayProfileServers.profileId, profile.id),
        eq(gatewayProfileServers.enabled, true)
      )
    );

  // Get secrets
  const secrets = await db
    .select({
      key: gatewayProfileSecrets.key,
      valueCiphertext: gatewayProfileSecrets.valueCiphertext,
      valueIv: gatewayProfileSecrets.valueIv,
      valueTag: gatewayProfileSecrets.valueTag,
      serverNames: gatewayProfileSecrets.serverNames,
    })
    .from(gatewayProfileSecrets)
    .where(eq(gatewayProfileSecrets.profileId, profile.id));

  // Build server configs
  const serverConfigs: GatewayServerConfig[] = servers.map((s) => {
    const secretKeys = secrets
      .filter((sec) => sec.serverNames.length === 0 || sec.serverNames.includes(s.mcpSlug))
      .map((sec) => sec.key);

    // Build user config from secret keys
    const properties: Record<string, { type: string; description: string }> = {};
    const required: string[] = [];

    for (const key of secretKeys) {
      properties[key] = {
        type: "string",
        description: `${s.mcpName} ${key}`,
      };
      required.push(key);
    }

    // Add non-secret config from catalog if needed
    const catalogConfig = s.config as Record<string, unknown>;
    for (const [key, value] of Object.entries(catalogConfig)) {
      if (!properties[key]) {
        properties[key] = {
          type: typeof value === "string" ? "string" : "object",
          description: `${s.mcpName} ${key}`,
        };
      }
    }

    return {
      type: "image",
      name: s.mcpSlug,
      image: s.dockerImage ?? `mcp/${s.mcpSlug}:latest`,
      title: s.mcpName,
      description: `${s.mcpName} MCP server`,
      category: s.mcpCategory ?? undefined,
      longLived: true,
      secrets: secretKeys,
      config: [
        {
          name: s.mcpSlug,
          description: `${s.mcpName} configuration`,
          type: "object",
          properties,
          required: required.length > 0 ? required : undefined,
        },
      ],
    };
  });

  return {
    version: 1,
    id: profile.id,
    name: profile.name,
    servers: serverConfigs,
    secrets: {
      default: {
        provider: "file",
        path: "/mcp/secrets",
      },
    },
  };
}

/**
 * Write gateway profile to filesystem for docker/mcp-gateway to pick up.
 * The gateway runs with --watch=true so it auto-reloads on file change.
 */
export async function writeGatewayProfile(
  userId: string,
  configDir: string = "/mcp/config/profiles"
): Promise<string | null> {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  const yaml = await import("js-yaml");

  const config = await generateGatewayProfile(userId);
  if (!config) return null;

  await fs.mkdir(configDir, { recursive: true });
  const filePath = path.join(configDir, `${config.id}.yaml`);
  const yamlContent = yaml.dump(config, { indent: 2, lineWidth: 120 });
  await fs.writeFile(filePath, yamlContent, "utf-8");

  return filePath;
}

/**
 * Delete gateway profile file.
 */
export async function deleteGatewayProfile(
  userId: string,
  configDir: string = "/mcp/config/profiles"
): Promise<void> {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");

  const db = getDb();
  const [profile] = await db
    .select({ id: gatewayProfiles.id })
    .from(gatewayProfiles)
    .where(eq(gatewayProfiles.userId, userId))
    .limit(1);

  if (!profile) return;

  const filePath = path.join(configDir, `${profile.id}.yaml`);
  try {
    await fs.unlink(filePath);
  } catch {
    // File may not exist
  }
}

/**
 * Sync all gateway profiles (called on startup or via cron).
 */
export async function syncAllGatewayProfiles(
  configDir: string = "/mcp/config/profiles"
): Promise<string[]> {
  const db = getDb();
  const profiles = await db
    .select({ id: gatewayProfiles.id, userId: gatewayProfiles.userId })
    .from(gatewayProfiles)
    .where(eq(gatewayProfiles.status, "ready"));

  const results: string[] = [];
  for (const p of profiles) {
    const path = await writeGatewayProfile(p.userId, configDir);
    if (path) results.push(path);
  }
  return results;
}

/**
 * Ensure a gateway profile exists for a user, creating it if needed.
 * Returns the profile ID.
 */
export async function ensureGatewayProfile(userId: string): Promise<string> {
  const db = getDb();

  const [existing] = await db
    .select({ id: gatewayProfiles.id })
    .from(gatewayProfiles)
    .where(eq(gatewayProfiles.userId, userId))
    .limit(1);

  if (existing) return existing.id;

  const profileId = randomUUID();
  await db.insert(gatewayProfiles).values({
    id: profileId,
    userId,
    name: "TwinMCP Gateway Profile",
    description: "Auto-created for Docker MCP support",
    status: "ready",
  });

  // Write initial profile file
  await writeGatewayProfile(userId);

  return profileId;
}

/**
 * Add an MCP server to a user's gateway profile.
 * Creates the profile if it doesn't exist.
 */
export async function addMcpToGatewayProfile(
  userId: string,
  mcpServerId: string,
  config?: Record<string, unknown>
): Promise<void> {
  const db = getDb();

  // Ensure profile exists
  const profileId = await ensureGatewayProfile(userId);

  // Get MCP catalog info
  const [mcp] = await db
    .select({
      id: mcpServers.id,
      slug: mcpServers.slug,
      name: mcpServers.name,
      category: mcpServers.category,
      dockerImage: mcpServers.dockerImage,
      dockerEntrypoint: mcpServers.dockerEntrypoint,
    })
    .from(mcpServers)
    .where(eq(mcpServers.id, mcpServerId))
    .limit(1);

  if (!mcp) throw new Error(`MCP ${mcpServerId} not found in catalog`);
  if (!mcp.dockerImage) throw new Error(`MCP ${mcp.slug} is not a Docker MCP`);

  // Check if already in profile
  const [existing] = await db
    .select({ id: gatewayProfileServers.id })
    .from(gatewayProfileServers)
    .where(
      and(
        eq(gatewayProfileServers.profileId, profileId),
        eq(gatewayProfileServers.mcpServerId, mcpServerId)
      )
    )
    .limit(1);

  if (existing) {
    // Update existing
    await db
      .update(gatewayProfileServers)
      .set({
        config: config ?? {},
        enabled: true,
        updatedAt: new Date(),
      })
      .where(eq(gatewayProfileServers.id, existing.id));
  } else {
    // Insert new
    const serverId = randomUUID();
    await db.insert(gatewayProfileServers).values({
      id: serverId,
      profileId,
      mcpServerId,
      config: config ?? {},
      enabled: true,
    });
  }

  // Re-generate profile YAML
  await writeGatewayProfile(userId);
}

/**
 * Remove an MCP server from a user's gateway profile.
 */
export async function removeMcpFromGatewayProfile(
  userId: string,
  mcpServerId: string
): Promise<void> {
  const db = getDb();

  const [profile] = await db
    .select({ id: gatewayProfiles.id })
    .from(gatewayProfiles)
    .where(eq(gatewayProfiles.userId, userId))
    .limit(1);

  if (!profile) return; // No profile, nothing to do

  await db
    .delete(gatewayProfileServers)
    .where(
      and(
        eq(gatewayProfileServers.profileId, profile.id),
        eq(gatewayProfileServers.mcpServerId, mcpServerId)
      )
    );

  // Re-generate profile YAML
  await writeGatewayProfile(userId);
}

/**
 * Update an MCP server's config in a user's gateway profile.
 */
export async function updateMcpInGatewayProfile(
  userId: string,
  mcpServerId: string,
  config: Record<string, unknown>,
  enabled?: boolean
): Promise<void> {
  const db = getDb();

  const [profile] = await db
    .select({ id: gatewayProfiles.id })
    .from(gatewayProfiles)
    .where(eq(gatewayProfiles.userId, userId))
    .limit(1);

  if (!profile) return;

  await db
    .update(gatewayProfileServers)
    .set({
      config,
      enabled: enabled ?? true,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(gatewayProfileServers.profileId, profile.id),
        eq(gatewayProfileServers.mcpServerId, mcpServerId)
      )
    );

  // Re-generate profile YAML
  await writeGatewayProfile(userId);
}