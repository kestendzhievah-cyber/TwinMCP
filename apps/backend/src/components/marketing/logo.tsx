import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  /** Render the "TwinMCP" wordmark (default true). */
  showWordmark?: boolean;
  /** Side of the square mark, in px (default 28). */
  size?: number;
  /** Show the square mark before the wordmark (default true). */
  mark?: boolean;
  /**
   * A short muted line under the wordmark: `true` for the default
   * ("Managed MCP Runtimes"), a string for a custom one (the dashboard's
   * "Control Plane"). Off by default.
   */
  tagline?: boolean | string;
}

/**
 * The TwinMCP mark: a navy tile holding a T drawn in two pieces, the left arm
 * and the stem in the page colour, the right arm in rose, split by a hairline
 * gap. Two parts of one letter: the twin. Fills are theme tokens, so the tile
 * inverts in dark mode. Vector files of the same drawing live in /public.
 */
export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className={cn("shrink-0", className)}
    >
      <rect width="32" height="32" rx="8" className="fill-foreground" />
      <rect x="6.5" y="8" width="12" height="5" rx="1" className="fill-background" />
      <rect x="13.5" y="8" width="5" height="16.5" rx="1" className="fill-background" />
      <rect x="19.5" y="8" width="6" height="5" rx="1" className="fill-primary" />
    </svg>
  );
}

// The wordmark is Newsreader (the display serif) a step heavier than the
// heads, beside the mark; the optional tagline is the body face, muted.
export function Logo({
  className,
  showWordmark = true,
  size = 28,
  mark = true,
  tagline = false,
}: LogoProps) {
  const taglineText = typeof tagline === "string" ? tagline : "Managed MCP Runtimes";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {mark && <LogoMark size={size} />}
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className="wordmark text-[1.375rem] leading-none text-foreground">TwinMCP</span>
          {tagline && (
            <span className="mt-1 text-xs font-medium text-muted-foreground">{taglineText}</span>
          )}
        </span>
      )}
    </span>
  );
}
