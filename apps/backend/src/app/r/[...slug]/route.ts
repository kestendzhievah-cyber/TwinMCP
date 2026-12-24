import { type NextRequest } from "next/server";
import { parseRef, refValue } from "@/lib/affiliates/program";
import { recordVisit, resolveCode } from "@/lib/affiliates/store";
import { countsAsVisit, withinLimit } from "@/lib/affiliates/visits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The short affiliate link: /r/<code> or /r/<code>/<platform>. It counts the
// visit and opens the home page with ?ref=, in the visitor's language.
// The target is always one of our two home pages, never a value from the
// request, so the link cannot be used to send people elsewhere. An unknown or
// blocked code opens the plain home page. No cookie is set.

function home(req: NextRequest): "/" | "/fr" {
  const first = req.headers.get("accept-language")?.split(",")[0]?.trim() ?? "";
  return /^fr\b/i.test(first) ? "/fr" : "/";
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const base = home(req);
  let location: string = base;
  const ref = slug.length <= 2 ? parseRef(slug.join(".")) : null;
  if (ref && withinLimit(req, "r", 60)) {
    try {
      const affiliateId = await resolveCode(ref.code);
      if (affiliateId) {
        location = `${base}?ref=${refValue(ref.code, ref.platform)}`;
        if (countsAsVisit(req, ref.code)) await recordVisit(affiliateId, ref.platform);
      }
    } catch (err) {
      // The visitor still arrives, and keeps the code: it is checked at sign-up.
      console.error("[affiliates] link failed", err);
      location = `${base}?ref=${refValue(ref.code, ref.platform)}`;
    }
  }
  return new Response(null, {
    status: 302,
    headers: { location, "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" },
  });
}
