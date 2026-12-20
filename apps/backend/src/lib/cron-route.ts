import { type NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { safeEqual } from "@/lib/crypto/safe-equal";

function hasCronSecret(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`);
}

/**
 * The GET and POST handlers of a /api/cron/* route. A scheduler calls either
 * method with `Authorization: Bearer <CRON_SECRET>`. An admin may also run a
 * job by hand, but only with POST: a state-changing GET authenticated by a
 * cookie could be triggered by any link (SameSite=Lax cookies ride top-level
 * navigations).
 */
export function cronRoute(run: (req: NextRequest) => Promise<Response>) {
  return {
    async GET(req: NextRequest): Promise<Response> {
      if (!hasCronSecret(req)) {
        return NextResponse.json(
          { message: "Bearer CRON_SECRET required (admins: use POST)." },
          { status: 401 }
        );
      }
      return run(req);
    },
    async POST(req: NextRequest): Promise<Response> {
      if (!hasCronSecret(req)) {
        const admin = await requireAdmin(req);
        if (admin instanceof NextResponse) return admin;
      }
      return run(req);
    },
  };
}
