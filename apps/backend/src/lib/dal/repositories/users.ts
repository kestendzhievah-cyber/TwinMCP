/**
 * User Repository — tenant-scoped user operations
 */
import { eq, or, ilike, desc, sql } from "drizzle-orm";
import { users } from "@/db/schema/core";
import { BaseRepository } from "../base";

export class UserRepository extends BaseRepository<
  typeof users,
  typeof users.$inferSelect,
  typeof users.$inferInsert
> {
  protected table = users;
  protected userIdColumn = users.id; // users table uses id as PK, which is also the userId

  protected getIdColumn() {
    return users.id;
  }

  /** Find by email (tenant-scoped - though email is unique globally) */
  async findByEmail(email: string): Promise<typeof users.$inferSelect | null> {
    const db = this.db();
    const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return rows[0] ?? null;
  }

  /** Find by Stripe customer ID */
  async findByStripeCustomerId(customerId: string): Promise<typeof users.$inferSelect | null> {
    const db = this.db();
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.stripeCustomerId, customerId))
      .limit(1);
    return rows[0] ?? null;
  }

  /** Find by Stripe subscription ID */
  async findByStripeSubscriptionId(subId: string): Promise<typeof users.$inferSelect | null> {
    const db = this.db();
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.stripeSubscriptionId, subId))
      .limit(1);
    return rows[0] ?? null;
  }

  /** Update plan and subscription info */
  async updatePlan(
    userId: string,
    data: {
      plan?: (typeof users.$inferSelect)["plan"];
      stripeCustomerId?: string;
      stripeSubscriptionId?: string;
      subscriptionStatus?: string;
      currentPeriodEnd?: Date | null;
      cancelAtPeriodEnd?: boolean;
    }
  ): Promise<typeof users.$inferSelect | null> {
    return this.update(userId, userId, data);
  }

  /** Increment quota used */
  async incrementQuota(
    userId: string,
    amount: number = 1
  ): Promise<typeof users.$inferSelect | null> {
    const db = this.db();
    const rows = await db
      .update(users)
      .set({ quotaUsed: sql`${users.quotaUsed} + ${amount}` })
      .where(eq(users.id, userId))
      .returning();
    return rows[0] ?? null;
  }

  /** Reset quota (called by cron) */
  async resetQuota(userId: string): Promise<typeof users.$inferSelect | null> {
    return this.update(userId, userId, { quotaUsed: 0, quotaResetAt: new Date() });
  }

  /** Mark onboarding as completed */
  async completeOnboarding(userId: string): Promise<typeof users.$inferSelect | null> {
    return this.update(userId, userId, { onboardingCompletedAt: new Date() });
  }

  /** Search users by name/email (admin use) */
  async search(query: string, limit: number = 20): Promise<(typeof users.$inferSelect)[]> {
    const db = this.db();
    return db
      .select()
      .from(users)
      .where(or(ilike(users.name, `%${query}%`), ilike(users.email, `%${query}%`)))
      .orderBy(desc(users.createdAt))
      .limit(limit);
  }

  /** Get users needing quota reset (for cron) */
  async getUsersForQuotaReset(limit: number = 100): Promise<(typeof users.$inferSelect)[]> {
    const db = this.db();
    return db
      .select()
      .from(users)
      .where(or(eq(users.plan, "free"), eq(users.plan, "pro")))
      .limit(limit);
  }
}

export const userRepository = new UserRepository();
