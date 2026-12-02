import { type NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getDb } from "@/db";
import {
  users,
  gatewayProfiles,
  gatewayProfileServers,
  gatewayProfileSecrets,
  mcpServers,
} from "@/db/schema";
import { badRequest, notFound, serverError } from "@/lib/errors";
import { requireAdmin } from "@/lib/admin/prospects-lib";
import { encryptConfig, decryptConfig } from "@/lib/crypto/config-encryption";
import { logAudit, clientIp } from "@/lib/audit/log";
import { writeGatewayProfile, deleteGatewayProfile } from "@/lib/gateway/profile-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/v2/admin/clients/:id/gateway-profile — Get gateway profile for a client */
export async function GET(
  req: NextRequest,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  context: { params: Promise<any> }
): Promise<NextResponse> {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;

  const { id: clientId } = await context.params;
  const db = getDb();

  // Verify client exists
  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.id, clientId)).limit(1);
  if (!user) return notFound("Client introuvable");

  // Get gateway profile
  const [profile] = await db
    .select()
    .from(gatewayProfiles)
    .where(eq(gatewayProfiles.userId, clientId))
    .limit(1);

  if (!profile) {
    return NextResponse.json({ profile: null });
  }

  // Get servers in profile
  const servers = await db
    .select({
      id: gatewayProfileServers.id,
      mcpServerId: gatewayProfileServers.mcpServerId,
      config: gatewayProfileServers.config,
      enabled: gatewayProfileServers.enabled,
      toolPolicy: gatewayProfileServers.toolPolicy,
      createdAt: gatewayProfileServers.createdAt,
      mcpName: mcpServers.name,
      mcpSlug: mcpServers.slug,
      mcpCategory: mcpServers.category,
      dockerImage: mcpServers.dockerImage,
      dockerEntrypoint: mcpServers.dockerEntrypoint,
    })
    .from(gatewayProfileServers)
    .innerJoin(mcpServers, eq(gatewayProfileServers.mcpServerId, mcpServers.id))
    .where(eq(gatewayProfileServers.profileId, profile.id));

  // Get secrets (without decrypted values)
  const secrets = await db
    .select({
      id: gatewayProfileSecrets.id,
      key: gatewayProfileSecrets.key,
      serverNames: gatewayProfileSecrets.serverNames,
      createdAt: gatewayProfileSecrets.createdAt,
    })
    .from(gatewayProfileSecrets)
    .where(eq(gatewayProfileSecrets.profileId, profile.id));

  return NextResponse.json({ profile, servers, secrets });
}

/** POST /api/v2/admin/clients/:id/gateway-profile — Create or update gateway profile */
export async function POST(
  req: NextRequest,
  context: { params: Promise<any> }
): Promise<NextResponse> {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;

  const { id: clientId } = await context.params;
  const db = getDb();

  // Verify client exists
  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.id, clientId)).limit(1);
  if (!user) return notFound("Client introuvable");

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return badRequest("Invalid JSON");
  }

  const { name, description, config, servers, secrets } = body as {
    name: string;
    description?: string;
    config?: Record<string, unknown>;
    servers?: Array<{
      mcpServerId: string;
      config?: Record<string, unknown>;
      enabled?: boolean;
      toolPolicy?: Record<string, unknown>;
    }>;
    secrets?: Array<{
      key: string;
      value: string;
      serverNames?: string[];
    }>;
  };

  if (!name?.trim()) return badRequest("Le nom du profil est requis");

  // Check if profile exists
  const [existing] = await db
    .select()
    .from(gatewayProfiles)
    .where(eq(gatewayProfiles.userId, clientId))
    .limit(1);

  let profileId: string;
  let isNew = false;

  if (existing) {
    // Update existing profile
    profileId = existing.id;
    await db
      .update(gatewayProfiles)
      .set({
        name: name.trim(),
        description: description?.trim() ?? null,
        config: config ?? {},
        status: "provisioning",
        error: null,
        updatedAt: new Date(),
      })
      .where(eq(gatewayProfiles.id, profileId));
  } else {
    // Create new profile
    profileId = randomUUID();
    await db.insert(gatewayProfiles).values({
      id: profileId,
      userId: clientId,
      name: name.trim(),
      description: description?.trim() ?? null,
      config: config ?? {},
      status: "provisioning",
    });
    isNew = true;
  }

  // Sync servers if provided
  if (servers !== undefined) {
    // Delete existing servers not in the new list
    const newServerIds = servers.map((s) => s.mcpServerId).filter(Boolean);
    if (newServerIds.length > 0) {
      await db
        .delete(gatewayProfileServers)
        .where(
          and(
            eq(gatewayProfileServers.profileId, profileId),
            // Keep servers that are in the new list
            // (we'll re-insert/upsert below)
          )
        );
    }

    // Upsert servers
    for (const s of servers) {
      if (!s.mcpServerId) continue;

      // Verify MCP exists
      const [mcp] = await db
        .select({ id: mcpServers.id })
        .from(mcpServers)
        .where(eq(mcpServers.id, s.mcpServerId))
        .limit(1);
      if (!mcp) continue;

      const serverId = randomUUID();
      await db.insert(gatewayProfileServers).values({
        id: serverId,
        profileId,
        mcpServerId: s.mcpServerId,
        config: s.config ?? {},
        enabled: s.enabled ?? true,
        toolPolicy: s.toolPolicy ?? null,
      });
    }
  }

  // Sync secrets if provided
  if (secrets !== undefined) {
    for (const s of secrets) {
      if (!s.key || !s.value) continue;

      const encrypted = encryptConfig(s.value);
      const secretId = randomUUID();

      await db.insert(gatewayProfileSecrets).values({
        id: secretId,
        profileId,
        key: s.key,
        valueCiphertext: encrypted.ciphertext,
        valueIv: encrypted.iv,
        valueTag: encrypted.tag,
        serverNames: s.serverNames ?? [],
      })
      .onConflictDoUpdate({
        target: [gatewayProfileSecrets.profileId, gatewayProfileSecrets.key],
        set: {
          valueCiphertext: encrypted.ciphertext,
          valueIv: encrypted.iv,
          valueTag: encrypted.tag,
          serverNames: s.serverNames ?? [],
          updatedAt: new Date(),
        },
      });
    }
  }

  // Update profile status to ready (gateway will pick it up)
  await db
    .update(gatewayProfiles)
    .set({
      status: "ready",
      endpointUrl: `http://mcp-gateway:8811/mcp/${profileId}`,
      updatedAt: new Date(),
    })
    .where(eq(gatewayProfiles.id, profileId));

  // Audit log
  logAudit({
    userId: clientId,
    action: isNew ? "admin.gateway-profile.create" : "admin.gateway-profile.update",
    targetType: "gateway_profile",
    targetId: profileId,
    metadata: {
      name: name.trim(),
      serverCount: servers?.length ?? 0,
      secretCount: secrets?.length ?? 0,
      actorAdminId: admin.userId,
    },
    ip: clientIp(req),
  });

  // Sync profile to filesystem for gateway (runs with --watch=true)
  try {
    await writeGatewayProfile(clientId);
  } catch (syncErr) {
    console.error(`[gateway-profile] sync failed for ${clientId}:`, syncErr);
    // Don't fail the request — gateway will pick up on next watch cycle
  }

  return NextResponse.json({ profileId, status: "ready" });
}

/** DELETE /api/v2/admin/clients/:id/gateway-profile — Delete gateway profile */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<any> }
): Promise<NextResponse> {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;

  const { id: clientId } = await context.params;
  const db = getDb();

  const [profile] = await db
    .select()
    .from(gatewayProfiles)
    .where(eq(gatewayProfiles.userId, clientId))
    .limit(1);

  if (!profile) return notFound("Profil gateway introuvable");

  // Delete cascades to servers and secrets via FK
  await db.delete(gatewayProfiles).where(eq(gatewayProfiles.id, profile.id));

  logAudit({
    userId: clientId,
    action: "admin.gateway-profile.delete",
    targetType: "gateway_profile",
    targetId: profile.id,
    metadata: {
      name: profile.name,
      actorAdminId: admin.userId,
    },
    ip: clientIp(req),
  });

  // Remove profile from filesystem
  try {
    await deleteGatewayProfile(clientId);
  } catch (syncErr) {
    console.error(`[gateway-profile] delete sync failed for ${clientId}:`, syncErr);
  }

  return NextResponse.json({ success: true });
}