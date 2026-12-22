import { config as loadEnv } from "dotenv";
loadEnv({ path: ".env.local" });
loadEnv();

import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { and, eq, inArray, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import * as schema from "../src/db/schema";
// The catalogue itself (entries, retired slugs, categories) lives in a pure
// module shared with the public /servers pages, so the site and the database
// are built from the same data.
import { CATEGORY, OFFICIAL_MCPS, RETIRED_SLUGS } from "../src/lib/servers/seed-catalog";

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL required");
  process.exit(1);
}

// TLS required by default (Supabase); DB_SSL=disable for a database on the
// same private network (the compose `postgres` service has no TLS).
const client = postgres(url, { max: 1, ssl: process.env.DB_SSL === "disable" ? false : "require" });
const db = drizzle(client, { schema });

// The container opens the site only once the seed is done, so rows go in
// batches: one round trip each instead of one per MCP.
const BATCH_SIZE = 100;

async function main() {
  console.log(`[seed] upserting ${OFFICIAL_MCPS.length} official MCPs…`);
  const rows = OFFICIAL_MCPS.map((m) => ({
    id: randomUUID(),
    slug: m.slug,
    name: m.name,
    description: m.description,
    repoUrl: m.repoUrl ?? null,
    runtime: m.runtime,
    installCmd: m.installCmd,
    startCmd: m.startCmd,
    version: m.version,
    configSchema: m.configSchema,
    hostMode: m.hostMode ?? "box",
    category: m.category ?? CATEGORY[m.slug] ?? null,
    isOfficial: true,
    isPublic: true,
  }));
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    await db
      .insert(schema.mcpServers)
      .values(batch)
      // Upsert so re-seeding actually updates install/start/version on existing
      // rows. `excluded` is the row that was about to be inserted; the id stays.
      .onConflictDoUpdate({
        target: schema.mcpServers.slug,
        set: {
          name: sql`excluded.name`,
          description: sql`excluded.description`,
          repoUrl: sql`excluded.repo_url`,
          runtime: sql`excluded.runtime`,
          installCmd: sql`excluded.install_cmd`,
          startCmd: sql`excluded.start_cmd`,
          version: sql`excluded.version`,
          configSchema: sql`excluded.config_schema`,
          hostMode: sql`excluded.host_mode`,
          category: sql`excluded.category`,
          isOfficial: sql`excluded.is_official`,
          isPublic: sql`excluded.is_public`,
        },
      });
    console.log(`  ✓ ${i + batch.length}/${rows.length}`);
  }

  // Hide deprecated/archived official entries from the catalog (keep rows for FK).
  const retired = await db
    .update(schema.mcpServers)
    .set({ isPublic: false })
    .where(
      and(inArray(schema.mcpServers.slug, RETIRED_SLUGS), eq(schema.mcpServers.isOfficial, true))
    )
    .returning({ slug: schema.mcpServers.slug });
  for (const r of retired) console.log(`  ⊘ unpublished deprecated ${r.slug}`);

  console.log("[seed] done.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => client.end());
