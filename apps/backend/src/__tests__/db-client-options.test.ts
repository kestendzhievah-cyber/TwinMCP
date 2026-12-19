import { describe, expect, it } from "vitest";
import { dbClientOptions } from "@/db/client-options";

describe("dbClientOptions", () => {
  it("never pipelines queries (the Supabase transaction pooler hangs on it)", () => {
    expect(dbClientOptions({}).max_pipeline).toBe(1);
    expect(dbClientOptions({ DB_POOL_MAX: "40" }).max_pipeline).toBe(1);
  });

  it("pools 15 connections unless DB_POOL_MAX says otherwise", () => {
    expect(dbClientOptions({}).max).toBe(15);
    expect(dbClientOptions({ DB_POOL_MAX: "25" }).max).toBe(25);
    expect(dbClientOptions({ DB_POOL_MAX: "" }).max).toBe(15);
    expect(dbClientOptions({ DB_POOL_MAX: "0" }).max).toBe(15);
    expect(dbClientOptions({ DB_POOL_MAX: "abc" }).max).toBe(15);
  });

  it("keeps prepared statements off unless DB_PREPARE=1", () => {
    expect(dbClientOptions({}).prepare).toBe(false);
    expect(dbClientOptions({ DB_PREPARE: "1" }).prepare).toBe(true);
  });
});
