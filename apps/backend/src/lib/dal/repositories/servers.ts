/**
 * Server Repository — tenant-scoped server operations
 */
import { eq, and, desc, asc, sql } from "drizzle-orm";
import { servers, type Server, type ServerStatus, type BoxSize } from "@/db/schema/platform";
import { BaseRepository, AdminBaseRepository } from "../base";

export class ServerRepository extends BaseRepository<
  typeof servers,
  Server,
  typeof servers.$inferInsert
> {
  protected table = servers;
  protected userIdColumn = servers.userId;

  protected getIdColumn() {
    return servers.id;
  }

  /** Find all servers for a user, ordered by creation date */
  async findByUser(userId: string): Promise<Server[]> {
    return this.findAll({ userId, orderBy: desc(servers.createdAt) });
  }

  /** Find server by slug (tenant-scoped) */
  async findBySlug(userId: string, slug: string): Promise<Server | null> {
    return this.findOne(userId, eq(servers.slug, slug));
  }

  /** Find servers by status */
  async findByStatus(userId: string, status: ServerStatus): Promise<Server[]> {
    return this.findAll({ userId, where: eq(servers.status, status) });
  }

  /** Find running servers */
  async findRunning(userId: string): Promise<Server[]> {
    return this.findByStatus(userId, "running");
  }

  /** Update server status */
  async updateStatus(
    serverId: string,
    userId: string,
    status: ServerStatus
  ): Promise<Server | null> {
    return this.update(serverId, userId, { status, updatedAt: new Date() });
  }

  /** Update server heartbeat */
  async updateHeartbeat(serverId: string, userId: string): Promise<Server | null> {
    return this.update(serverId, userId, { lastHeartbeatAt: new Date(), updatedAt: new Date() });
  }

  /** Update box info after provisioning */
  async updateBoxInfo(
    serverId: string,
    userId: string,
    data: {
      boxId?: string;
      boxSize?: BoxSize;
      region?: string;
      endpointUrl?: string;
    }
  ): Promise<Server | null> {
    return this.update(serverId, userId, { ...data, updatedAt: new Date() });
  }

  /** Get servers with their installed MCPs count */
  async findWithMcpCount(userId: string): Promise<(Server & { mcpCount: number })[]> {
    const db = this.db();
    const userServers = await import("@/db/schema/platform").then((m) => m.userServers);
    const rows = await db
      .select({
        id: servers.id,
        userId: servers.userId,
        name: servers.name,
        slug: servers.slug,
        hostType: servers.hostType,
        boxId: servers.boxId,
        boxSize: servers.boxSize,
        region: servers.region,
        endpointUrl: servers.endpointUrl,
        status: servers.status,
        lastHeartbeatAt: servers.lastHeartbeatAt,
        createdAt: servers.createdAt,
        updatedAt: servers.updatedAt,
        mcpCount: sql<number>`count(${userServers.id})`.as("mcp_count"),
      })
      .from(servers)
      .leftJoin(userServers, eq(userServers.serverId, servers.id))
      .where(eq(servers.userId, userId))
      .groupBy(servers.id)
      .orderBy(desc(servers.createdAt));
    return rows as (Server & { mcpCount: number })[];
  }

  /** Find stuck provisioning servers (for repair cron) */
  async findStuckProvisioning(olderThanMs: number = 300000): Promise<Server[]> {
    const db = this.db();
    const cutoff = new Date(Date.now() - olderThanMs);
    return db
      .select()
      .from(servers)
      .where(and(eq(servers.status, "provisioning"), sql`${servers.createdAt} < ${cutoff}`))
      .orderBy(asc(servers.createdAt));
  }
}

/** Admin repository for platform-wide server operations */
export class AdminServerRepository extends AdminBaseRepository<
  typeof servers,
  Server,
  typeof servers.$inferInsert
> {
  protected table = servers;
  protected userIdColumn = servers.userId;

  protected getIdColumn() {
    return servers.id;
  }

  /** Get all servers across all users (admin) */
  async adminFindAllWithUsers(
    limit: number = 100,
    offset: number = 0
  ): Promise<(Server & { userEmail: string })[]> {
    const db = this.db();
    const userTable = await import("@/db/schema/core").then((m) => m.users);
    const rows = await db
      .select({
        id: servers.id,
        userId: servers.userId,
        name: servers.name,
        slug: servers.slug,
        hostType: servers.hostType,
        boxId: servers.boxId,
        boxSize: servers.boxSize,
        region: servers.region,
        endpointUrl: servers.endpointUrl,
        status: servers.status,
        lastHeartbeatAt: servers.lastHeartbeatAt,
        createdAt: servers.createdAt,
        updatedAt: servers.updatedAt,
        userEmail: userTable.email,
      })
      .from(servers)
      .leftJoin(userTable, eq(servers.userId, userTable.id))
      .orderBy(desc(servers.createdAt))
      .limit(limit)
      .offset(offset);
    return rows as (Server & { userEmail: string })[];
  }

  /** Count all servers (admin) */
  async adminCountAll(): Promise<number> {
    const db = this.db();
    const result = await db.select({ count: sql<number>`count(*)` }).from(servers);
    return Number(result[0]?.count ?? 0);
  }

  /** Find servers by user ID (admin) */
  async adminFindByUserId(userId: string): Promise<Server[]> {
    return this.adminFindAll(eq(servers.userId, userId), desc(servers.createdAt));
  }

  /** Find servers needing health reconciliation */
  async adminFindForHealthReconcile(limit: number = 50): Promise<Server[]> {
    return this.adminFindAll(eq(servers.status, "running"), asc(servers.lastHeartbeatAt), limit);
  }
}

export const serverRepository = new ServerRepository();
export const adminServerRepository = new AdminServerRepository();
