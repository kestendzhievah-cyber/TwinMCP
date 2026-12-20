import type { Metadata, Route } from "next";
import Link from "next/link";
import { PageHero } from "@/components/marketing/page-hero";
import { USE_CASES } from "@/lib/use-cases/registry";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbListSchema, itemListSchema } from "@/lib/seo/schema";
import { BrandLogo, hasBrandLogo } from "@/components/brand/brand-logo";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://twinmcp.fr";

export const metadata: Metadata = {
  title: "Use cases — TwinMCP",
  description:
    "TwinMCP use cases by AI host and by connector: Cursor MCP hosting, Claude MCP hosting, Notion MCP, GitHub MCP. Pick the integration that matches your stack.",
  alternates: { canonical: "/use-cases" },
  openGraph: {
    title: "TwinMCP use cases",
    description: "Use cases by AI host and connector — Cursor, Claude, Notion, GitHub.",
    url: `${SITE_URL}/use-cases`,
  },
};

// The host or connector each use case is about, keyed by use-case slug. Only
// marks in the brand-logo allow-list render; GitHub is retired, so it has none.
const LOGO_FOR: Record<string, string | undefined> = {
  "cursor-mcp-hosting": "cursor",
  "claude-mcp-hosting": "claude-desktop",
  "notion-mcp": "notion",
};

export default function UseCasesIndexPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", url: "/" },
            { name: "Use cases", url: "/use-cases" },
          ]),
          itemListSchema(USE_CASES.map((u) => ({ name: u.title, url: `/use-cases/${u.slug}` }))),
        ]}
      />

      <PageHero
        breadcrumbs={
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <li>
                <Link href="/" className="hover:text-foreground">
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="font-medium text-foreground">
                Use cases
              </li>
            </ol>
          </nav>
        }
        title="Use cases"
        lead="TwinMCP works with every major AI coding host and every popular MCP. Pick the shape that matches what you already use."
      />

      {/* The use cases as an index: the host or connector logo beside its
          name, what it covers under it, two to a row from md. */}
      <section className="w-full py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ul className="grid gap-x-10 md:grid-cols-2">
            {USE_CASES.map((u) => {
              const logo = LOGO_FOR[u.slug];
              return (
                <li key={u.slug} className="border-t border-input">
                  <Link
                    href={`/use-cases/${u.slug}` as Route}
                    className="group grid h-full grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 rounded-sm py-8"
                  >
                    <span className="pt-1.5">
                      {logo && hasBrandLogo(logo) ? (
                        <BrandLogo slug={logo} size={28} decorative />
                      ) : null}
                    </span>
                    <div className="flex min-w-0 flex-col">
                      <h2 className="font-display text-3xl leading-tight tracking-tight text-foreground group-hover:text-brand">
                        {u.title}
                      </h2>
                      <span className="mt-1 text-sm text-muted-foreground">{u.heroEyebrow}</span>
                      <span className="mt-4 flex-1 text-base leading-relaxed text-muted-foreground">
                        {u.description}
                      </span>
                      <span className="mt-5 text-sm font-medium text-brand underline-offset-4 group-hover:underline">
                        Read the use case
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
