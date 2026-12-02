import { type NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getDb } from "@/db";
import {
  gatewayProfiles,
  gatewayProfileSecrets,
} from "@/db/schema";
import { badRequest, notFound, serverError } from "@/lib/errors";
import { requireAdmin } from "@/lib/admin/prospects-lib";
import { encryptConfig } from "@/lib/crypto/config-encryption";
import { logAudit, clientIp } from "@/lib/audit/log";
import { writeGatewayProfile } from "@/lib/gateway/profile-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/v2/admin/clients/:id/gateway-profile/secrets — Add/update secret */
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

  const { key, value, serverNames } = body as {
    key: string;
    value: string;
    serverNames?: string[];
  };

  if (!key?.trim()) return badRequest("Clé du secret requise");
  if (!value) return badRequest("Valeur du secret requise");

  const encrypted = encryptConfig(value);

  await db.insert(gatewayProfileSecrets).values({
    id: randomUUID(),
    profileId: profile.id,
    key: key.trim(),
    valueCiphertext: encrypted.ciphertext,
    valueIv: encrypted.iv,
    valueTag: encrypted.tag,
    serverNames: serverNames ?? [],
  })
  .onConflictDoUpdate({
    target: [gatewayProfileSecrets.profileId, gatewayProfileSecrets.key],
    set: {
      valueCiphertext: encrypted.ciphertext,
      valueIv: encrypted.iv,
      valueTag: encrypted.tag,
      serverNames: serverNames ?? [],
      updatedAt: new Date(),
    },
  });

  logAudit({
    userId: clientId,
    action: "admin.gateway-profile.secret.set",
    targetType: "gateway_profile_secret",
    targetId: key,
    metadata: {
      profileId: profile.id,
      key: key.trim(),
      serverNames: serverNames ?? [],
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

/** DELETE /api/v2/admin/clients/:id/gateway-profile/secrets/:key — Delete secret */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<any> }
): Promise<NextResponse> {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;

  const { id: clientId, key } = await context.params;
  const db = getDb();

  // Get profile
  const [profile] = await db
    .select()
    .from(gatewayProfiles)
    .where(eq(gatewayProfiles.userId, clientId))
    .limit(1);
  if (!profile) return notFound("Profil gateway introuvable");

  const [secret] = await db
    .select()
    .from(gatewayProfileSecrets)
    .where(
      and(
        eq(gatewayProfileSecrets.profileId, profile.id),
        eq(gatewayProfileSecrets.key, key)
      )
    )
    .limit(1);

  if (!secret) return notFound("Secret introuvable");

  await db.delete(gatewayProfileSecrets).where(eq(gatewayProfileSecrets.id, secret.id));

  logAudit({
    userId: clientId,
    action: "admin.gateway-profile.secret.delete",
    targetType: "gateway_profile_secret",
    targetId: key,
    metadata: {
      profileId: profile.id,
      key,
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