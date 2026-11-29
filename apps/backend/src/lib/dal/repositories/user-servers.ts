/**
 * User Server Repository — installed MCPs on user's servers (tenant-scoped)
 */
import { eq, and, desc, sql } from "drizzle-orm";
import { userServers, servers, mcpServers, type UserServer } from "@/db/schema/platform";
import { BaseRepository, AdminBaseRepository } from "../base";

export class UserServerRepository extends BaseRepository<
  typeof userServers,
  UserServer,
  typeof userServers.$inferInsert
> {
  protected table = userServers;
  protected userIdColumn = userServers.userId;

  protected getIdColumn() {
    return userServers.id;
  }

  /** Find all installed MCPs for a user */
  async findByUser(userId: string): Promise<UserServer[]> {
    return this.findAll({ userId, orderBy: desc(userServers.installedAt) });
  }

  /** Find installed MCPs for a specific server */
  async findByServer(serverId: string, userId: string): Promise<UserServer[]> {
    return this.findAll({ userId, where: eq(userServers.serverId, serverId) });
  }

  /** Find a specific MCP on a specific server */
  async findByServerAndMcp(
    serverId: string,
    mcpServerId: string,
    userId: string
  ): Promise<UserServer | null> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return this.findOne(
      userId,
      and(eq(userServers.serverId, serverId), eq(userServers.mcpServerId, mcpServerId)) as any
    );
  }

  /** Find by userServerId (the install ID) */
  async findByUserServerId(userServerId: string, userId: string): Promise<UserServer | null> {
    return this.findById(userServerId, userId);
  }

  /** Get installed MCPs with MCP catalogue details */
  async findWithMcpDetails(
    userId: string,
    serverId?: string
  ): Promise<(UserServer & { mcp: typeof mcpServers.$inferSelect })[]> {
    const db = this.db();
    const where = serverId
      ? and(eq(userServers.userId, userId), eq(userServers.serverId, serverId))
      : eq(userServers.userId, userId);

    const rows = await db
      .select({
        id: userServers.id,
        userId: userServers.userId,
        serverId: userServers.serverId,
        mcpServerId: userServers.mcpServerId,
        configCiphertext: userServers.configCiphertext,
        configIv: userServers.configIv,
        configTag: userServers.configTag,
        enabled: userServers.enabled,
        endpointUrl: userServers.endpointUrl,
        bridgePort: userServers.bridgePort,
        endpointTokenCiphertext: userServers.endpointTokenCiphertext,
        endpointTokenIv: userServers.endpointTokenIv,
        endpointTokenTag: userServers.endpointTokenTag,
        toolPolicy: userServers.toolPolicy,
        installedAt: userServers.installedAt,
        mcp: mcpServers,
      })
      .from(userServers)
      .innerJoin(mcpServers, eq(userServers.mcpServerId, mcpServers.id))
      .where(where)
      .orderBy(desc(userServers.installedAt));

    // Map the nested result to flatten mcp
    return rows.map((r) => ({
      ...r,
      mcp: r.mcp,
    })) as (UserServer & { mcp: typeof mcpServers.$inferSelect })[];
  }

  /** Get installed MCPs with server + MCP details */
  async findWithFullDetails(
    userId: string
  ): Promise<
    (UserServer & { server: typeof servers.$inferSelect; mcp: typeof mcpServers.$inferSelect })[]
  > {
    const db = this.db();
    const rows = await db
      .select({
        id: userServers.id,
        userId: userServers.userId,
        serverId: userServers.serverId,
        mcpServerId: userServers.mcpServerId,
        configCiphertext: userServers.configCiphertext,
        configIv: userServers.configIv,
        configTag: userServers.configTag,
        enabled: userServers.enabled,
        endpointUrl: userServers.endpointUrl,
        bridgePort: userServers.bridgePort,
        endpointTokenCiphertext: userServers.endpointTokenCiphertext,
        endpointTokenIv: userServers.endpointTokenIv,
        endpointTokenTag: userServers.endpointTokenTag,
        toolPolicy: userServers.toolPolicy,
        installedAt: userServers.installedAt,
        server: servers,
        mcp: mcpServers,
      })
      .from(userServers)
      .innerJoin(servers, eq(userServers.serverId, servers.id))
      .innerJoin(mcpServers, eq(userServers.mcpServerId, mcpServers.id))
      .where(eq(userServers.userId, userId))
      .orderBy(desc(userServers.installedAt));

    return rows.map((r) => ({
      ...r,
      server: r.server,
      mcp: r.mcp,
    })) as (UserServer & {
      server: typeof servers.$inferSelect;
      mcp: typeof mcpServers.$inferSelect;
    })[];
  }

  /** Install an MCP on a server */
  async install(data: {
    userId: string;
    serverId: string;
    mcpServerId: string;
    configCiphertext?: string;
    configIv?: string;
    configTag?: string;
    endpointUrl?: string;
    bridgePort?: number;
    endpointTokenCiphertext?: string;
    endpointTokenIv?: string;
    endpointTokenTag?: string;
    toolPolicy?: (typeof userServers.$inferInsert)["toolPolicy"];
  }): Promise<UserServer> {
    return this.create(data as any, data.userId);
  }

  /** Update installed MCP config */
  async updateConfig(
    userServerId: string,
    userId: string,
    data: {
      configCiphertext?: string;
      configIv?: string;
      configTag?: string;
      endpointUrl?: string;
      bridgePort?: number;
      endpointTokenCiphertext?: string;
      endpointTokenIv?: string;
      endpointTokenTag?: string;
      toolPolicy?: (typeof userServers.$inferInsert)["toolPolicy"];
      enabled?: boolean;
    }
  ): Promise<UserServer | null> {
    return this.update(userServerId, userId, { ...data, updatedAt: new Date() } as any);
  }

  /** Enable/disable an installed MCP */
  async setEnabled(
    userServerId: string,
    userId: string,
    enabled: boolean
  ): Promise<UserServer | null> {
    return this.update(userServerId, userId, { enabled, updatedAt: new Date() } as any);
  }

  /** Update tool policy */
  async updateToolPolicy(
    userServerId: string,
    userId: string,
    policy: (typeof userServers.$inferInsert)["toolPolicy"]
  ): Promise<UserServer | null> {
    return this.update(userServerId, userId, { toolPolicy: policy, updatedAt: new Date() } as any);
  }

  /** Uninstall an MCP */
  async uninstall(userServerId: string, userId: string): Promise<boolean> {
    return this.delete(userServerId, userId);
  }

  /** Count installed MCPs per server for a user */
  async countByServer(userId: string): Promise<Record<string, number>> {
    const db = this.db();
    const results = await db
      .select({
        serverId: userServers.serverId,
        count: sql<number>`count(*)`,
      })
      .from(userServers)
      .where(eq(userServers.userId, userId))
      .groupBy(userServers.serverId);
    return Object.fromEntries(results.map((r) => [r.serverId, Number(r.count)]));
  }
}

/** Admin repository for user server operations */
export class AdminUserServerRepository extends AdminBaseRepository<
  typeof userServers,
  UserServer,
  typeof userServers.$inferInsert
> {
  protected table = userServers;
  protected userIdColumn = userServers.userId;

  protected getIdColumn() {
    return userServers.id;
  }

  /** Get all user servers for a specific user (admin) */
  async adminFindByUserId(userId: string): Promise<UserServer[]> {
    return this.adminFindAll(eq(userServers.userId, userId), desc(userServers.installedAt));
  }

  /** Get all user servers for a specific server (admin) */
  async adminFindByServerId(serverId: string): Promise<UserServer[]> {
    return this.adminFindAll(eq(userServers.serverId, serverId), desc(userServers.installedAt));
  }

  /** Admin update (bypass tenant) */
  async adminUpdateConfig(
    userServerId: string,
    data: Partial<typeof userServers.$inferInsert>
  ): Promise<UserServer | null> {
    return this.adminUpdate(userServerId, data);
  }
}

export const userServerRepository = new UserServerRepository();
export const adminUserServerRepository = new AdminUserServerRepository();
