-- Migration 0024: Standardize identifiers across tables
-- Adds missing indexes and ensures consistent naming conventions

-- 1. Ensure servers table has consistent indexes
-- servers.id = serverId (PK, UUID)
-- servers.slug = serverSlug (public slug, unique per user)
-- servers.boxId = boxId (Upstash Box ID)
-- servers.userId = userId (FK to users)

-- Add index on boxId for faster lookups
CREATE INDEX IF NOT EXISTS "servers_box_id_idx" ON "servers" ("boxId");

-- 2. mcp_servers table
-- mcp_servers.id = mcpId (catalogue UUID, PK)
-- mcp_servers.slug = mcpSlug (catalogue slug, unique)
-- mcp_servers.publishedByUserId = userId (FK to users)

-- Already has uniqueIndex on slug, index on publishedByUserId, index on isPublic

-- 3. user_servers table (installed MCPs on user's servers)
-- user_servers.id = userServerId (installation UUID, PK)
-- user_servers.userId = userId (FK to users)
-- user_servers.serverId = serverId (FK to servers)
-- user_servers.mcpServerId = mcpId (FK to mcp_servers)

-- Already has uniqueIndex on (serverId, mcpServerId), index on userId, index on serverId

-- 4. Add composite index for common query patterns
-- Query: get all user servers with MCPs for a user
CREATE INDEX IF NOT EXISTS "user_servers_user_server_mcp_idx" ON "user_servers" ("userId", "serverId", "mcpServerId");

-- Query: get user server by userId and mcpServerId (for checking if MCP installed)
CREATE INDEX IF NOT EXISTS "user_servers_user_mcp_idx" ON "user_servers" ("userId", "mcpServerId");

-- 5. usage_metrics table
-- usage_metrics.userServerId = userServerId (FK to user_servers)

-- Already has indexes on (userServerId, periodStart) and periodStart

-- 6. audit_logs table
-- Already has indexes on (userId, createdAt) and createdAt

-- 7. usage_events table (from core.ts)
-- Already has indexes on (userId, timestamp), endpoint, timestamp

-- 8. processed_stripe_events - no changes needed

-- 9. api_keys table (from core.ts)
-- Already has indexes on keyHash, userId, serverId, (userId, externalUserId)

-- 10. oauth tables (from oauth.ts)
-- Already have appropriate indexes

-- 11. webhooks tables (from webhooks.ts)
-- Already have appropriate indexes

-- 11. wallet tables (from wallet.ts)
-- Already have appropriate indexes

-- 12. prospects tables - no changes needed

-- Add comments for documentation
COMMENT ON COLUMN "servers"."id" IS 'serverId - UUID primary key';
COMMENT ON COLUMN "servers"."slug" IS 'serverSlug - public slug, unique per user';
COMMENT ON COLUMN "servers"."boxId" IS 'boxId - Upstash Box ID';
COMMENT ON COLUMN "servers"."userId" IS 'userId - FK to users table';

COMMENT ON COLUMN "mcp_servers"."id" IS 'mcpId - catalogue UUID primary key';
COMMENT ON COLUMN "mcp_servers"."slug" IS 'mcpSlug - catalogue slug, unique';
COMMENT ON COLUMN "mcp_servers"."publishedByUserId" IS 'userId - FK to users table (publisher)';

COMMENT ON COLUMN "user_servers"."id" IS 'userServerId - installation UUID primary key';
COMMENT ON COLUMN "user_servers"."userId" IS 'userId - FK to users table (owner)';
COMMENT ON COLUMN "user_servers"."serverId" IS 'serverId - FK to servers table';
COMMENT ON COLUMN "user_servers"."mcpServerId" IS 'mcpId - FK to mcp_servers table (catalogue)';

COMMENT ON COLUMN "usage_metrics"."userServerId" IS 'userServerId - FK to user_servers table';