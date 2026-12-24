-- Affiliate programme (src/db/schema/affiliates.ts, lib/affiliates): who
-- refers, the commission earned on each top-up, and the cash payouts.
-- Additive and idempotent. Row-level security with no policy, like
-- 0022_lock_data_api: the Supabase Data API sees nothing.
CREATE TABLE IF NOT EXISTS "affiliates" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text REFERENCES "users"("id") ON DELETE SET NULL,
  "code" text NOT NULL,
  "status" text DEFAULT 'active' NOT NULL,
  "terms_accepted_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "affiliates_user_idx" ON "affiliates" ("user_id");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "affiliates_code_idx" ON "affiliates" ("code");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "affiliate_commissions" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
  "affiliate_id" text NOT NULL REFERENCES "affiliates"("id"),
  "referred_user_id" text NOT NULL,
  "ledger_id" text NOT NULL,
  "base_micros" bigint NOT NULL,
  "amount_micros" bigint NOT NULL,
  "earned_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "affiliate_commissions_ledger_idx" ON "affiliate_commissions" ("ledger_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "affiliate_commissions_affiliate_idx" ON "affiliate_commissions" ("affiliate_id", "earned_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "affiliate_payouts" (
  "id" text PRIMARY KEY NOT NULL,
  "affiliate_id" text NOT NULL REFERENCES "affiliates"("id"),
  "amount_micros" bigint NOT NULL,
  "status" text DEFAULT 'requested' NOT NULL,
  "reference" text,
  "requested_at" timestamp with time zone DEFAULT now() NOT NULL,
  "settled_at" timestamp with time zone,
  "settled_by" text
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "affiliate_payouts_open_idx" ON "affiliate_payouts" ("affiliate_id") WHERE "status" = 'requested';
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "affiliate_payouts_affiliate_idx" ON "affiliate_payouts" ("affiliate_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "users_attribution_ref_idx" ON "users" (lower("metadata"->'attribution'->>'ref'));
--> statement-breakpoint
ALTER TABLE "affiliates" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "affiliate_commissions" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "affiliate_payouts" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON TABLE public.affiliates, public.affiliate_commissions, public.affiliate_payouts FROM %I', r);
    END IF;
  END LOOP;
END $$;
