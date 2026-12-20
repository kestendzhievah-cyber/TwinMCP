import Link from "next/link";
import type { Route } from "next";
import { BrandLogo, hasBrandLogo } from "@/components/brand/brand-logo";
import { Prose } from "./prose";

// The article page shared by the EN and FR post layouts (Hallmark redesign):
// the head on the reading column, the dateline and tags held in the left
// margin beside the text, then related servers and reading as ruled rows.
// The layouts pass every word; this file adds none.

export interface FrameCrumb {
  label: string;
  href?: string;
}

export interface FrameServer {
  slug: string;
  name: string;
  tagline: string;
  href: string;
}

export interface FramePost {
  slug: string;
  title: string;
  description: string;
  readingTimeMinutes: number;
  href: string;
}

interface PostFrameProps {
  crumbsLabel: string;
  crumbs: FrameCrumb[];
  title: string;
  description: string;
  publishedAt: string;
  publishedDate: string;
  readingTimeMinutes: number;
  minRead: (n: number) => React.ReactNode;
  tags: string[];
  children: React.ReactNode;
  servers: {
    title: string;
    allLabel: string;
    allHref: string;
    items: FrameServer[];
    empty: React.ReactNode;
  };
  reading: { title: string; items: FramePost[] };
}

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** The blog's breadcrumb trail, "/" between steps; the last step is the page. */
export function BlogCrumbs({ label, crumbs }: { label: string; crumbs: FrameCrumb[] }) {
  return (
    <nav aria-label={label} className="text-sm text-muted-foreground">
      <ol className="flex min-w-0 items-center gap-2">
        {crumbs.map((c, i) => (
          <li key={c.label} className="flex min-w-0 items-center gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            {c.href ? (
              <Link href={c.href as Route} className={`rounded-sm hover:text-foreground ${FOCUS}`}>
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="line-clamp-1 min-w-0 text-foreground">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PostFrame({
  crumbsLabel,
  crumbs,
  title,
  description,
  publishedAt,
  publishedDate,
  readingTimeMinutes,
  minRead,
  tags,
  children,
  servers,
  reading,
}: PostFrameProps) {
  return (
    <>
      <article>
        <header className="border-b border-border">
          <div className="mx-auto max-w-6xl px-4 pb-14 pt-8 sm:px-6 md:pb-20 md:pt-10">
            <BlogCrumbs label={crumbsLabel} crumbs={crumbs} />
            <div className="mt-10 grid md:mt-14 lg:grid-cols-12 lg:gap-x-10">
              <div className="min-w-0 lg:col-span-9 lg:col-start-4">
                <h1 className="max-w-[22ch] text-[2.5rem] leading-[1.05] text-foreground [overflow-wrap:break-word] sm:text-5xl lg:text-[3.5rem]">
                  {title}
                </h1>
                <p className="mt-6 max-w-[58ch] text-lg leading-relaxed text-muted-foreground md:text-xl">
                  {description}
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:gap-x-10">
          {/* The dateline in the margin: date, reading time, tags. */}
          <div className="min-w-0 lg:col-span-3">
            <div className="border-t border-foreground/80 pt-4 text-sm text-muted-foreground lg:sticky lg:top-28">
              <p className="text-foreground">
                <time dateTime={publishedAt}>{publishedDate}</time>
              </p>
              <p className="mt-1">{minRead(readingTimeMinutes)}</p>
              <ul className="mt-4 flex flex-wrap gap-x-3 gap-y-1">
                {tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="min-w-0 lg:col-span-8 lg:col-start-4 xl:col-span-7 xl:col-start-4">
            <Prose>{children}</Prose>
          </div>
        </div>
      </article>

      <section className="w-full border-t border-border bg-surface-alt py-16 md:py-20">
        <div
          className={`mx-auto grid max-w-6xl gap-14 px-4 sm:px-6 md:gap-10 ${
            servers.items.length > 0 && reading.items.length > 0 ? "md:grid-cols-2" : ""
          }`}
        >
          {servers.items.length > 0 && (
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-foreground/80 pb-3">
                <h2 className="text-2xl text-foreground">{servers.title}</h2>
                <Link
                  href={servers.allHref as Route}
                  className={`inline-flex min-h-10 shrink-0 items-center rounded-sm text-sm font-medium text-brand underline-offset-4 hover:underline ${FOCUS}`}
                >
                  {servers.allLabel}
                </Link>
              </div>
              {servers.items.length > 0 ? (
                <ul>
                  {servers.items.map((s) => (
                    <li key={s.slug} className="border-b border-input">
                      <Link
                        href={s.href as Route}
                        className={`group grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-3 rounded-sm py-4 ${FOCUS}`}
                      >
                        <span className="mt-0.5">
                          {hasBrandLogo(s.slug) ? (
                            <BrandLogo slug={s.slug} size={20} decorative />
                          ) : null}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-base font-medium text-foreground group-hover:text-brand">
                            {s.name}
                          </h3>
                          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                            {s.tagline}
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          )}
          {reading.items.length > 0 && (
            <div className="min-w-0">
              <h2 className="border-b border-foreground/80 pb-3 text-2xl text-foreground">
                {reading.title}
              </h2>
              <ul
                className={
                  servers.items.length === 0 ? "md:grid md:grid-cols-2 md:gap-x-10" : undefined
                }
              >
                {reading.items.map((r) => (
                  <li key={r.slug} className="border-b border-input">
                    <Link href={r.href as Route} className={`group block rounded-sm py-4 ${FOCUS}`}>
                      <h3 className="text-lg leading-snug text-foreground group-hover:text-brand">
                        {r.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {r.description}
                      </p>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {minRead(r.readingTimeMinutes)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {servers.items.length === 0 && (
            <p className="text-sm text-muted-foreground">{servers.empty}</p>
          )}
        </div>
      </section>
    </>
  );
}
