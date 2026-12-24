import { randomInt, randomUUID } from "node:crypto";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  affiliateClicks,
  affiliateCodes,
  affiliateCommissions,
  affiliatePayouts,
  affiliates,
} from "@/db/schema/affiliates";
import type { Tx } from "@/lib/wallet/ledger";
import {
  AFFILIATE,
  PLATFORMS,
  affiliateBalance,
  canRequestPayout,
  type AffiliateBalance,
  type Platform,
} from "./program";

// Storage of the affiliate programme. Server-only.
//
// How a referral is known: the ?ref=<code>[.<platform>] of the link, or the code
// typed in the sign-up form, is saved once on the new account by the server
// (users.metadata.attribution.ref). syncReferrals() then writes it in
// affiliate_referrals, one row per account that never changes: a later link, a
// new code or a deleted account cannot move a client to someone else. Nothing
// is stored on the visitor's device.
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
 * Attach the referred accounts not attached yet. An account counts only if it
 * was created after the code existed, is not the affiliate's own, and the
 * affiliate is active. The primary key keeps the first affiliate for good.
 */
export async function syncReferrals(db: Db = getDb()): Promise<void> {
  const platforms = sql.join(
    PLATFORMS.map((p) => sql`${p.id}`),
    sql`, `
  );
  await db.execute(sql`
    insert into affiliate_referrals (user_id, affiliate_id, code, platform, joined_at)
    select u.id, a.id, c.code, case when r.platform in (${platforms}) then r.platform end,
           u.created_at
    from users u
    cross join lateral (
      select split_part(lower(trim(u.metadata->'attribution'->>'ref')), '.', 1) as code,
             split_part(lower(trim(u.metadata->'attribution'->>'ref')), '.', 2) as platform
    ) r
    join affiliate_codes c on c.code = r.code and u.created_at >= c.created_at
    join affiliates a on a.id = c.affiliate_id and a.status = 'active'
     and u.id is distinct from a.user_id
    where u.metadata->'attribution'->>'ref' is not null
      and not exists (select 1 from affiliate_referrals x where x.user_id = u.id)
    on conflict (user_id) do nothing
  `);
}

/**
 * Record the commissions not recorded yet, for one referred account or for all:
 * every payment of the account, for as long as it exists.
 */
export async function syncCommissions(
  only: { referredUserId?: string; affiliateId?: string } = {},
  db: Db = getDb()
): Promise<void> {
  await syncReferrals(db);
  await db.execute(sql`
    insert into affiliate_commissions
      (affiliate_id, referred_user_id, ledger_id, base_micros, amount_micros, earned_at)
    select r.affiliate_id, r.user_id, l.id, l.delta_micros,
           round(l.delta_micros * ${AFFILIATE.commissionPct}::numeric / 100)::bigint,
           l.created_at
    from affiliate_referrals r
    join credit_ledger l on l.user_id = r.user_id
    where l.bucket = 'paid'
      and (l.kind in ('topup', 'auto_recharge', 'clawback')
           or (l.kind = 'adjustment' and l.units->>'source' = 'dispute_won'))
      ${only.referredUserId ? sql`and r.user_id = ${only.referredUserId}` : sql``}
      ${only.affiliateId ? sql`and r.affiliate_id = ${only.affiliateId}` : sql``}
    on conflict (ledger_id) do nothing
  `);
}

/** The active affiliate behind a code, or null. */
export async function resolveCode(code: string): Promise<string | null> {
  const [row] = await getDb()
    .select({ id: affiliates.id })
    .from(affiliateCodes)
    .innerJoin(affiliates, eq(affiliates.id, affiliateCodes.affiliateId))
    .where(and(eq(affiliateCodes.code, code), eq(affiliates.status, "active")))
    .limit(1);
  return row?.id ?? null;
}

/** Add one visit of the short link to today's count. */
export async function recordVisit(affiliateId: string, platform: Platform | null): Promise<void> {
  await getDb()
    .insert(affiliateClicks)
    .values({ affiliateId, day: sql`current_date`, platform: platform ?? "", clicks: 1 })
    .onConflictDoUpdate({
      target: [affiliateClicks.affiliateId, affiliateClicks.day, affiliateClicks.platform],
      set: { clicks: sql`${affiliateClicks.clicks} + 1` },
    });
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
    const code = newAffiliateCode();
    await getDb()
      .transaction(async (tx) => {
        const id = randomUUID();
        const added = await tx
          .insert(affiliates)
          .values({ id, userId, code })
          .onConflictDoNothing()
          .returning({ id: affiliates.id });
        if (added.length > 0) await tx.insert(affiliateCodes).values({ code, affiliateId: id });
      })
      .catch((err) => {
        if (i === 4) throw err;
      });
    const row = await getAffiliate(userId);
    if (row) return row;
  }
  throw new Error("could not allocate an affiliate code");
}

export type CodeChoice =
  | { ok: true }
  | { ok: false; reason: "not_affiliate" | "blocked" | "already_chosen" | "taken" };

/** Give the affiliate a readable code, once. Links with the first code keep working. */
export async function chooseCode(userId: string, code: string): Promise<CodeChoice> {
  return getDb().transaction(async (tx): Promise<CodeChoice> => {
    const [a] = await tx
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .for("update");
    if (!a) return { ok: false, reason: "not_affiliate" };
    if (a.status !== "active") return { ok: false, reason: "blocked" };
    const codes = await tx
      .select({ code: affiliateCodes.code })
      .from(affiliateCodes)
      .where(eq(affiliateCodes.affiliateId, a.id));
    if (codes.length > 1) return { ok: false, reason: "already_chosen" };
    const added = await tx
      .insert(affiliateCodes)
      .values({ code, affiliateId: a.id })
      .onConflictDoNothing()
      .returning({ code: affiliateCodes.code });
    if (added.length === 0) return { ok: false, reason: "taken" };
    await tx.update(affiliates).set({ code }).where(eq(affiliates.id, a.id));
    return { ok: true };
  });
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

export interface PlatformLine {
  platform: string;
  visits: number;
  signups: number;
  /** Accounts with at least one payment. */
  clients: number;
  commissionMicros: number;
}

export interface PaymentLine {
  paidAt: Date;
  /** "Client 3": stable per affiliate, and says nothing about the person. */
  client: number;
  platform: string;
  /** Excl. VAT; negative on a refund. */
  baseMicros: number;
  commissionMicros: number;
}

export interface AffiliateOverview {
  affiliate: AffiliateRow;
  /** False once the readable code has been chosen. */
  canChooseCode: boolean;
  balance: AffiliateBalance;
  totals: { visits: number; signups: number; clients: number };
  platforms: PlatformLine[];
  /** Newest first; no name and no address (the referred person's data). */
  payments: PaymentLine[];
  payouts: PayoutRow[];
}

export const PAYMENTS_SHOWN = 200;

export async function getOverview(affiliate: AffiliateRow): Promise<AffiliateOverview> {
  const db = getDb();
  const id = affiliate.id;
  await syncCommissions({ affiliateId: id });
  const [balance, codes, platforms, payments, payouts] = await Promise.all([
    readBalance(id, db),
    db
      .select({ code: affiliateCodes.code })
      .from(affiliateCodes)
      .where(eq(affiliateCodes.affiliateId, id)),
    db.execute<Record<string, string>>(sql`
      with v as (
        select platform, sum(clicks) as visits from affiliate_clicks
        where affiliate_id = ${id} group by platform
      ), paid as (
        select referred_user_id, sum(amount_micros) as commission,
               bool_or(base_micros > 0) as is_client
        from affiliate_commissions where affiliate_id = ${id} group by referred_user_id
      ), s as (
        select coalesce(r.platform, '') as platform, count(*) as signups,
               count(*) filter (where paid.is_client) as clients,
               coalesce(sum(paid.commission), 0) as commission
        from affiliate_referrals r
        left join paid on paid.referred_user_id = r.user_id
        where r.affiliate_id = ${id} group by 1
      )
      select platform, coalesce(v.visits, 0) as visits, coalesce(s.signups, 0) as signups,
             coalesce(s.clients, 0) as clients, coalesce(s.commission, 0) as commission
      from v full join s using (platform)
      order by commission desc, signups desc, visits desc
    `),
    db.execute<Record<string, string>>(sql`
      select c.earned_at, c.base_micros, c.amount_micros, n.client, coalesce(n.platform, '') as platform
      from affiliate_commissions c
      join (
        select user_id, platform, row_number() over (order by joined_at, user_id) as client
        from affiliate_referrals where affiliate_id = ${id}
      ) n on n.user_id = c.referred_user_id
      where c.affiliate_id = ${id}
      order by c.earned_at desc
      limit ${PAYMENTS_SHOWN}
    `),
    db
      .select()
      .from(affiliatePayouts)
      .where(eq(affiliatePayouts.affiliateId, id))
      .orderBy(desc(affiliatePayouts.requestedAt)),
  ]);
  const lines = platforms.map((p) => ({
    platform: p.platform,
    visits: Number(p.visits),
    signups: Number(p.signups),
    clients: Number(p.clients),
    commissionMicros: Number(p.commission),
  }));
  const total = (k: "visits" | "signups" | "clients") => lines.reduce((n, l) => n + l[k], 0);
  return {
    affiliate,
    canChooseCode: affiliate.status === "active" && codes.length < 2,
    balance,
    totals: { visits: total("visits"), signups: total("signups"), clients: total("clients") },
    platforms: lines,
    payments: payments.map((p) => ({
      paidAt: new Date(p.earned_at),
      client: Number(p.client),
      platform: p.platform,
      baseMicros: Number(p.base_micros),
      commissionMicros: Number(p.amount_micros),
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
  visits: number;
  referrals: number;
  clients: number;
  /** Referred accounts that used the same internet address as the affiliate. */
  sharedIp: number;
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
        (select coalesce(sum(clicks), 0) from affiliate_clicks k
          where k.affiliate_id = a.id) as visits,
        (select count(*) from affiliate_referrals r where r.affiliate_id = a.id) as referrals,
        (select count(distinct c.referred_user_id) from affiliate_commissions c
          where c.affiliate_id = a.id and c.base_micros > 0) as clients,
        (select count(distinct r.user_id) from affiliate_referrals r
          join audit_logs theirs on theirs.user_id = r.user_id and theirs.ip is not null
          join audit_logs own on own.user_id = a.user_id and own.ip = theirs.ip
          where r.affiliate_id = a.id) as shared_ip,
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
      visits: Number(r.visits),
      referrals: Number(r.referrals),
      clients: Number(r.clients),
      sharedIp: Number(r.shared_ip),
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
