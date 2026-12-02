import { type NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getDb } from "@/db";
import {
  gatewayProfiles,
  gatewayProfileServers,
  mcpServers,
} from "@/db/schema";
import { badRequest, notFound, serverError } from "@/lib/errors";
import { requireAdmin } from "@/lib/admin/prospects-lib";
import { logAudit, clientIp } from "@/lib/audit/log";
import { writeGatewayProfile } from "@/lib/gateway/profile-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/v2/admin/clients/:id/gateway-profile/servers — Add server to gateway profile */
export async function POST(
  req: NextRequest,
  context: { params: Promise<any> }
): Promise<NextResponse> {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;

  const { id: clientId } = await context.params;
  const db = getDb();

  // Get profile
  const [profile] = await db
    .select()
    .from(gatewayProfiles)
    .where(eq(gatewayProfiles.userId, clientId))
    .limit(1);
  if (!profile) return notFound("Profil gateway introuvable");

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return badRequest("Invalid JSON");
  }

  const { mcpServerId, config, enabled, toolPolicy } = body as {
    mcpServerId: string;
    config?: Record<string, unknown>;
    enabled?: boolean;
    toolPolicy?: Record<string, unknown>;
  };

  if (!mcpServerId) return badRequest("mcpServerId requis");

  // Verify MCP exists and is a Docker MCP
  const [mcp] = await db
    .select({ id: mcpServers.id, slug: mcpServers.slug, dockerImage: mcpServers.dockerImage })
    .from(mcpServers)
    .where(eq(mcpServers.id, mcpServerId))
    .limit(1);
  if (!mcp) return notFound("MCP introuvable");
  if (!mcp.dockerImage) return badRequest("Ce MCP n'utilise pas Docker (pas de dockerImage)");

  // Check if already exists
  const [existing] = await db
    .select()
    .from(gatewayProfileServers)
    .where(
      and(
        eq(gatewayProfileServers.profileId, profile.id),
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
        enabled: enabled ?? true,
        toolPolicy: toolPolicy ?? null,
        updatedAt: new Date(),
      })
      .where(eq(gatewayProfileServers.id, existing.id));
  } else {
    // Insert new
    const serverId = randomUUID();
    await db.insert(gatewayProfileServers).values({
      id: serverId,
      profileId: profile.id,
      mcpServerId,
      config: config ?? {},
      enabled: enabled ?? true,
      toolPolicy: toolPolicy ?? null,
    });
  }

  logAudit({
    userId: clientId,
    action: "admin.gateway-profile.server.add",
    targetType: "gateway_profile_server",
    targetId: existing?.id ?? mcpServerId,
    metadata: {
      profileId: profile.id,
      mcpServerId,
      mcpSlug: mcp.slug,
      actorAdminId: admin.userId,
    },
    ip: clientIp(req),
  });

  // Sync profile to filesystem for gateway
  try {
    await writeGatewayProfile(clientId);
  } catch (syncErr) {
    console.error(`[gateway-profile] sync failed for ${clientId}:`, syncErr);
  }

  return NextResponse.json({ success: true });
}

/** DELETE /api/v2/admin/clients/:id/gateway-profile/servers/:serverId — Remove server from gateway profile */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<any> }
): Promise<NextResponse> {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;

  const { id: clientId, serverId } = await context.params;
  const db = getDb();

  // Get profile
  const [profile] = await db
    .select()
    .from(gatewayProfiles)
    .where(eq(gatewayProfiles.userId, clientId))
    .limit(1);
  if (!profile) return notFound("Profil gateway introuvable");

  // Get server details for audit
  const [server] = await db
    .select({
      id: gatewayProfileServers.id,
      mcpServerId: gatewayProfileServers.mcpServerId,
      mcpSlug: mcpServers.slug,
    })
    .from(gatewayProfileServers)
    .innerJoin(mcpServers, eq(gatewayProfileServers.mcpServerId, mcpServers.id))
    .where(
      and(
        eq(gatewayProfileServers.profileId, profile.id),
        eq(gatewayProfileServers.id, serverId)
      )
    )
    .limit(1);

  if (!server) return notFound("Serveur gateway introuvable");

  await db.delete(gatewayProfileServers).where(eq(gatewayProfileServers.id, serverId));

  logAudit({
    userId: clientId,
    action: "admin.gateway-profile.server.remove",
    targetType: "gateway_profile_server",
    targetId: serverId,
    metadata: {
      profileId: profile.id,
      mcpServerId: server.mcpServerId,
      mcpSlug: server.mcpSlug,
      actorAdminId: admin.userId,
    },
    ip: clientIp(req),
  });

  // Sync profile to filesystem for gateway
  try {
    await writeGatewayProfile(clientId);
  } catch (syncErr) {
    console.error(`[gateway-profile] sync failed for ${clientId}:`, syncErr);
  }

  return NextResponse.json({ success: true });
}