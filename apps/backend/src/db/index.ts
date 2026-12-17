import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

let _db: ReturnType<typeof drizzle<typeof schema>> | null = null;
let _client: ReturnType<typeof postgres> | null = null;

export function getDb() {
  if (_db) return _db;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  _client = postgres(url, {
    // Prepared statements break behind PgBouncer in transaction mode (the
    // Supabase pooler): opt in with DB_PREPARE=1 only on a direct connection
    // (e.g. the compose `postgres` service).
    prepare: process.env.DB_PREPARE === "1",
    // Connection pool for the single container
    max: Number(process.env.DB_POOL_MAX ?? 10),
    // Connection lifecycle
    idle_timeout: 20,
    connect_timeout: 10,
  });
  _db = drizzle(_client, { schema });
  return _db;
}

export { schema };
