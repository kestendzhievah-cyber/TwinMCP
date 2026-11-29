-- Rename owner_id to user_id in teamspaces table for consistency
-- All other tables use user_id, teamspaces was the only one using owner_id

-- Add new user_id column
ALTER TABLE "teamspaces" ADD COLUMN "user_id" text;

-- Copy data from owner_id to user_id
UPDATE "teamspaces" SET "user_id" = "owner_id";

-- Make user_id NOT NULL
ALTER TABLE "teamspaces" ALTER COLUMN "user_id" SET NOT NULL;

-- Drop the old owner_id column
ALTER TABLE "teamspaces" DROP COLUMN "owner_id";

-- Recreate foreign key constraint (was on owner_id)
DO $$ BEGIN
 ALTER TABLE "teamspaces" ADD CONSTRAINT "teamspaces_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- Update indexes (the unique index on owner_id is gone, need new one on user_id)
-- The existing index "teamspaces_owner_id_idx" will be dropped with the column
-- Create new index on user_id
CREATE INDEX IF NOT EXISTS "teamspaces_user_id_idx" ON "teamspaces" ("user_id");

-- Update teamspace_members foreign key (references teamspaces.id, unchanged)
-- teamspace_filters foreign key (references teamspaces.id, unchanged)

-- Update any references in application code: ownerId -> userId
-- This migration only handles the database schema change.
-- Application code updates are handled separately.
