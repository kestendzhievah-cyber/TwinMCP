import { randomInt, randomUUID } from "node:crypto";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { affiliateCommissions, affiliatePayouts, affiliates } from "@/db/schema/affiliates";
import type { Tx } from "@/lib/wallet/ledger";
import { AFFILIATE, affiliateBalance, canRequestPayout, type AffiliateBalance } from "./program";

// Storage of the affiliate programme. Server-only.
//
// How a referral is known: the link's ?ref=<code> already travels to the
// sign-up form and is saved once, on the new account, as
// users.metadata.attribution.ref (lib/analytics/attribution.ts). Nothing is
// stored on the visitor's device.
//
// How a commission is known: it is derived from the credit ledger, the one
// record of paid money (net of VAT). syncCommissions() copies every paid
// top-up, refund and dispute of a referred account into affiliate_commissions,
// once per ledger row, so it can run at any time and any number of times.

const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function newAffiliateCode(): string {
  return Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
}

type Db = ReturnType<typeof getDb> | Tx;

/**
 * Record the commissions not recorded yet, for one referred account or for all.
 * An account counts only if it was created after the affiliate joined, and is
 * not the affiliate's own.
 */
export async function syncCommissions(
  only: { referredUserId?: string; affiliateId?: string } = {},
  db: Db = getDb()
): Promise<void> {
  await db.execute(sql`
    insert into affiliate_commissions
      (affiliate_id, referred_user_id, ledger_id, base_micros, amount_micros, earned_at)
    select a.id, u.id, l.id, l.delta_micros,
           round(l.delta_micros * ${AFFILIATE.commissionPct}::numeric / 100)::bigint,
           l.created_at
    from affiliates a
    join users u
      on lower(u.metadata->'attribution'->>'ref') = a.code
     and u.id <> a.user_id
     and u.created_at >= a.created_at
    join credit_ledger l on l.user_id = u.id
    where l.bucket = 'paid'
      and (l.kind in ('topup', 'auto_recharge', 'clawback')
           or (l.kind = 'adjustment' and l.units->>'source' = 'dispute_won'))
      ${only.referredUserId ? sql`and u.id = ${only.referredUserId}` : sql``}
      ${only.affiliateId ? sql`and a.id = ${only.affiliateId}` : sql``}
    on conflict (ledger_id) do nothing
  `);
}

export type AffiliateRow = typeof affiliates.$inferSelect;
export type PayoutRow = typeof affiliatePayouts.$inferSelect;

export async function getAffiliate(userId: string): Promise<AffiliateRow | null> {
  const [row] = await getDb()
    .select()
    .from(affiliates)
    .where(eq(affiliates.userId, userId))
    .limit(1);
  return row ?? null;
}

/** Join the programme, or return the existing membership. */
export async function joinProgram(userId: string): Promise<AffiliateRow> {
  // Retries only on the (very unlikely) clash with another affiliate's code.
  for (let i = 0; i < 5; i++) {
    await getDb()
      .insert(affiliates)
      .values({ id: randomUUID(), userId, code: newAffiliateCode() })
      .onConflictDoNothing();
    const row = await getAffiliate(userId);
    if (row) return row;
  }
  throw new Error("could not allocate an affiliate code");
}

async function readBalance(affiliateId: string, db: Db): Promise<AffiliateBalance> {
  const [rows, [paid]] = await Promise.all([
    db
      .select({
        amountMicros: affiliateCommissions.amountMicros,
        earnedAt: affiliateCommissions.earnedAt,
      })
      .from(affiliateCommissions)
      .where(eq(affiliateCommissions.affiliateId, affiliateId)),
    db
      .select({ total: sql<string>`coalesce(sum(${affiliatePayouts.amountMicros}), 0)` })
      .from(affiliatePayouts)
      .where(
        and(eq(affiliatePayouts.affiliateId, affiliateId), ne(affiliatePayouts.status, "rejected"))
      ),
  ]);
  return affiliateBalance(rows, Number(paid?.total ?? 0), new Date());
}

export interface ReferralLine {
  joinedAt: Date;
  /** Net amount this account has topped up, excl. VAT. */
  baseMicros: number;
  commissionMicros: number;
}

export interface AffiliateOverview {
  affiliate: AffiliateRow;
  balance: AffiliateBalance;
  /** Newest first; no name and no address (the referred person's data). */
  referrals: ReferralLine[];
  payouts: PayoutRow[];
}

export async function getOverview(affiliate: AffiliateRow): Promise<AffiliateOverview> {
  const db = getDb();
  await syncCommissions({ affiliateId: affiliate.id });
  const [balance, referrals, payouts] = await Promise.all([
    readBalance(affiliate.id, db),
    db.execute<{ joined_at: string; base: string; commission: string }>(sql`
      select u.created_at as joined_at,
             coalesce(sum(c.base_micros), 0) as base,
             coalesce(sum(c.amount_micros), 0) as commission
      from users u
      left join affiliate_commissions c
        on c.referred_user_id = u.id and c.affiliate_id = ${affiliate.id}
      where lower(u.metadata->'attribution'->>'ref') = ${affiliate.code}
        and u.id is distinct from ${affiliate.userId}
        and u.created_at >= (select created_at from affiliates where id = ${affiliate.id})
      group by u.id, u.created_at
      order by u.created_at desc
      limit 200
    `),
    db
      .select()
      .from(affiliatePayouts)
      .where(eq(affiliatePayouts.affiliateId, affiliate.id))
      .orderBy(desc(affiliatePayouts.requestedAt)),
  ]);
  return {
    affiliate,
    balance,
    referrals: referrals.map((r) => ({
      joinedAt: new Date(r.joined_at),
      baseMicros: Number(r.base),
      commissionMicros: Number(r.commission),
    })),
    payouts,
  };
}

export type PayoutRequest =
  | { ok: true; payout: PayoutRow }
  | { ok: false; reason: "not_affiliate" | "blocked" | "already_requested" | "below_minimum" };

/** Ask for everything available. Serialised per affiliate, so it cannot be paid twice. */
export async function requestPayout(userId: string): Promise<PayoutRequest> {
  return getDb().transaction(async (tx): Promise<PayoutRequest> => {
    const [a] = await tx
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .for("update");
    if (!a) return { ok: false, reason: "not_affiliate" };
    if (a.status !== "active") return { ok: false, reason: "blocked" };
    const [open] = await tx
      .select({ id: affiliatePayouts.id })
      .from(affiliatePayouts)
      .where(and(eq(affiliatePayouts.affiliateId, a.id), eq(affiliatePayouts.status, "requested")))
      .limit(1);
    if (open) return { ok: false, reason: "already_requested" };
    await syncCommissions({ affiliateId: a.id }, tx);
    const { availableMicros } = await readBalance(a.id, tx);
    if (!canRequestPayout(availableMicros)) return { ok: false, reason: "below_minimum" };
    const [payout] = await tx
      .insert(affiliatePayouts)
      .values({ id: randomUUID(), affiliateId: a.id, amountMicros: availableMicros })
      .returning();
    return { ok: true, payout };
  });
}

/** Admin: record the bank transfer, or refuse. False when it was already settled. */
export async function settlePayout(input: {
  id: string;
  status: "paid" | "rejected";
  reference: string | null;
  adminId: string;
}): Promise<boolean> {
  const rows = await getDb()
    .update(affiliatePayouts)
    .set({
      status: input.status,
      reference: input.reference,
      settledAt: new Date(),
      settledBy: input.adminId,
    })
    .where(and(eq(affiliatePayouts.id, input.id), eq(affiliatePayouts.status, "requested")))
    .returning({ id: affiliatePayouts.id });
  return rows.length > 0;
}

export async function setAffiliateStatus(
  id: string,
  status: AffiliateRow["status"]
): Promise<boolean> {
  const rows = await getDb()
    .update(affiliates)
    .set({ status })
    .where(eq(affiliates.id, id))
    .returning({ id: affiliates.id });
  return rows.length > 0;
}

export interface AdminAffiliate {
  id: string;
  code: string;
  status: AffiliateRow["status"];
  email: string | null;
  createdAt: Date;
  referrals: number;
  baseMicros: number;
  commissionMicros: number;
  paidMicros: number;
}

export interface AdminPayout {
  id: string;
  code: string;
  email: string | null;
  amountMicros: number;
  status: PayoutRow["status"];
  reference: string | null;
  requestedAt: Date;
}

export async function listForAdmin(): Promise<{
  affiliates: AdminAffiliate[];
  payouts: AdminPayout[];
}> {
  await syncCommissions();
  const db = getDb();
  const [rows, payouts] = await Promise.all([
    db.execute<Record<string, string | null>>(sql`
      select a.id, a.code, a.status, a.created_at, u.email,
        (select count(*) from users r
          where lower(r.metadata->'attribution'->>'ref') = a.code
            and r.id is distinct from a.user_id and r.created_at >= a.created_at) as referrals,
        (select coalesce(sum(base_micros), 0) from affiliate_commissions c
          where c.affiliate_id = a.id) as base,
        (select coalesce(sum(amount_micros), 0) from affiliate_commissions c
          where c.affiliate_id = a.id) as commission,
        (select coalesce(sum(amount_micros), 0) from affiliate_payouts p
          where p.affiliate_id = a.id and p.status = 'paid') as paid
      from affiliates a left join users u on u.id = a.user_id
      order by a.created_at desc
    `),
    db.execute<Record<string, string | null>>(sql`
      select p.id, p.amount_micros, p.status, p.reference, p.requested_at, a.code, u.email
      from affiliate_payouts p
      join affiliates a on a.id = p.affiliate_id
      left join users u on u.id = a.user_id
      order by (p.status = 'requested') desc, p.requested_at desc
      limit 200
    `),
  ]);
  return {
    affiliates: rows.map((r) => ({
      id: r.id!,
      code: r.code!,
      status: r.status as AffiliateRow["status"],
      email: r.email,
      createdAt: new Date(r.created_at!),
      referrals: Number(r.referrals),
      baseMicros: Number(r.base),
      commissionMicros: Number(r.commission),
      paidMicros: Number(r.paid),
    })),
    payouts: payouts.map((r) => ({
      id: r.id!,
      code: r.code!,
      email: r.email,
      amountMicros: Number(r.amount_micros),
      status: r.status as PayoutRow["status"],
      reference: r.reference,
      requestedAt: new Date(r.requested_at!),
    })),
  };
}
