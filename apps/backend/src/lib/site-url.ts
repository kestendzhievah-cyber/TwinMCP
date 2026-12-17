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
