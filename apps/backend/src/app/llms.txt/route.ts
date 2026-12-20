import { buildLlmsTxt } from "@/lib/marketing/llms";
import { SITE_URL } from "@/lib/site-url";

// /llms.txt (https://llmstxt.org): the short plain-text brief AI assistants
// read about TwinMCP. Built per request from the plan and wallet price code, so
// it follows env overrides of the prices; cached for an hour at the edge.

export function GET() {
  const body = buildLlmsTxt({
    siteUrl: SITE_URL,
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
      "X-Robots-Tag": "noindex",
    },
  });
}
