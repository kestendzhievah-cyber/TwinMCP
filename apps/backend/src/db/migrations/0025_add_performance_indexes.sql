-- Migration 0025: Add performance indexes based on query pattern analysis
-- Generated from query pattern analysis of repositories and API routes

-- ============================================================================
-- USERS TABLE
-- ============================================================================

-- Index for filtering users by plan (common in admin stats, quota checks)
CREATE INDEX IF NOT EXISTS "users_plan_idx" ON "users" ("plan");

-- Index for Stripe subscription lookups (webhook handlers, billing)
CREATE INDEX IF NOT EXISTS "users_stripe_subscription_idx" ON "users" ("stripeSubscriptionId") WHERE "stripeSubscriptionId" IS NOT NULL;

-- Composite index for admin stats: filter by plan and sort by createdAt
CREATE INDEX IF NOT EXISTS "users_plan_created_idx" ON "users" ("plan", "createdAt" DESC);

-- Index for quota reset cron jobs
CREATE INDEX IF NOT EXISTS "users_quota_reset_idx" ON "users" ("quotaResetAt") WHERE "quotaResetAt" IS NOT NULL;

-- ============================================================================
-- SERVERS TABLE
-- ============================================================================

-- Index for health reconciliation: filter by status and sort by lastHeartbeatAt
-- Used in adminFindForHealthReconcile and provisioning health checks
CREATE INDEX IF NOT EXISTS "servers_status_heartbeat_idx" ON "servers" ("status", "lastHeartbeatAt");

-- Composite index for user's servers with status filter
CREATE INDEX IF NOT EXISTS "servers_user_status_idx" ON "servers" ("userId", "status");

-- Index for boxId lookups (already added in 0024, but keeping for reference)
-- CREATE INDEX IF NOT EXISTS "servers_box_id_idx" ON "servers" ("boxId");

-- ============================================================================
-- MCP_SERVERS TABLE (Catalogue)
-- ============================================================================

-- Composite index for public catalogue queries: filter by isPublic + isOfficial, order by name
CREATE INDEX IF NOT EXISTS "mcp_servers_public_official_name_idx" ON "mcp_servers" ("isPublic", "isOfficial", "name")
WHERE "isPublic" = true;

-- Composite index for category filtering in public catalogue
CREATE INDEX IF NOT EXISTS "mcp_servers_public_category_name_idx" ON "mcp_servers" ("isPublic", "category", "name")
WHERE "isPublic" = true AND "category" IS NOT NULL;

-- Index for user's published MCPs (admin/user dashboard)
CREATE INDEX IF NOT EXISTS "mcp_servers_published_public_idx" ON "mcp_servers" ("publishedByUserId", "isPublic")
WHERE "publishedByUserId" IS NOT NULL;

-- Composite index for category + isOfficial (admin catalogue management)
CREATE INDEX IF NOT EXISTS "mcp_servers_category_official_idx" ON "mcp_servers" ("category", "isOfficial")
WHERE "category" IS NOT NULL;

-- ============================================================================
-- USER_SERVERS TABLE (Installed MCPs)
-- ============================================================================

-- Composite index for active MCPs per user (common in dashboard, proxy)
CREATE INDEX IF NOT EXISTS "user_servers_user_enabled_idx" ON "user_servers" ("userId", "enabled")
WHERE "enabled" = true;

-- Composite index for counting MCPs per server per user
CREATE INDEX IF NOT EXISTS "user_servers_user_server_enabled_idx" ON "user_servers" ("userId", "serverId", "enabled")
WHERE "enabled" = true;

-- Index for mcpServerId lookups (already have user_servers_user_mcp_idx, but adding for enabled filter)
CREATE INDEX IF NOT EXISTS "user_servers_user_mcp_enabled_idx" ON "user_servers" ("userId", "mcpServerId", "enabled")
WHERE "enabled" = true;

-- ============================================================================
-- USERS TABLE
-- ============================================================================

-- Index for plan-based queries (admin stats, quota, feature gating)
CREATE INDEX IF NOT EXISTS "users_plan_idx" ON "users" ("plan");

-- Composite index for admin stats: filter by plan, sort by createdAt
CREATE INDEX IF NOT EXISTS "users_plan_created_idx" ON "users" ("plan", "createdAt" DESC);

-- Index for Stripe subscription lookups
CREATE INDEX IF NOT EXISTS "users_stripe_subscription_idx" ON "users" ("stripeSubscriptionId")
WHERE "stripeSubscriptionId" IS NOT NULL;

-- Index for Stripe customer lookups (already has users_stripe_customer_idx)

-- Index for quota reset cron jobs
CREATE INDEX IF NOT EXISTS "users_quota_reset_idx" ON "users" ("quotaResetAt")
WHERE "quotaResetAt" IS NOT NULL;

-- ============================================================================
-- MCP_SERVERS TABLE (Catalogue)
-- ============================================================================

-- Composite index for public catalogue: isPublic + isOfficial + name ordering
CREATE INDEX IF NOT EXISTS "mcp_servers_public_official_name_idx" ON "mcp_servers" ("isPublic", "isOfficial", "name")
WHERE "isPublic" = true;

-- Composite index for category filtering in public catalogue
CREATE INDEX IF NOT EXISTS "mcp_servers_public_category_name_idx" ON "mcp_servers" ("isPublic", "category", "name")
WHERE "isPublic" = true AND "category" IS NOT NULL;

-- Index for user's published MCPs
CREATE INDEX IF NOT EXISTS "mcp_servers_published_public_idx" ON "mcp_servers" ("publishedByUserId", "isPublic")
WHERE "publishedByUserId" IS NOT NULL;

-- Composite index for admin catalogue management
CREATE INDEX IF NOT EXISTS "mcp_servers_category_official_idx" ON "mcp_servers" ("category", "isOfficial")
WHERE "category" IS NOT NULL;

-- ============================================================================
-- API_KEYS TABLE
-- ============================================================================

-- Composite index for user's keys by scope (common in key management)
CREATE INDEX IF NOT EXISTS "api_keys_user_scope_idx" ON "api_keys" ("userId", "scope");

-- Composite index for mcp_proxy keys by server (for proxy routing)
CREATE INDEX IF NOT EXISTS "api_keys_scope_server_idx" ON "api_keys" ("scope", "serverId")
WHERE "scope" = 'mcp_proxy' AND "serverId" IS NOT NULL;

-- Index for externalUserId lookups (agency use case)
CREATE INDEX IF NOT EXISTS "api_keys_external_user_idx" ON "api_keys" ("externalUserId")
WHERE "externalUserId" IS NOT NULL;

-- ============================================================================
-- AUDIT_LOGS TABLE
-- ============================================================================

-- Composite index for user audit trail with time range queries
CREATE INDEX IF NOT EXISTS "audit_logs_user_time_idx" ON "audit_logs" ("userId", "createdAt" DESC);

-- Index for admin global activity feed (createdAt only)
-- Already exists: audit_logs_created_idx

-- ============================================================================
-- USAGE_EVENTS TABLE
-- ============================================================================

-- Composite index for user analytics with time range
CREATE INDEX IF NOT EXISTS "usage_events_user_time_idx" ON "usage_events" ("userId", "timestamp" DESC);

-- Index for endpoint analytics
CREATE INDEX IF NOT EXISTS "usage_events_endpoint_time_idx" ON "usage_events" ("endpoint", "timestamp" DESC);

-- ============================================================================
-- USAGE_METRICS TABLE
-- ============================================================================

-- Already has good indexes, adding composite for admin scans
CREATE INDEX IF NOT EXISTS "usage_metrics_period_user_idx" ON "usage_metrics" ("periodStart", "userServerId");

-- ============================================================================
-- PROSPECTS TABLE (Admin CRM)
-- ============================================================================

-- Composite index for status + nextActionAt (dashboard filtering)
CREATE INDEX IF NOT EXISTS "prospects_status_next_action_idx" ON "prospects" ("status", "nextActionAt")
WHERE "nextActionAt" IS NOT NULL;

-- Index for createdAt sorting (admin list view)
-- Already exists: prospects_created_idx

-- ============================================================================
-- PROSPECT_ACTIVITIES TABLE
-- ============================================================================

-- Already has: prospect_activities_prospect_idx on (prospectId, createdAt)

-- ============================================================================
-- TEAMSPACES & TEAMSPACE_MEMBERS
-- ============================================================================

-- Already have indexes on userId for both tables

-- ============================================================================
-- WEBHOOKS TABLES (from webhooks.ts)
-- ============================================================================
-- Assuming webhook tables exist with appropriate indexes

-- ============================================================================
-- WALLET TABLES (from wallet.ts)
-- ============================================================================
-- Assuming wallet tables exist with appropriate indexes

-- ============================================================================
-- ANALYTICS INDEXES (from 0008_analytics_indexes.sql - reference)
-- ============================================================================
-- These were already added in migration 0008:
-- - usage_events_user_time_idx
-- - usage_events_endpoint_idx
-- - usage_events_time_idx
-- - usage_metrics_us_period_idx
-- - usage_metrics_us_period_unique
-- - usage_metrics_period_idx
-- - audit_logs_user_time_idx
-- - audit_logs_created_idx