/**
 * The Upstash Box name for a server. Box names are unique per Upstash account,
 * and a slug alone is not: it is reused after a server is deleted, or after a
 * database reset leaves the old boxes behind ("Box name ... is already in
 * use" then blocks provisioning). A piece of the server id keeps it unique.
 */
export function boxNameFor(srv: { id: string; slug: string }): string {
  const slug = srv.slug.slice(0, 40).replace(/-+$/, "");
  const suffix = srv.id.replace(/-/g, "").slice(0, 8);
  return `twinmcp-${slug}-${suffix}`;
}
