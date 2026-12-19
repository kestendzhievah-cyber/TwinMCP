import Link from "next/link";
import type { Route } from "next";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";
import { offerCopy, offerFacts } from "./offer-badge";

// "What €10 gets you": the sign-up credit as three figures (calls OR CPU time,
// and the server it includes), the mandatory small print and the offer CTA.
// Figures come from offerFacts() (wallet facts + FREE_MCP_LIMIT).

/**
 * The three "what the credit buys" figures with their "or" / "Included"
 * joiners, each under a top hairline, the figure in the display serif.
 * Reused by the onboarding welcome step (`size="sm"`). Server-safe.
 */
export function OfferFacts({
  locale = "en",
  size = "md",
  className,
}: {
  locale?: Locale;
  size?: "sm" | "md";
  className?: string;
}) {
  const f = offerFacts(locale);
  const [a, b, c] = f.cells;
  const sm = size === "sm";
  // Across, the joiners sit between the cells; stacked (one column), each one
  // opens the next cell under its rule instead.
  const cell = (x: { figure: string; label: string }, lead?: string) => (
    <div className={cn("grid content-start gap-2 border-t border-input", sm ? "pt-3" : "pt-5")}>
      {lead && (
        <span
          aria-hidden
          className={cn(
            "text-sm font-medium text-muted-foreground",
            sm ? "sm:hidden" : "md:hidden"
          )}
        >
          {lead}
        </span>
      )}
      <span
        className={cn(
          "font-display leading-none tracking-tight text-foreground tabular-nums",
          sm ? "text-3xl" : "text-5xl md:text-6xl"
        )}
      >
        {x.figure}
      </span>
      <span className={cn("text-muted-foreground", sm ? "text-sm" : "text-base")}>{x.label}</span>
    </div>
  );
  const joiner = (label: string) => (
    <span
      className={cn(
        "hidden text-sm font-medium text-muted-foreground",
        sm ? "sm:block sm:pt-4" : "md:block md:pt-7"
      )}
    >
      {label}
    </span>
  );
  return (
    <div
      className={cn(
        "grid gap-x-6 gap-y-4",
        sm
          ? "sm:grid-cols-[1fr_auto_1fr_auto_1fr]"
          : "md:grid-cols-[1fr_auto_1fr_auto_1fr] md:gap-x-8",
        className
      )}
    >
      {cell(a)}
      {joiner(f.joiners[0])}
      {cell(b, f.joiners[0])}
      {joiner(f.joiners[1])}
      {cell(c, f.joiners[1])}
    </div>
  );
}

// The credit, set as figures: the head and the action on one row, the three
// figures across the container, the small print under them. No tinted box.
export function OfferBand({ locale = "en" }: { locale?: Locale }) {
  const f = offerFacts(locale);
  const o = offerCopy(locale);
  return (
    <section id="offer" className="scroll-mt-20 bg-background py-24 md:py-32">
      <div data-sticky-cta-hide className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-x-10">
          <h2 className="text-4xl leading-[1.05] text-foreground md:text-5xl lg:col-span-8">
            {f.title}
          </h2>
          <div className="lg:col-span-4 lg:justify-self-end">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href={o.signUpHref as Route} data-cta-location="offer_band">
                {o.cta}
              </Link>
            </Button>
          </div>
        </div>
        <OfferFacts locale={locale} className="mt-14" />
        <p className="mt-10 max-w-[68ch] text-sm leading-relaxed text-muted-foreground">
          {f.smallPrint}
        </p>
      </div>
    </section>
  );
}
