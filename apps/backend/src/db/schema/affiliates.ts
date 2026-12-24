import { sql } from "drizzle-orm";
import { bigint, index, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { users } from "./core";

// Affiliate programme (lib/affiliates). Commissions are cash, paid by bank
// transfer: they never touch the wallet. Money is integer micro-euros, as in
// db/schema/wallet.ts. Rows outlive the accounts they refer to (accounting).

export type AffiliateStatus = "active" | "blocked";
export type PayoutStatus = "requested" | "paid" | "rejected";

export const affiliates = pgTable(
  "affiliates",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    /** The value of ?ref= in the affiliate's link. Lowercase. */
    code: text("code").notNull(),
    status: text("status").$type<AffiliateStatus>().notNull().default("active"),
    termsAcceptedAt: timestamp("terms_accepted_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("affiliates_user_idx").on(t.userId),
    uniqueIndex("affiliates_code_idx").on(t.code),
  ]
);

/** One row per ledger entry of a referred account; negative after a refund. */
export const affiliateCommissions = pgTable(
  "affiliate_commissions",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    affiliateId: text("affiliate_id")
      .notNull()
      .references(() => affiliates.id),
    referredUserId: text("referred_user_id").notNull(),
    ledgerId: text("ledger_id").notNull(),
    baseMicros: bigint("base_micros", { mode: "number" }).notNull(),
    amountMicros: bigint("amount_micros", { mode: "number" }).notNull(),
    earnedAt: timestamp("earned_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex("affiliate_commissions_ledger_idx").on(t.ledgerId),
    index("affiliate_commissions_affiliate_idx").on(t.affiliateId, t.earnedAt),
  ]
);

export const affiliatePayouts = pgTable(
  "affiliate_payouts",
  {
    id: text("id").primaryKey(),
    affiliateId: text("affiliate_id")
      .notNull()
      .references(() => affiliates.id),
    amountMicros: bigint("amount_micros", { mode: "number" }).notNull(),
    status: text("status").$type<PayoutStatus>().notNull().default("requested"),
    /** Bank transfer reference, or why it was refused. */
    reference: text("reference"),
    requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
    settledAt: timestamp("settled_at", { withTimezone: true }),
    settledBy: text("settled_by"),
  },
  (t) => [
    uniqueIndex("affiliate_payouts_open_idx")
      .on(t.affiliateId)
      .where(sql`${t.status} = 'requested'`),
    index("affiliate_payouts_affiliate_idx").on(t.affiliateId),
  ]
);
