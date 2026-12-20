import Link from "next/link";
import type { Route } from "next";
// next typed-routes doesn't pick up newly added /blog index immediately;
// cast static hrefs to Route to satisfy strict link checking.
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbListSchema, articleSchema } from "@/lib/seo/schema";
import { PostFrame } from "./post-frame";
import { PostCta } from "./post-cta";
import type { BlogPost } from "@/lib/blog/posts";
import { getRelatedPosts } from "@/lib/blog/posts";
import { getRelatedServers } from "@/lib/servers/catalog";

interface PostLayoutProps {
  post: BlogPost;
  children: React.ReactNode;
  extraSchemas?: object[];
}

export function PostLayout({ post, children, extraSchemas = [] }: PostLayoutProps) {
  const related = getRelatedPosts(post.slug, 2);
  const relatedServers = getRelatedServers(post.slug, 4);
  const publishedDate = new Date(post.publishedAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <>
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", url: "/" },
            { name: "Blog", url: "/blog" },
            { name: post.title, url: `/blog/${post.slug}` },
          ]),
          articleSchema({
            headline: post.title,
            description: post.description,
            url: `/blog/${post.slug}`,
            datePublished: post.publishedAt,
            dateModified: post.updatedAt,
          }),
          ...extraSchemas,
        ]}
      />

      <PostFrame
        crumbsLabel="Breadcrumb"
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Blog", href: "/blog" },
          { label: post.title },
        ]}
        title={post.title}
        description={post.description}
        publishedAt={post.publishedAt}
        publishedDate={publishedDate}
        readingTimeMinutes={post.readingTimeMinutes}
        minRead={(n) => (
          <>
            <span className="tabular-nums">{n}</span> min read
          </>
        )}
        tags={post.tags}
        servers={{
          title: "Related MCP servers",
          allLabel: "Browse all servers",
          allHref: "/servers",
          items: relatedServers.map((s) => ({
            slug: s.slug,
            name: s.name,
            tagline: s.tagline,
            href: `/servers/${s.slug}`,
          })),
          empty: (
            <>
              Explore the full{" "}
              <Link
                href={"/servers" as Route}
                className="font-medium text-brand underline-offset-4 hover:underline"
              >
                MCP server catalog
              </Link>
              : install any of them on a hosted runtime in one click.
            </>
          ),
        }}
        reading={{
          title: "Keep reading",
          items: related.map((r) => ({
            slug: r.slug,
            title: r.title,
            description: r.description,
            readingTimeMinutes: r.readingTimeMinutes,
            href: `/blog/${r.slug}`,
          })),
        }}
      >
        {children}
      </PostFrame>
      <PostCta />
    </>
  );
}
