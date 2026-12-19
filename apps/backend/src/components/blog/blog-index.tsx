import Link from "next/link";
import type { Route } from "next";
import { PageHero } from "@/components/marketing/page-hero";
import { BlogCrumbs, type FrameCrumb } from "./post-frame";

// The blog index shared by /blog and /fr/blog (Hallmark redesign): the page
// head, then the posts as a ruled list, the dateline held in the margin and
// the title set at display size beside it. The pages pass every word.

export interface IndexPost {
  slug: string;
  href: string;
  title: string;
  description: string;
  publishedAt: string;
  date: string;
  minRead: React.ReactNode;
  tags: string[];
}

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function BlogIndex({
  crumbsLabel,
  crumbs,
  title,
  lead,
  actions,
  posts,
}: {
  crumbsLabel: string;
  crumbs: FrameCrumb[];
  title: string;
  lead: string;
  actions?: React.ReactNode;
  posts: IndexPost[];
}) {
  return (
    <>
      <PageHero
        breadcrumbs={<BlogCrumbs label={crumbsLabel} crumbs={crumbs} />}
        title={title}
        lead={lead}
        actions={actions}
      />
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 md:pb-28 md:pt-10">
        <ul>
          {posts.map((post) => (
            <li key={post.slug} className="border-b border-input">
              <article>
                <Link
                  href={post.href as Route}
                  className={`group grid gap-x-10 gap-y-3 rounded-sm py-8 md:py-10 lg:grid-cols-12 ${FOCUS}`}
                >
                  <div className="text-sm text-muted-foreground lg:col-span-3 lg:pt-2">
                    <p className="text-foreground">
                      <time dateTime={post.publishedAt}>{post.date}</time>
                    </p>
                    <p className="mt-1">{post.minRead}</p>
                  </div>
                  <div className="min-w-0 lg:col-span-9">
                    <h2 className="max-w-[30ch] font-display text-2xl leading-tight tracking-tight text-foreground [overflow-wrap:break-word] group-hover:text-brand md:text-[2rem]">
                      {post.title}
                    </h2>
                    <p className="mt-3 max-w-[64ch] text-base leading-7 text-muted-foreground">
                      {post.description}
                    </p>
                    <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      {post.tags.slice(0, 3).map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </div>
                </Link>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
