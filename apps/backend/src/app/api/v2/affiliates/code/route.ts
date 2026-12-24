import { type NextRequest, NextResponse } from "next/server";
import { badRequest, jsonError, serverError } from "@/lib/errors";
import { requireManagementUser } from "@/lib/session";
import { customCodeError } from "@/lib/affiliates/program";
import { chooseCode } from "@/lib/affiliates/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REFUSALS = {
  not_affiliate: "Join the affiliate programme first",
  blocked: "This affiliate account is on hold. Write to hello@twinmcp.fr",
  already_chosen: "You already chose your code. Write to hello@twinmcp.fr to change it",
  taken: "This code is taken. Try another one",
} as const;

// Choose a code people can read and remember, once: { "code": "marie" }.
export async function POST(req: NextRequest) {
  const session = await requireManagementUser(req);
  if (session instanceof NextResponse) return session;
  const body = (await req.json().catch(() => null)) as { code?: unknown } | null;
  const code = typeof body?.code === "string" ? body.code.trim().toLowerCase() : "";
  const problem = customCodeError(code);
  if (problem) return badRequest(problem);
  try {
    const res = await chooseCode(session.userId, code);
    if (!res.ok) return jsonError(409, REFUSALS[res.reason], { code: res.reason });
    return NextResponse.json({ code }, { status: 201 });
  } catch (err) {
    console.error("[affiliates] code choice failed", err);
    return serverError();
  }
}
