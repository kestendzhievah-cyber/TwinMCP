/**
 * API Key Repository — tenant-scoped API key operations
 */
import { eq, and, desc, sql } from "drizzle-orm";
import { apiKeys, type ApiKey } from "@/db/schema/core";
import type { KeyScope } from "@/lib/auth/key-scope";
import { BaseRepository, AdminBaseRepository } from "../base";

export class ApiKeyRepository extends BaseRepository<
  typeof apiKeys,
  ApiKey,
  typeof apiKeys.$inferInsert
> {
  protected table = apiKeys;
  protected userIdColumn = apiKeys.userId;

  protected getIdColumn() {
    return apiKeys.id;
  }

  /** Find all API keys for a user */
  async findByUser(userId: string): Promise<ApiKey[]> {
    return this.findAll({ userId, orderBy: desc(apiKeys.createdAt) });
  }

  /** Find by key hash (for authentication) */
  async findByKeyHash(keyHash: string): Promise<ApiKey | null> {
    const db = this.db();
    const rows = await db.select().from(apiKeys).where(eq(apiKeys.keyHash, keyHash)).limit(1);
    return rows[0] ?? null;
  }

  /** Find by prefix (for display) */
  async findByPrefix(userId: string, prefix: string): Promise<ApiKey | null> {
    return this.findOne(userId, eq(apiKeys.prefix, prefix));
  }

  /** Find keys by scope */
  async findByScope(userId: string, scope: KeyScope): Promise<ApiKey[]> {
    return this.findAll({ userId, where: eq(apiKeys.scope, scope) });
  }

  /** Find keys for a specific server (mcp_proxy scope) */
  async findByServer(userId: string, serverId: string): Promise<ApiKey[]> {
    return this.findAll({
      userId,
      where: and(eq(apiKeys.scope, "mcp_proxy"), eq(apiKeys.serverId, serverId)),
    });
  }

  /** Create a new API key */
  async createKey(data: {
    userId: string;
    keyHash: string;
    prefix: string;
    name?: string;
    scope?: KeyScope;
    serverId?: string;
    externalUserId?: string;
    expiresAt?: Date;
  }): Promise<ApiKey> {
    return this.create(data as any, data.userId);
  }

  /** Update last used timestamp */
  async updateLastUsed(keyId: string, userId: string): Promise<ApiKey | null> {
    return this.update(keyId, userId, { lastUsedAt: new Date() });
  }

  /** Revoke a key */
  async revoke(keyId: string, userId: string): Promise<ApiKey | null> {
    return this.update(keyId, userId, { revokedAt: new Date() });
  }

  /** Rotate a key (revoke old, create new with same metadata) */
  async rotate(
    keyId: string,
    userId: string,
    newKeyHash: string,
    newPrefix: string
  ): Promise<{ old: ApiKey | null; new: ApiKey }> {
    const old = await this.revoke(keyId, userId);
    const oldKey = await this.findById(keyId, userId);
    if (!oldKey) throw new Error("Key not found");
    const newKey = await this.createKey({
      userId,
      keyHash: newKeyHash,
      prefix: newPrefix,
      name: oldKey.name ?? undefined,
      scope: oldKey.scope,
      serverId: oldKey.serverId ?? undefined,
      externalUserId: oldKey.externalUserId ?? undefined,
    });
    return { old, new: newKey };
  }

  /** Delete expired keys (cron) */
  async deleteExpired(userId: string): Promise<number> {
    const db = this.db();
    const result = await db
      .delete(apiKeys)
      .where(
        and(
          eq(apiKeys.userId, userId),
          sql`${apiKeys.expiresAt} < now()`,
          sql`${apiKeys.expiresAt} IS NOT NULL`
        )
      )
      .returning({ id: apiKeys.id });
    return result.length;
  }
}

/** Admin repository */
export class AdminApiKeyRepository extends AdminBaseRepository<
  typeof apiKeys,
  ApiKey,
  typeof apiKeys.$inferInsert
> {
  protected table = apiKeys;
  protected userIdColumn = apiKeys.userId;

  protected getIdColumn() {
    return apiKeys.id;
  }

  async adminFindByUserId(userId: string): Promise<ApiKey[]> {
    return this.adminFindAll(eq(apiKeys.userId, userId), desc(apiKeys.createdAt));
  }

  async adminFindByHash(keyHash: string): Promise<ApiKey | null> {
    const db = this.db();
    const rows = await db.select().from(apiKeys).where(eq(apiKeys.keyHash, keyHash)).limit(1);
    return rows[0] ?? null;
  }
}

export const apiKeyRepository = new ApiKeyRepository();
export const adminApiKeyRepository = new AdminApiKeyRepository();
