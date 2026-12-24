import { type NextRequest, NextResponse } from "next/server";
import { parseRef } from "@/lib/affiliates/program";
import { resolveCode } from "@/lib/affiliates/store";
import { withinLimit } from "@/lib/affiliates/visits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public: does this creator code exist? The sign-up form tells the visitor when
// a code is mistyped. Codes are public by nature (they are in the links); the
// answer says nothing about who owns one.
export async function GET(req: NextRequest) {
  const headers = { "cache-control": "no-store" };
  if (!withinLimit(req, "check", 30)) {
    return NextResponse.json({ message: "Too many requests" }, { status: 429, headers });
  }
  const ref = parseRef(req.nextUrl.searchParams.get("code"));
  try {
    const valid = ref !== null && (await resolveCode(ref.code)) !== null;
    return NextResponse.json({ valid }, { headers });
  } catch (err) {
    console.error("[affiliates] code check failed", err);
    return NextResponse.json({ message: "Unavailable" }, { status: 503, headers });
  }
}
