import type { Metadata, Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/marketing/section";
import { CodeSnippet } from "@/components/marketing/code-snippet";
import { ClosingBand, PageHero } from "@/components/marketing/page-hero";
import { trackPageServed } from "@/lib/analytics/server";
import { ABM_PAGES } from "@/lib/abm/pages";

// Private per-prospect pitch pages (see lib/abm/pages.ts): noindex, absent
// from the sitemap and the nav; the URL only travels inside outreach emails.

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const page = ABM_PAGES[slug];
  if (!page) return {};
  return {
    title: `TwinMCP for ${page.prospect}`,
    description: page.lead,
    robots: { index: false, follow: false },
  };
}

const SNIPPET = `{
  "mcpServers": {
    "twinmcp": {
      "url": "https://twinmcp.fr/api/mcp/<your-server>/<mcp>",
      "headers": { "Authorization": "Bearer ctx7sk_…" }
    }
  }
}`;

export default async function AbmPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { slug } = await params;
  const page = ABM_PAGES[slug];
  if (!page) notFound();

  // Cookieless server-side page view — an open shows up without any banner.
  trackPageServed({
    path: `/for/${page.slug}`,
    locale: "en",
    searchParams: await searchParams,
    headers: await headers(),
  });

  const utm = `?utm_source=${page.slug}&utm_medium=abm`;

  return (
    <>
      {/* Hero: the promise and the two actions on seven columns; what the
          prospect's analysts would type, on five. */}
      <PageHero
        title={
          <>
            {page.title}
            {page.titleAccent}
          </>
        }
        lead={page.lead}
        actions={
          <>
            <Button asChild size="xl" className="w-full sm:w-auto">
              <Link href={`/sign-up${utm}` as Route}>Create a free server</Link>
            </Button>
            <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
              <Link href={`/demo${utm}` as Route}>Book a 20-min walkthrough</Link>
            </Button>
          </>
        }
        after={<p className="text-base text-muted-foreground">Prepared for {page.prospect}</p>}
        aside={
          <div>
            <h2 className="text-xl text-foreground">What your analysts would ask</h2>
            <ul className="mt-4 border-t border-foreground/80">
              {page.asks.map((a) => (
                <li
                  key={a}
                  className="border-b border-input py-3.5 font-display text-lg leading-snug text-foreground"
                >
                  “{a}”
                </li>
              ))}
            </ul>
          </div>
        }
      />

      {/* Use cases mapped to their services: ruled rows, the MCPs beneath. */}
      <Section split title="Built around the work your team already does">
        <ul className="border-t border-foreground/80">
          {page.useCases.map((u) => (
            <li key={u.title} className="border-b border-input py-6">
              <h3 className="text-2xl leading-snug text-foreground">{u.title}</h3>
              <p className="mt-2 max-w-[62ch] text-base leading-7 text-muted-foreground">
                {u.body}
              </p>
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium text-foreground">
                {u.mcps.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Section>

      {/* Try it: the three steps beside the config they paste. */}
      <Section
        split
        bordered
        tone="alt"
        title="Two minutes, nothing to install"
        description="Any MCP client works: Cursor, Claude Desktop, Claude Code, VS Code, Windsurf, Cline, Zed."
      >
        <ol className="border-t border-input">
          {[
            "Open your MCP client’s config and paste the snippet.",
            "Replace the URL and key with your sandbox credentials.",
            "Restart the client and ask it something real; the examples above are a good start.",
          ].map((step, i) => (
            <li
              key={step}
              className="grid grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-x-4 border-b border-input py-4"
            >
              <span aria-hidden className="font-display text-3xl leading-none text-foreground">
                {i + 1}
              </span>
              <span className="text-base leading-7 text-foreground">{step}</span>
            </li>
          ))}
        </ol>
        <div className="mt-8">
          <CodeSnippet code={SNIPPET} language="json" filename="mcp.json" tone="ink" />
        </div>
        <p className="mt-6 max-w-[62ch] border-l-2 border-info pl-4 text-base leading-7 text-muted-foreground">
          {page.sandboxNote}
        </p>
      </Section>

      <ClosingBand
        title="One URL and one key per client, for the whole agency"
        body="Start self-serve, or let us set up your first client workspace with you. Agencies can also join the partner program: white-label and revenue share."
        actions={
          <>
            <Button asChild size="xl" className="w-full sm:w-auto">
              <Link href={`/sign-up${utm}` as Route}>Create a free server</Link>
            </Button>
            <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
              <Link href={`/demo${utm}` as Route}>Book a 20-min walkthrough</Link>
            </Button>
          </>
        }
        after={
          <p className="text-sm text-muted-foreground">
            This page was prepared for {page.prospect} by TwinMCP. It is not indexed and not linked
            from the public site.
          </p>
        }
      />
    </>
  );
}
