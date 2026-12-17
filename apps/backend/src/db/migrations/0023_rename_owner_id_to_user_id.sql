-- Rename teamspaces.owner_id to user_id (every other table uses user_id).
--
-- Idempotent: this file was first written without a journal entry, so the
-- Drizzle migrator never ran it and some databases may have had it applied by
-- hand. Each step checks the current shape before acting, so it is safe on a
-- database in either state.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'teamspaces' AND column_name = 'owner_id'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'teamspaces' AND column_name = 'user_id'
    ) THEN
      ALTER TABLE "teamspaces" ADD COLUMN "user_id" text;
    END IF;
    UPDATE "teamspaces" SET "user_id" = "owner_id" WHERE "user_id" IS NULL;
    ALTER TABLE "teamspaces" ALTER COLUMN "user_id" SET NOT NULL;
    ALTER TABLE "teamspaces" DROP COLUMN "owner_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  ALTER TABLE "teamspaces" ADD CONSTRAINT "teamspaces_user_id_users_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "teamspaces_user_id_idx" ON "teamspaces" ("user_id");
