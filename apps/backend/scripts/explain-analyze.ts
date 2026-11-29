#!/usr/bin/env tsx
/**
 * EXPLAIN ANALYZE Runner
 *
 * Automatically runs EXPLAIN ANALYZE on critical queries to detect:
 * - Missing indexes (sequential scans)
 * - Slow queries (>100ms)
 * - Plan regressions
 *
 * Usage:
 *   pnpm tsx scripts/explain-analyze.ts
 *   DATABASE_URL=... pnpm tsx scripts/explain-analyze.ts --output=json
 */

import { config as loadEnv } from "dotenv";
loadEnv({ path: ".env.local" });
loadEnv();

import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "../src/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";

interface QueryPlan {
  queryName: string;
  sql: string;
  params: unknown[];
  plan: ExplainRow[];
  durationMs: number;
  hasSeqScan: boolean;
  hasIndexScan: boolean;
  estimatedCost: number;
}

interface ExplainPlan {
  "Node Type": string;
  "Startup Cost": number;
  "Total Cost": number;
  "Plan Rows": number;
  "Plan Width": number;
  "Actual Startup Time"?: number;
  "Actual Total Time"?: number;
  "Actual Rows"?: number;
  "Actual Loops"?: number;
  "Index Name"?: string;
  "Relation Name"?: string;
  Filter?: string;
  Plans?: ExplainPlan[];
}

interface ExplainRow {
  Plan: ExplainPlan;
}

const CRITICAL_QUERIES = [
  {
    name: "servers_by_user",
    description: "Get all servers for a user (dashboard list)",
    builder: (db: any) =>
      db
        .select()
        .from(schema.servers)
        .where(eq(schema.servers.userId, "test-user-id"))
        .orderBy(desc(schema.servers.createdAt)),
  },
  {
    name: "server_by_slug",
    description: "Find server by slug (tenant isolation)",
    builder: (db: any) =>
      db.select().from(schema.servers).where(eq(schema.servers.slug, "test-server")).limit(1),
  },
  {
    name: "mcp_catalogue_public",
    description: "Public MCP catalogue (isPublic + isOfficial)",
    builder: (db: any) =>
      db
        .select()
        .from(schema.mcpServers)
        .where(
          sql`${schema.mcpServers.isPublic} = true AND ${schema.mcpServers.isOfficial} = false`
        )
        .orderBy(schema.mcpServers.name)
        .limit(50),
  },
  {
    name: "mcp_catalogue_category",
    description: "MCPs by category (public)",
    builder: (db: any) =>
      db
        .select()
        .from(schema.mcpServers)
        .where(sql`${schema.mcpServers.isPublic} = true AND ${schema.mcpServers.category} = 'dev'`)
        .orderBy(schema.mcpServers.name)
        .limit(50),
  },
  {
    name: "user_servers_with_mcps",
    description: "User's installed MCPs with catalogue details",
    builder: (db: any) =>
      db
        .select({
          id: schema.userServers.id,
          serverId: schema.userServers.serverId,
          mcpServerId: schema.userServers.mcpServerId,
          enabled: schema.userServers.enabled,
          installedAt: schema.userServers.installedAt,
          mcp: schema.mcpServers,
        })
        .from(schema.userServers)
        .innerJoin(schema.mcpServers, eq(schema.mcpServers.id, schema.userServers.mcpServerId))
        .where(eq(schema.userServers.userId, "test-user-id"))
        .orderBy(desc(schema.userServers.installedAt)),
  },
  {
    name: "user_servers_by_server",
    description: "MCPs installed on a specific server",
    builder: (db: any) =>
      db
        .select()
        .from(schema.userServers)
        .where(
          and(
            eq(schema.userServers.serverId, "test-server-id"),
            eq(schema.userServers.enabled, true)
          )
        ),
  },
  {
    name: "mcp_by_slug",
    description: "MCP catalogue lookup by slug",
    builder: (db: any) =>
      db.select().from(schema.mcpServers).where(eq(schema.mcpServers.slug, "filesystem")).limit(1),
  },
  {
    name: "api_key_by_hash",
    description: "API key authentication lookup",
    builder: (db: any) =>
      db.select().from(schema.apiKeys).where(eq(schema.apiKeys.keyHash, "test-hash")).limit(1),
  },
  {
    name: "api_keys_by_user",
    description: "User's API keys list",
    builder: (db: any) =>
      db
        .select()
        .from(schema.apiKeys)
        .where(eq(schema.apiKeys.userId, "test-user-id"))
        .orderBy(schema.apiKeys.createdAt),
  },
  {
    name: "api_key_by_prefix",
    description: "API key lookup by prefix",
    builder: (db: any) =>
      db.select().from(schema.apiKeys).where(eq(schema.apiKeys.prefix, "ctx7sk_test")).limit(1),
  },
  {
    name: "users_by_plan",
    description: "Admin: users by plan",
    builder: (db: any) =>
      db
        .select()
        .from(schema.users)
        .where(eq(schema.users.plan, "pro"))
        .orderBy(desc(schema.users.createdAt))
        .limit(50),
  },
  {
    name: "user_by_email",
    description: "User lookup by email (auth)",
    builder: (db: any) =>
      db.select().from(schema.users).where(eq(schema.users.email, "test@example.com")).limit(1),
  },
  {
    name: "api_key_by_hash_auth",
    description: "API key auth (hash lookup)",
    builder: (db: any) =>
      db.select().from(schema.apiKeys).where(eq(schema.apiKeys.keyHash, "test-hash")).limit(1),
  },
  {
    name: "audit_logs_user",
    description: "User audit trail",
    builder: (db: any) =>
      db
        .select()
        .from(schema.auditLogs)
        .where(eq(schema.auditLogs.userId, "test-user-id"))
        .orderBy(desc(schema.auditLogs.createdAt))
        .limit(50),
  },
  {
    name: "usage_events_user",
    description: "User usage events (time range)",
    builder: (db: any) =>
      db
        .select()
        .from(schema.usageEvents)
        .where(eq(schema.usageEvents.userId, "test-user-id"))
        .orderBy(desc(schema.usageEvents.timestamp))
        .limit(100),
  },
  {
    name: "mcp_catalogue_search",
    description: "MCP catalogue search by name",
    builder: (db: any) =>
      db
        .select()
        .from(schema.mcpServers)
        .where(sql`${schema.mcpServers.name} ILIKE '%filesystem%'`)
        .limit(20),
  },
];

async function runExplainAnalyze() {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) {
    console.error("❌ DATABASE_URL_UNPOOLED or DATABASE_URL must be set");
    process.exit(1);
  }

  console.log("🔍 Starting EXPLAIN ANALYZE on critical queries...\n");

  const client = postgres(url, { max: 1, ssl: "require" });
  const db = drizzle(client, { schema });

  const results: QueryPlan[] = [];
  let hasWarnings = false;

  for (const query of CRITICAL_QUERIES) {
    try {
      // Build the query
      const queryBuilder = query.builder(db);
      const sqlQuery = queryBuilder.toSQL();

      // Run EXPLAIN ANALYZE
      const start = Date.now();
      const explainResult = await client.unsafe(
        `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${sqlQuery.sql}`,
        sqlQuery.params
      );
      const durationMs = Date.now() - start;

      const plan = explainResult[0]["Plan"];
      const hasSeqScan = checkSeqScan(plan);
      const hasIndexScan = checkIndexScan(plan);
      const estimatedCost = plan["Total Cost"] ?? 0;

      const result: QueryPlan = {
        queryName: query.name,
        sql: sqlQuery.sql,
        params: sqlQuery.params,
        plan: [explainResult[0] as unknown as ExplainRow],
        durationMs,
        hasSeqScan,
        hasIndexScan,
        estimatedCost,
      };

      results.push(result);

      // Output summary
      const status = hasSeqScan ? "⚠️ SEQ SCAN" : hasIndexScan ? "✅ INDEX SCAN" : "❓ UNKNOWN";
      const costStr = estimatedCost.toFixed(2);
      console.log(`${status} ${query.name} (${durationMs}ms, cost: ${costStr})`);
      console.log(`  ${query.description}`);

      if (hasSeqScan) {
        console.log(`  ⚠️  SEQUENTIAL SCAN DETECTED - consider adding index`);
        hasWarnings = true;
      }
      if (durationMs > 100) {
        console.log(`  ⚠️  SLOW QUERY (${durationMs}ms) - consider optimization`);
        hasWarnings = true;
      }
      console.log();
    } catch (error) {
      console.error(`❌ Error analyzing ${query.name}:`, error);
      hasWarnings = true;
    }
  }

  await client.end();

  // Summary
  console.log("\n" + "=".repeat(60));
  console.log("EXPLAIN ANALYZE SUMMARY");
  console.log("=".repeat(60));
  console.log(`Total queries analyzed: ${results.length}`);
  console.log(`Sequential scans: ${results.filter((r) => r.hasSeqScan).length}`);
  console.log(`Index scans: ${results.filter((r) => r.hasIndexScan).length}`);
  console.log(`Slow queries (>100ms): ${results.filter((r) => r.durationMs > 100).length}`);

  if (hasWarnings) {
    console.log("\n⚠️  WARNINGS DETECTED - Review sequential scans and slow queries");
    process.exitCode = 1;
  } else {
    console.log("\n✅ All queries use index scans and complete within 100ms");
    process.exitCode = 0;
  }

  // Output JSON if requested
  if (process.argv.includes("--output=json")) {
    console.log("\n--- JSON OUTPUT ---");
    console.log(JSON.stringify(results, null, 2));
  }
}

function checkSeqScan(plan: ExplainRow["Plan"]): boolean {
  if (!plan) return false;
  if (plan["Node Type"] === "Seq Scan") return true;
  if (plan.Plans) {
    return plan.Plans.some((p) => checkSeqScan(p));
  }
  return false;
}

function checkIndexScan(plan: ExplainRow["Plan"]): boolean {
  if (!plan) return false;
  if (plan["Node Type"] === "Index Scan" || plan["Node Type"] === "Index Only Scan") return true;
  if (plan.Plans) {
    return plan.Plans.some((p) => checkIndexScan(p));
  }
  return false;
}

// Run
runExplainAnalyze().catch(console.error);
