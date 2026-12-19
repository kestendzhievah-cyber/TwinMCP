-- Admin-only social tracking (Instagram, TikTok): followed accounts, one
-- follower snapshot per account and day, and their posts with stats.
-- Filled by the Metricool sync or by hand (src/db/schema/social.ts).
-- Additive and idempotent: it may be applied by hand before the migrator
-- reaches it. Row-level security with no policy, like 0022_lock_data_api:
-- the Supabase Data API sees nothing; the app connects as the owner.
CREATE TABLE IF NOT EXISTS "social_accounts" (
  "id" text PRIMARY KEY NOT NULL,
  "platform" text NOT NULL,
  "handle" text NOT NULL,
  "label" text DEFAULT '' NOT NULL,
  "kind" text DEFAULT 'own' NOT NULL,
  "source" text DEFAULT 'manual' NOT NULL,
  "metricool_blog_id" integer,
  "notes" text DEFAULT '' NOT NULL,
  "last_synced_at" timestamp with time zone,
  "last_sync_error" text,
  "created_by" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "social_snapshots" (
  "id" text PRIMARY KEY NOT NULL,
  "account_id" text NOT NULL,
  "day" date NOT NULL,
  "followers" integer,
  "posts_total" integer,
  "source" text DEFAULT 'manual' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "social_posts" (
  "id" text PRIMARY KEY NOT NULL,
  "account_id" text NOT NULL,
  "external_id" text NOT NULL,
  "url" text,
  "caption" text DEFAULT '' NOT NULL,
  "format" text DEFAULT 'other' NOT NULL,
  "published_at" timestamp with time zone NOT NULL,
  "views" integer,
  "reach" integer,
  "likes" integer,
  "comments" integer,
  "shares" integer,
  "saves" integer,
  "source" text DEFAULT 'manual' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "social_accounts" ADD CONSTRAINT "social_accounts_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "social_snapshots" ADD CONSTRAINT "social_snapshots_account_id_social_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "social_accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "social_posts" ADD CONSTRAINT "social_posts_account_id_social_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "social_accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "social_accounts_platform_handle_unique" ON "social_accounts" ("platform","handle");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "social_snapshots_account_day_unique" ON "social_snapshots" ("account_id","day");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "social_posts_account_external_unique" ON "social_posts" ("account_id","external_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "social_posts_account_published_idx" ON "social_posts" ("account_id","published_at");
--> statement-breakpoint
ALTER TABLE "social_accounts" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "social_snapshots" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "social_posts" ENABLE ROW LEVEL SECURITY;
