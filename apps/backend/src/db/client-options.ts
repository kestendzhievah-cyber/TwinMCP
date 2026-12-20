// postgres.js options for the app's database client, kept pure so a test can
// pin them (src/__tests__/db-client-options.test.ts).

/**
 * The client options for a DATABASE_URL that may point at the Supabase pooler
 * in transaction mode (PgBouncer / Supavisor, port 6543).
 *
 * max_pipeline: 1 — postgres.js pipelines up to 100 queries on one connection
 * once every pooled connection is busy. The transaction pooler does not
 * support that: with more queries in flight than connections, the pipelined
 * ones never answered and the whole app froze (measured 2026-12-19: 20
 * parallel queries on a pool of 10 hung past 15 s; with max_pipeline 1, 500
 * parallel queries finished in 7.7 s). One query per connection at a time
 * queues the rest in the client instead.
 */
export function dbClientOptions(env: Record<string, string | undefined> = process.env) {
  const pool = Number(env.DB_POOL_MAX);
  return {
    // Prepared statements break behind PgBouncer in transaction mode (the
    // Supabase pooler): opt in with DB_PREPARE=1 only on a direct connection
    // (e.g. the compose `postgres` service).
    prepare: env.DB_PREPARE === "1",
    // Connection pool for the single container. The pooler multiplexes these
    // client connections onto its own backend pool, so 15 stays well under
    // its client limit (200 on the smallest Supabase compute).
    max: Number.isInteger(pool) && pool > 0 ? pool : 15,
    max_pipeline: 1,
    // Connection lifecycle
    idle_timeout: 20,
    connect_timeout: 10,
  };
}
