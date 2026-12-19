import { type NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/errors";
import { requireAdmin } from "@/lib/admin/prospects-lib";
import { MetricoolClient, errorMessage, metricoolConfig } from "@/lib/social/metricool";
import type { BrandOption } from "@/lib/social/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The Metricool brands the configured token can read, for the "Add account" form.
export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;

  const cfg = metricoolConfig();
  if (!cfg) {
    return jsonError(
      503,
      "Metricool is not configured: set METRICOOL_USER_TOKEN and METRICOOL_USER_ID."
    );
  }
  try {
    const brands: BrandOption[] = (await new MetricoolClient(cfg).listBrands()).map((b) => ({
      blogId: b.blogId,
      label: b.label,
      instagram: b.instagram,
      tiktok: b.tiktok,
    }));
    return NextResponse.json({ brands });
  } catch (err) {
    console.error("[admin/social] brands failed", errorMessage(err));
    return jsonError(502, errorMessage(err));
  }
}
