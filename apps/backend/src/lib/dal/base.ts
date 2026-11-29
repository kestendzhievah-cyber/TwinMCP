/**
 * Data Access Layer — Tenant Isolation Helpers
 *
 * Simple utility functions to enforce tenant isolation (WHERE userId = ?)
 * on all database queries. Prevents cross-tenant data leaks (R1 in UNTANGLE.md).
 *
 * Usage:
 *   import { withTenant, tenantWhere } from "@/lib/dal";
 *   const users = await withTenant(userId, db => db.select().from(usersTable).where(tenantWhere(userId, usersTable)));
 */
import { getDb } from "@/db";
import { sql, SQL, eq, and } from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";

/** Combine tenant filter with additional conditions */
export function tenantWhere(
  userId: string,
  userIdColumn: AnyPgColumn,
  extra?: SQL<unknown> | SQL<unknown>[]
): SQL<unknown> {
  const tenant = eq(userIdColumn, userId);
  if (!extra) return tenant;
  const extras = Array.isArray(extra) ? extra : [extra];
  return and(tenant, ...extras) as SQL<unknown>;
}

/** Paginated result type */
export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

/**
 * Run a paginated query with tenant isolation.
 * Caller provides both the data query and count query.
 */
export async function paginate<T>(
  dataQuery: () => Promise<T[]>,
  countQuery: () => Promise<number>,
  page: number,
  pageSize: number
): Promise<PaginatedResult<T>> {
  const offset = (page - 1) * pageSize;
  const [data, total] = await Promise.all([
    dataQuery().then((r) => r.slice(offset, offset + pageSize)),
    countQuery(),
  ]);
  return { data, total, page, pageSize };
}

/** Helper for simple count with tenant filter */
export async function countTenant(
  userId: string,
  userIdColumn: AnyPgColumn,
  table: any,
  extraWhere?: SQL<unknown>
): Promise<number> {
  const db = getDb();
  const where = tenantWhere(userId, userIdColumn, extraWhere);
  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(table)
    .where(where);
  return Number(result[0]?.count ?? 0);
}

/** Helper for simple find by ID with tenant filter */
export async function findByIdTenant<T>(
  userId: string,
  userIdColumn: AnyPgColumn,
  idColumn: AnyPgColumn,
  table: any,
  id: string
): Promise<T | null> {
  const db = getDb();
  const where = tenantWhere(userId, userIdColumn, eq(idColumn, id));
  const rows = await db.select().from(table).where(where).limit(1);
  return (rows[0] as T) ?? null;
}

/** Helper for simple find one with tenant filter */
export async function findOneTenant<T>(
  userId: string,
  userIdColumn: AnyPgColumn,
  table: any,
  extraWhere: SQL<unknown>
): Promise<T | null> {
  const db = getDb();
  const where = tenantWhere(userId, userIdColumn, extraWhere);
  const rows = await db.select().from(table).where(where).limit(1);
  return (rows[0] as T) ?? null;
}

/** Helper for simple find all with tenant filter (no chaining - caller handles orderBy/limit/offset) */
export async function findAllTenant<T>(
  userId: string,
  userIdColumn: AnyPgColumn,
  table: any,
  extraWhere?: SQL<unknown> | SQL<unknown>[]
): Promise<T[]> {
  const db = getDb();
  const where = tenantWhere(userId, userIdColumn, extraWhere);
  return db.select().from(table).where(where) as Promise<T[]>;
}

/** Helper for simple create with tenant filter */
export async function createTenant<T>(
  userId: string,
  userIdColumn: AnyPgColumn,
  table: any,
  data: any
): Promise<T> {
  const insertData = { ...data };
  if (!insertData[userIdColumn.name]) {
    insertData[userIdColumn.name] = userId;
  }
  const db = getDb();
  const rows = await db.insert(table).values(insertData).returning();
  return rows[0] as T;
}

/** Helper for simple update with tenant filter */
export async function updateTenant<T>(
  userId: string,
  userIdColumn: AnyPgColumn,
  idColumn: AnyPgColumn,
  table: any,
  id: string,
  data: any
): Promise<T | null> {
  const db = getDb();
  const where = tenantWhere(userId, userIdColumn, eq(idColumn, id));
  const rows = await db.update(table).set(data).where(where).returning();
  return (rows[0] as T) ?? null;
}

/** Helper for simple delete with tenant filter */
export async function deleteTenant(
  userId: string,
  userIdColumn: AnyPgColumn,
  idColumn: AnyPgColumn,
  table: any,
  id: string
): Promise<boolean> {
  const db = getDb();
  const where = tenantWhere(userId, userIdColumn, eq(idColumn, id));
  const result = await db.delete(table).where(where).returning({ id: idColumn });
  return result.length > 0;
}

/**
 * Simplified Base Repository — uses the helper functions above.
 * Repositories can extend this for a consistent interface.
 */
export abstract class BaseRepository<TTable extends PgTable, TSelect = any, TInsert = any> {
  protected abstract table: TTable;
  protected abstract userIdColumn: AnyPgColumn;

  /** Get the Drizzle db instance */
  protected db() {
    return getDb();
  }

  /** Find by ID (enforces tenant ownership) */
  async findById(id: string, userId: string): Promise<TSelect | null> {
    return findByIdTenant(userId, this.userIdColumn, this.getIdColumn(), this.table, id);
  }

  /** Find one by condition (enforces tenant ownership) */
  async findOne(userId: string, where: SQL<unknown>): Promise<TSelect | null> {
    return findOneTenant(userId, this.userIdColumn, this.table, where);
  }

  /** Find all (enforces tenant ownership) - supports options object for orderBy/limit/offset */
  async findAll(opts: {
    userId: string;
    where?: SQL<unknown> | SQL<unknown>[];
    orderBy?: SQL<unknown> | SQL<unknown>[];
    limit?: number;
    offset?: number;
  }): Promise<TSelect[]> {
    const { userId, where, orderBy, limit, offset } = opts;
    const db = getDb();
    const whereClause = tenantWhere(userId, this.userIdColumn, where);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query: any = db.select().from(this.table).where(whereClause);
    if (orderBy) {
      const orders = Array.isArray(orderBy) ? orderBy : [orderBy];
      query = query.orderBy(...orders);
    }
    if (limit) query = query.limit(limit);
    if (offset) query = query.offset(offset);
    return query as Promise<TSelect[]>;
  }

  /** Create (auto-sets userId) */
  async create(data: TInsert, userId: string): Promise<TSelect> {
    return createTenant(userId, this.userIdColumn, this.table, data);
  }

  /** Update by ID (enforces tenant ownership) */
  async update(id: string, userId: string, data: Partial<TInsert>): Promise<TSelect | null> {
    return updateTenant(userId, this.userIdColumn, this.getIdColumn(), this.table, id, data);
  }

  /** Delete by ID (enforces tenant ownership) */
  async delete(id: string, userId: string): Promise<boolean> {
    return deleteTenant(userId, this.userIdColumn, this.getIdColumn(), this.table, id);
  }

  /** Abstract: each repo must define its ID column */
  protected abstract getIdColumn(): AnyPgColumn;
}

/**
 * Admin repository — bypasses tenant isolation for platform-wide operations.
 * Use ONLY in admin routes gated by requireAdmin().
 * All methods are explicitly named with "Admin" prefix.
 */
export abstract class AdminBaseRepository<
  TTable extends PgTable,
  TSelect = any,
  TInsert = any,
> extends BaseRepository<TTable, TSelect, TInsert> {
  /** Find by ID WITHOUT tenant filter (ADMIN ONLY) */
  async adminFindById(id: string): Promise<TSelect | null> {
    const db = getDb();
    const rows = await db.select().from(this.table).where(eq(this.getIdColumn(), id)).limit(1);
    return (rows[0] as TSelect) ?? null;
  }

  /** Find all WITHOUT tenant filter (ADMIN ONLY) */
  async adminFindAll(
    where?: SQL<unknown>,
    orderBy?: SQL<unknown> | SQL<unknown>[],
    limit?: number,
    offset?: number
  ): Promise<TSelect[]> {
    const db = getDb();
    // Use any for query chaining to avoid complex Drizzle type inference
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query: any = db.select().from(this.table);
    if (where) query = query.where(where);
    if (orderBy) {
      const orders = Array.isArray(orderBy) ? orderBy : [orderBy];
      query = query.orderBy(...orders);
    }
    if (limit) query = query.limit(limit);
    if (offset) query = query.offset(offset);
    return query as Promise<TSelect[]>;
  }

  /** Count WITHOUT tenant filter (ADMIN ONLY) */
  async adminCount(where?: SQL<unknown>): Promise<number> {
    const db = getDb();
    const result = await db.select({ count: sql<number>`count(*)` }).from(this.table);
    if (where) {
      const result2 = await db
        .select({ count: sql<number>`count(*)` })
        .from(this.table)
        .where(where);
      return Number(result2[0]?.count ?? 0);
    }
    return Number(result[0]?.count ?? 0);
  }

  /** Create WITHOUT tenant enforcement (ADMIN ONLY) */
  async adminCreate(data: TInsert): Promise<TSelect> {
    const db = getDb();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = await db
      .insert(this.table)
      .values(data as any)
      .returning();
    return rows[0] as TSelect;
  }

  /** Update WITHOUT tenant enforcement (ADMIN ONLY) */
  async adminUpdate(id: string, data: Partial<TInsert>): Promise<TSelect | null> {
    const db = getDb();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = await db
      .update(this.table)
      .set(data as any)
      .where(eq(this.getIdColumn(), id))
      .returning();
    return (rows[0] as TSelect) ?? null;
  }

  /** Delete WITHOUT tenant enforcement (ADMIN ONLY) */
  async adminDelete(id: string): Promise<boolean> {
    const db = getDb();
    const result = await db
      .delete(this.table)
      .where(eq(this.getIdColumn(), id))
      .returning({ id: this.getIdColumn() });
    return result.length > 0;
  }
}
