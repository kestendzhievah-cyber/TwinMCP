import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Views bypass RLS on Supabase: a view runs with its owner's rights unless it
// is created WITH (security_invoker = on), so a view over an RLS table owned by
// postgres hands every row to whoever may select from the view. Today there is
// no view at all (checked on the prod database, 2026-12-21) and 0022 revokes
// anon/authenticated on tables, views and their default privileges. This
// guard keeps a future migration from adding a view that leaks.

const dir = join(__dirname, "..", "db", "migrations");
const migrations = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((file) => ({
    file,
    // Comments out, whitespace collapsed: only the statements count.
    sql: readFileSync(join(dir, file), "utf8")
      .replace(/--[^\n]*/g, "")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\s+/g, " "),
  }));

/** The CREATE VIEW statements of a migration, up to their terminating semicolon. */
function viewStatements(sql: string): string[] {
  return sql.match(/create (?:or replace )?(?:temp(?:orary)? )?(?:recursive )?view [^;]*/gi) ?? [];
}

describe("migrations: views and the Data API", () => {
  it("reads the migrations", () => {
    expect(migrations.length).toBeGreaterThan(20);
  });

  it("creates no view without security_invoker", () => {
    const leaking = migrations.flatMap(({ file, sql }) =>
      viewStatements(sql)
        .filter((s) => !/security_invoker\s*=\s*(?:on|true|1)\b/i.test(s))
        .map((s) => `${file}: ${s.slice(0, 80)}`)
    );
    expect(leaking).toEqual([]);
  });

  it("creates no materialized view (RLS never applies to one)", () => {
    const found = migrations.filter(({ sql }) => /create materialized view/i.test(sql));
    expect(found.map((m) => m.file)).toEqual([]);
  });

  it("never grants the Data API roles anything", () => {
    const grants = migrations.filter(({ sql }) =>
      /\bgrant\b[^;]*\bto\b[^;]*\b(?:anon|authenticated|public)\b/i.test(sql)
    );
    expect(grants.map((m) => m.file)).toEqual([]);
  });

  it("the guard catches a leaking view", () => {
    expect(viewStatements("create view public.v as select * from users;")).toHaveLength(1);
    expect(
      viewStatements("create or replace view v with (security_invoker = on) as select 1;")[0]
    ).toMatch(/security_invoker = on/);
  });
});
