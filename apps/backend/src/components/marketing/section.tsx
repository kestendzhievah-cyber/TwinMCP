import { cn } from "@/lib/utils";

interface SectionProps {
  id?: string;
  eyebrow?: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
  containerClassName?: string;
  /** A 1px hairline on top of the section. */
  bordered?: boolean;
  /**
   * Section ground: `default` is the page's light blue, `alt` the alternate
   * band (spec §3.6: alternate the two between sections), `band` the strong
   * band. Never put small rose text on `band` (contrast 4.46).
   */
  tone?: "default" | "alt" | "band";
  /**
   * Split layout for interior pages: the head on four of twelve columns
   * (sticky from lg), the content on the other eight. Without a head, the
   * content still sits on columns 5 to 12 so the sections of a page align.
   */
  split?: boolean;
  children: React.ReactNode;
}

const TONES: Record<NonNullable<SectionProps["tone"]>, string> = {
  default: "",
  alt: "bg-surface-alt",
  band: "bg-surface-band",
};

// A marketing section ("Clear sky", Hallmark redesign): `py-16 md:py-24`
// rhythm, the 16px phone gutter, and a left-aligned header: the serif H2 at
// section size and a muted lead (the `eyebrow` prop is kept for callers and
// no longer rendered). `split` puts the head beside the content.
export function Section({
  id,
  eyebrow,
  title,
  description,
  className,
  containerClassName,
  bordered = false,
  tone = "default",
  split = false,
  children,
}: SectionProps) {
  const hasHead = Boolean(title || description);
  // A head longer than a few words would stack into a tower in four columns:
  // it runs across the row instead, above the body on columns 5 to 12.
  const wide = split && typeof title === "string" && title.length > 34;
  const side = split && !wide;
  void eyebrow;
  return (
    <section
      id={id}
      className={cn(
        "w-full py-16 md:py-24",
        TONES[tone],
        bordered && "border-t border-border",
        className
      )}
    >
      <div
        className={cn(
          "mx-auto max-w-6xl px-4 sm:px-6",
          split && "grid gap-10 lg:grid-cols-12 lg:gap-x-10",
          containerClassName
        )}
      >
        {hasHead && (
          <div
            className={
              wide
                ? "min-w-0 lg:col-span-12"
                : split
                  ? "min-w-0 lg:col-span-4"
                  : "mb-10 max-w-3xl md:mb-14"
            }
          >
            <div className={side ? "lg:sticky lg:top-28" : undefined}>
              {title && (
                <h2
                  className={cn(
                    "font-display leading-[1.05] tracking-tight",
                    side ? "max-w-[14ch] text-4xl md:text-5xl" : "max-w-[22ch] text-4xl md:text-5xl"
                  )}
                >
                  {title}
                </h2>
              )}
              {description && (
                <p
                  className={cn(
                    "text-muted-foreground",
                    side ? "mt-5 max-w-[42ch] text-base md:text-lg" : "mt-5 max-w-[60ch] text-lg"
                  )}
                >
                  {description}
                </p>
              )}
            </div>
          </div>
        )}
        {split ? (
          <div className={cn("min-w-0 lg:col-span-8", (!hasHead || wide) && "lg:col-start-5")}>
            {children}
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}
