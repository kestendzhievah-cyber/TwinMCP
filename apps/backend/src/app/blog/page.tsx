import type { Metadata, Route } from "next";
import Link from "next/link";
import { Rss } from "lucide-react";
import { getSortedPosts } from "@/lib/blog/posts";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbListSchema, itemListSchema } from "@/lib/seo/schema";
import { BlogIndex } from "@/components/blog/blog-index";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://twinmcp.fr";

export const metadata: Metadata = {
  title: "Blog — TwinMCP",
  description:
    "Deep dives, tutorials, and field notes on Model Context Protocol, AI coding agents, and the runtimes that power them.",
  alternates: {
    canonical: "/blog",
    languages: { en: "/blog", fr: "/fr/blog", "x-default": "/blog" },
  },
  openGraph: {
    title: "TwinMCP Blog",
    description:
      "Deep dives, tutorials, and field notes on MCP, AI coding agents, and the runtimes that power them.",
    url: `${SITE_URL}/blog`,
  },
};

const collectionSchema = {
  "@context": "https://schema.org",
  "@type": "Blog",
  name: "TwinMCP Blog",
  url: `${SITE_URL}/blog`,
  description:
    "Articles on Model Context Protocol, AI coding agents, and the runtimes that power them.",
  publisher: { "@id": `${SITE_URL}/#organization` },
};

export default function BlogIndexPage() {
  const posts = getSortedPosts();
  return (
    <>
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", url: "/" },
            { name: "Blog", url: "/blog" },
          ]),
          collectionSchema,
          itemListSchema(posts.map((p) => ({ name: p.title, url: `/blog/${p.slug}` }))),
        ]}
      />

      <BlogIndex
        crumbsLabel="Breadcrumb"
        crumbs={[{ label: "Home", href: "/" }, { label: "Blog" }]}
        title="Blog"
        lead="Deep dives, tutorials, and field notes on Model Context Protocol, AI coding agents, and the runtimes that power them."
        actions={
          <Link
            href={"/blog/feed.xml" as Route}
            className="inline-flex min-h-10 items-center gap-2 rounded-sm text-base font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Rss className="h-4 w-4" aria-hidden />
            RSS feed
          </Link>
        }
        posts={posts.map((post) => ({
          slug: post.slug,
          href: `/blog/${post.slug}`,
          title: post.title,
          description: post.description,
          publishedAt: post.publishedAt,
          date: new Date(post.publishedAt).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          }),
          minRead: (
            <>
              <span className="tabular-nums">{post.readingTimeMinutes}</span> min read
            </>
          ),
          tags: post.tags,
        }))}
      />
    </>
  );
}
