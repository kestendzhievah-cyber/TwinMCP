-- Affiliate tracking (src/db/schema/affiliates.ts, lib/affiliates): every code
-- of an affiliate, the permanent link between a referred account and its
-- affiliate, and daily visit counts per platform (no visitor data).
-- Additive and idempotent. Row-level security with no policy, as in 0026.
CREATE TABLE IF NOT EXISTS "affiliate_codes" (
  "code" text PRIMARY KEY NOT NULL,
  "affiliate_id" text NOT NULL REFERENCES "affiliates"("id"),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "affiliate_codes_affiliate_idx" ON "affiliate_codes" ("affiliate_id");
--> statement-breakpoint
INSERT INTO "affiliate_codes" ("code", "affiliate_id", "created_at")
  SELECT "code", "id", "created_at" FROM "affiliates" ON CONFLICT DO NOTHING;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "affiliate_referrals" (
  "user_id" text PRIMARY KEY NOT NULL,
  "affiliate_id" text NOT NULL REFERENCES "affiliates"("id"),
  "code" text NOT NULL,
  "platform" text,
  "joined_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "affiliate_referrals_affiliate_idx" ON "affiliate_referrals" ("affiliate_id", "joined_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "affiliate_clicks" (
  "affiliate_id" text NOT NULL REFERENCES "affiliates"("id"),
  "day" date NOT NULL,
  "platform" text DEFAULT '' NOT NULL,
  "clicks" integer DEFAULT 0 NOT NULL,
  CONSTRAINT "affiliate_clicks_pk" PRIMARY KEY ("affiliate_id", "day", "platform")
);
--> statement-breakpoint
ALTER TABLE "affiliate_codes" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "affiliate_referrals" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "affiliate_clicks" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON TABLE public.affiliate_codes, public.affiliate_referrals, public.affiliate_clicks FROM %I', r);
    END IF;
  END LOOP;
END $$;
