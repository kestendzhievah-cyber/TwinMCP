import { type NextRequest, NextResponse } from "next/server";
import { badRequest, serverError } from "@/lib/errors";
import { requireManagementUser } from "@/lib/session";
import { joinProgram } from "@/lib/affiliates/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Join the affiliate programme: { "acceptTerms": true }.
export async function POST(req: NextRequest) {
  const session = await requireManagementUser(req);
  if (session instanceof NextResponse) return session;
  const body = (await req.json().catch(() => null)) as { acceptTerms?: unknown } | null;
  if (body?.acceptTerms !== true) return badRequest("Accept the programme rules to join");
  try {
    const { code } = await joinProgram(session.userId);
    return NextResponse.json({ code }, { status: 201 });
  } catch (err) {
    console.error("[affiliates] join failed", err);
    return serverError();
  }
}
