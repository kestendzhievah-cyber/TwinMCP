/**
 * The public origin of the site (no trailing slash). An empty value counts as
 * unset: an unset Docker build arg arrives as "", which `??` would keep.
 * The literal process.env read lets Next.js inline it in client bundles.
 */
export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://twinmcp.fr";
  return raw.replace(/\/+$/, "");
}

export const SITE_URL = siteUrl();

/**
 * The public origin a request came in on, for absolute redirects from route
 * handlers. In the container `req.url` carries the bind address
 * (http://0.0.0.0:3000, from HOSTNAME), so redirecting to its origin sent
 * users to an unreachable host after Google sign-in. The proxy's Host /
 * X-Forwarded-Host is used when it is the site or its www twin (keeping the
 * host the session cookie was set on); anything else falls back to the site
 * URL, so a spoofed Host header cannot steer a redirect. Outside production
 * the request URL is right (localhost) and is used as is.
 */
export function publicOrigin(req: Request): string {
  if (process.env.NODE_ENV !== "production") return new URL(req.url).origin;
  const site = siteUrl();
  const siteHost = new URL(site).host;
  const twin = siteHost.startsWith("www.") ? siteHost.slice(4) : `www.${siteHost}`;
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  return host === siteHost || host === twin ? `https://${host}` : site;
}
