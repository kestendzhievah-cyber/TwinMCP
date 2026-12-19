import Link from "next/link";
import type { Route } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbListSchema, articleSchema } from "@/lib/seo/schema";
import { PostFrame } from "./post-frame";
import { PostCta } from "./post-cta";
import { getRelatedServers } from "@/lib/servers/catalog";

export interface FrPost {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  readingTimeMinutes: number;
  tags: string[];
}

interface FrPostLayoutProps {
  post: FrPost;
  related?: { slug: string; title: string; description: string; readingTimeMinutes: number }[];
  children: React.ReactNode;
  extraSchemas?: object[];
}

export function FrPostLayout({
  post,
  related = [],
  children,
  extraSchemas = [],
}: FrPostLayoutProps) {
  const relatedServers = getRelatedServers(post.slug, 4);
  const publishedDate = new Date(post.publishedAt).toLocaleDateString("fr-FR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <>
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Accueil", url: "/fr" },
            { name: "Blog", url: "/fr/blog" },
            { name: post.title, url: `/fr/blog/${post.slug}` },
          ]),
          articleSchema({
            headline: post.title,
            description: post.description,
            url: `/fr/blog/${post.slug}`,
            datePublished: post.publishedAt,
            inLanguage: "fr",
          }),
          ...extraSchemas,
        ]}
      />

      <PostFrame
        crumbsLabel="Fil d’Ariane"
        crumbs={[
          { label: "Accueil", href: "/fr" },
          { label: "Blog", href: "/fr/blog" },
          { label: post.title },
        ]}
        title={post.title}
        description={post.description}
        publishedAt={post.publishedAt}
        publishedDate={publishedDate}
        readingTimeMinutes={post.readingTimeMinutes}
        minRead={(n) => (
          <>
            <span className="tabular-nums">{n}</span> min de lecture
          </>
        )}
        tags={post.tags}
        servers={{
          title: "Serveurs MCP associés",
          allLabel: "Voir tous les serveurs",
          allHref: "/fr/serveurs",
          items: relatedServers.map((s) => ({
            slug: s.slug,
            name: s.name,
            tagline: s.tagline,
            href: `/fr/serveurs/${s.slug}`,
          })),
          empty: (
            <>
              Explorez le{" "}
              <Link
                href={"/fr/serveurs" as Route}
                className="font-medium text-brand underline-offset-4 hover:underline"
              >
                catalogue de serveurs MCP
              </Link>
              {"\u202f"}: installez-en un sur un runtime hébergé en un clic.
            </>
          ),
        }}
        reading={{
          title: "Continuer la lecture",
          items: related.map((r) => ({
            slug: r.slug,
            title: r.title,
            description: r.description,
            readingTimeMinutes: r.readingTimeMinutes,
            href: `/fr/blog/${r.slug}`,
          })),
        }}
      >
        {children}
      </PostFrame>
      <PostCta locale="fr" />
    </>
  );
}
