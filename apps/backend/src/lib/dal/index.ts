/**
 * Data Access Layer — Main Export
 *
 * Import repositories from here:
 *   import { userRepository, serverRepository, ... } from "@/lib/dal";
 *
 * All repositories enforce tenant isolation automatically.
 * Admin repositories (adminUserRepository, etc.) bypass tenant checks —
 * use ONLY in admin routes gated by requireAdmin().
 */
export * from "./base";
export { userRepository } from "./repositories/users";
export { serverRepository, adminServerRepository } from "./repositories/servers";
export { mcpServerRepository, adminMcpServerRepository } from "./repositories/mcp-servers";
export { userServerRepository, adminUserServerRepository } from "./repositories/user-servers";
export { apiKeyRepository, adminApiKeyRepository } from "./repositories/api-keys";

/**
 * Transaction helper — run multiple operations in a single transaction.
 * Usage:
 *   await transaction(async (tx) => {
 *     await userRepository.create({ ... }, userId, tx);
 *     await serverRepository.create({ ... }, userId, tx);
 *   });
 */
import { getDb } from "@/db";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";

export async function transaction<T>(
  fn: (tx: PostgresJsDatabase<typeof schema>) => Promise<T>
): Promise<T> {
  const db = getDb();
  return db.transaction(fn);
}

/**
 * Read-only replica helper (if read replicas are configured).
 * Currently returns the primary — swap for replica when available.
 */
export function readOnlyDb() {
  return getDb();
}
