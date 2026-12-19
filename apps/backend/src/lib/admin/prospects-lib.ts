import { randomUUID } from "node:crypto";
import { getDb } from "@/db";
import { prospectActivities, type ProspectActivityType } from "@/db/schema";

export function str(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

export function int(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

// Append one row to a prospect's activity timeline. Best-effort — a logging
// failure must never break the underlying create/update, so callers wrap it.
export async function logActivity(
  prospectId: string,
  type: ProspectActivityType,
  body: string,
  createdBy: string | null
) {
  await getDb().insert(prospectActivities).values({
    id: randomUUID(),
    prospectId,
    type,
    body,
    createdBy,
  });
}
