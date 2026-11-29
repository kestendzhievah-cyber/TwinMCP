/**
 * MCP Server Repository — catalogue operations (public + tenant-scoped for published)
 */
import { eq, and, desc, asc, sql, or, ilike, inArray } from "drizzle-orm";
import { mcpServers, type McpServer } from "@/db/schema/platform";
import { BaseRepository, AdminBaseRepository } from "../base";

export class McpServerRepository extends BaseRepository<
  typeof mcpServers,
  McpServer,
  typeof mcpServers.$inferInsert
> {
  protected table = mcpServers;
  // mcpServers is a catalogue table — not tenant-scoped by default
  // But we use publishedByUserId for tenant-scoped operations on user-published MCPs
  protected userIdColumn = mcpServers.publishedByUserId;

  protected getIdColumn() {
    return mcpServers.id;
  }

  /** Get public catalogue MCPs (official + public user-published) */
  async findPublicCatalogue(category?: string, limit: number = 100): Promise<McpServer[]> {
    const db = this.db();
    let query = db
      .select()
      .from(mcpServers)
      .where(and(eq(mcpServers.isPublic, true), eq(mcpServers.isOfficial, false)))
      .orderBy(asc(mcpServers.name))
      .limit(limit);

    if (category) {
      query = db
        .select()
        .from(mcpServers)
        .where(
          and(
            eq(mcpServers.isPublic, true),
            eq(mcpServers.category, category),
            eq(mcpServers.isOfficial, false)
          )
        )
        .orderBy(asc(mcpServers.name))
        .limit(limit);
    }
    return query;
  }

  /** Get official MCPs */
  async findOfficial(): Promise<McpServer[]> {
    const db = this.db();
    return db
      .select()
      .from(mcpServers)
      .where(and(eq(mcpServers.isOfficial, true), eq(mcpServers.isPublic, true)))
      .orderBy(asc(mcpServers.name));
  }

  /** Find by slug (public) */
  async findBySlug(slug: string): Promise<McpServer | null> {
    const db = this.db();
    const rows = await db.select().from(mcpServers).where(eq(mcpServers.slug, slug)).limit(1);
    return rows[0] ?? null;
  }

  /** Find by ID (public) */
  async findByIdPublic(id: string): Promise<McpServer | null> {
    const db = this.db();
    const rows = await db.select().from(mcpServers).where(eq(mcpServers.id, id)).limit(1);
    return rows[0] ?? null;
  }

  /** Get MCPs published by a user (tenant-scoped) */
  async findByPublisher(publisherId: string): Promise<McpServer[]> {
    return this.findAll({ userId: publisherId, orderBy: desc(mcpServers.createdAt) });
  }

  /** Search MCPs by name/description */
  async search(query: string, includePrivate = false, userId?: string): Promise<McpServer[]> {
    const db = this.db();
    const conditions = [
      eq(mcpServers.isPublic, true),
      or(ilike(mcpServers.name, `%${query}%`), ilike(mcpServers.description, `%${query}%`)),
    ];
    if (userId && !includePrivate) {
      conditions.push(
        or(eq(mcpServers.publishedByUserId, userId), eq(mcpServers.isOfficial, true))
      );
    }
    return db
      .select()
      .from(mcpServers)
      .where(and(...conditions))
      .orderBy(asc(mcpServers.name))
      .limit(50);
  }

  /** Get MCPs by category */
  async findByCategory(category: string): Promise<McpServer[]> {
    const db = this.db();
    return db
      .select()
      .from(mcpServers)
      .where(and(eq(mcpServers.category, category), eq(mcpServers.isPublic, true)))
      .orderBy(asc(mcpServers.name));
  }

  /** Create a new MCP (user-published) */
  async createUserMcp(
    publisherId: string,
    data: Omit<typeof mcpServers.$inferInsert, "publishedByUserId" | "isOfficial" | "isPublic">
  ): Promise<McpServer> {
    return this.create(
      { ...data, publishedByUserId: publisherId, isOfficial: false, isPublic: true } as any,
      publisherId
    );
  }

  /** Update MCP (only by publisher or admin) */
  async updateByPublisher(
    id: string,
    publisherId: string,
    data: Partial<typeof mcpServers.$inferInsert>
  ): Promise<McpServer | null> {
    return this.update(id, publisherId, data);
  }
}

/** Admin repository for catalogue management */
export class AdminMcpServerRepository extends AdminBaseRepository<
  typeof mcpServers,
  McpServer,
  typeof mcpServers.$inferInsert
> {
  protected table = mcpServers;
  protected userIdColumn = mcpServers.publishedByUserId;

  protected getIdColumn() {
    return mcpServers.id;
  }

  /** Get all MCPs (admin) with pagination */
  async adminFindAllPaginated(limit: number = 100, offset: number = 0): Promise<McpServer[]> {
    const db = this.db();
    return db
      .select()
      .from(mcpServers)
      .orderBy(desc(mcpServers.createdAt))
      .limit(limit)
      .offset(offset);
  }

  /** Count all MCPs (admin) */
  async adminCountAll(): Promise<number> {
    const db = this.db();
    const result = await db.select({ count: sql<number>`count(*)` }).from(mcpServers);
    return Number(result[0]?.count ?? 0);
  }

  /** Toggle public visibility (admin) */
  async adminTogglePublic(id: string, isPublic: boolean): Promise<McpServer | null> {
    return this.adminUpdate(id, { isPublic });
  }

  /** Toggle official status (admin) */
  async adminToggleOfficial(id: string, isOfficial: boolean): Promise<McpServer | null> {
    return this.adminUpdate(id, { isOfficial });
  }

  /** Retire/unpublish deprecated MCPs (admin) */
  async adminRetire(slugs: string[]): Promise<number> {
    const db = this.db();
    const result = await db
      .update(mcpServers)
      .set({ isPublic: false })
      .where(and(inArray(mcpServers.slug, slugs), eq(mcpServers.isOfficial, true)))
      .returning({ id: mcpServers.id });
    return result.length;
  }
}

export const mcpServerRepository = new McpServerRepository();
export const adminMcpServerRepository = new AdminMcpServerRepository();
