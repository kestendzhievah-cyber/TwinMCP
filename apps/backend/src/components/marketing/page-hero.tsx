import { cn } from "@/lib/utils";

// Interior pages (solutions, comparisons, security, use cases) open and close
// the way the home page does: a left-aligned head on seven of twelve columns
// with an optional real thing beside it, and a full-width band before the
// footer. The H1 is the page's own words; nothing here adds copy.

interface PageHeroProps {
  /** The breadcrumb trail, rendered above the head. */
  breadcrumbs?: React.ReactNode;
  title: React.ReactNode;
  lead?: React.ReactNode;
  /** The hero's buttons: the rose one first. */
  actions?: React.ReactNode;
  /** Under the actions: the offer terms or a line of facts. */
  after?: React.ReactNode;
  /** Columns 8 to 12 from lg: something the page shows rather than says. */
  aside?: React.ReactNode;
  /** "wide" gives the aside seven columns and the text five (a config to read whole). */
  asideWidth?: "default" | "wide";
  /** Where the aside sits against the text: on its last line (default) or its middle. */
  asideAlign?: "end" | "center";
  className?: string;
}

export function PageHero({
  breadcrumbs,
  title,
  lead,
  actions,
  after,
  aside,
  asideWidth = "default",
  asideAlign = "end",
  className,
}: PageHeroProps) {
  return (
    <section className={cn("border-b border-border pb-16 pt-8 md:pb-20 md:pt-10", className)}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {breadcrumbs}
        <div
          className={cn(
            "grid gap-12",
            breadcrumbs ? "mt-10 md:mt-14" : "mt-6 md:mt-10",
            aside && "lg:grid-cols-12 lg:gap-x-10",
            aside && (asideAlign === "center" ? "lg:items-center" : "lg:items-end")
          )}
        >
          <div
            className={cn(
              "min-w-0",
              aside && (asideWidth === "wide" ? "lg:col-span-5" : "lg:col-span-7")
            )}
          >
            <h1 className="max-w-[20ch] text-[2.5rem] leading-[1.04] text-foreground [overflow-wrap:break-word] sm:text-5xl lg:text-[3.5rem]">
              {title}
            </h1>
            {lead && (
              <p className="mt-6 max-w-[56ch] text-lg text-muted-foreground md:text-xl">{lead}</p>
            )}
            {actions && (
              <div className="mt-10 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                {actions}
              </div>
            )}
            {after && <div className="mt-6">{after}</div>}
          </div>
          {aside && (
            <div
              className={cn("min-w-0", asideWidth === "wide" ? "lg:col-span-7" : "lg:col-span-5")}
            >
              {aside}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

interface ClosingBandProps {
  title: React.ReactNode;
  body?: React.ReactNode;
  /** The band's buttons: the rose one first. */
  actions: React.ReactNode;
  /** Under the buttons: the offer terms or a quiet extra way in. */
  after?: React.ReactNode;
}

/**
 * The last section before the footer, built like the home page's: the head
 * on seven columns, the action on five, on the strong band, flush with the
 * footer (footer.tsx drops its top margin after `data-final-cta`).
 */
export function ClosingBand({ title, body, actions, after }: ClosingBandProps) {
  return (
    <section
      data-sticky-cta-hide
      data-final-cta
      className="border-t border-border bg-surface-band py-20 md:py-28"
    >
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-x-10">
        <div className="min-w-0 lg:col-span-7">
          <h2 className="max-w-[20ch] text-4xl leading-[1.05] text-foreground md:text-5xl">
            {title}
          </h2>
          {body && <p className="mt-6 max-w-xl text-lg text-muted-foreground">{body}</p>}
        </div>
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap lg:flex-col xl:flex-row">
            {actions}
          </div>
          {after}
        </div>
      </div>
    </section>
  );
}
