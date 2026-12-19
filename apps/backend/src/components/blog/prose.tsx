import { cn } from "@/lib/utils";

interface ProseProps {
  className?: string;
  children: React.ReactNode;
}

// Styled wrapper for long-form blog content. Targets descendant elements
// (h2, h3, p, ul, ol, code, pre, blockquote, a, table) so individual article
// pages can write semantic HTML without per-element classes.
// Reading style (docs/DESIGN.md, Hallmark redesign): Hanken Grotesk at the
// reading size, Newsreader heads in one weight, blue underlined links, code
// blocks on ink, quotes on a rule, and tables ruled like the rest of the site
// (no frame) that scroll sideways inside themselves on phones.
export function Prose({ className, children }: ProseProps) {
  return (
    <div
      className={cn(
        // Base text: navy ink at the reading size
        "text-base leading-7 text-foreground sm:text-lg sm:leading-8",
        // Headings: display face, sentence case
        "[&_h2]:mt-16 [&_h2]:scroll-mt-24 [&_h2]:font-display [&_h2]:text-[1.875rem] [&_h2]:leading-tight [&_h2]:tracking-tight [&_h2]:text-foreground sm:[&_h2]:text-[2.25rem]",
        "[&_h3]:mt-10 [&_h3]:scroll-mt-24 [&_h3]:font-display [&_h3]:text-2xl [&_h3]:leading-snug [&_h3]:tracking-tight [&_h3]:text-foreground",
        "[&_h4]:mt-6 [&_h4]:text-lg [&_h4]:font-medium [&_h4]:text-foreground",
        // Paragraphs
        "[&_p]:mt-5",
        // Links: brand blue, underlined so they never rely on colour alone
        "[&_a]:rounded-sm [&_a]:font-medium [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:decoration-2",
        "[&_a:focus-visible]:outline-none [&_a:focus-visible]:ring-2 [&_a:focus-visible]:ring-ring [&_a:focus-visible]:ring-offset-2",
        // Lists: muted markers
        "[&_ul]:mt-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6",
        "[&_ol]:mt-5 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6",
        "[&_li>p]:my-0 [&_li::marker]:text-muted-foreground",
        // Inline code: mono on a quiet fill
        "[&_code]:rounded-md [&_code]:bg-secondary [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.875em] [&_code]:text-foreground",
        // Code blocks
        "[&_pre]:mt-6 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-foreground [&_pre]:p-5 [&_pre]:text-sm [&_pre]:leading-relaxed [&_pre]:text-background",
        "[&_pre_code]:rounded-none [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-[1em] [&_pre_code]:text-background",
        // Blockquote: a blue bar in the margin; italic is kept for quotes
        "[&_blockquote]:mt-8 [&_blockquote]:border-l-2 [&_blockquote]:border-foreground [&_blockquote]:py-1 [&_blockquote]:pl-5 [&_blockquote]:text-foreground",
        "[&_blockquote>p:first-child]:mt-0",
        // Strong / em
        "[&_strong]:font-semibold [&_strong]:text-foreground",
        // Tables: ruled, no frame; they scroll inside themselves on phones
        "[&_table]:mt-8 [&_table]:block [&_table]:w-full [&_table]:max-w-full [&_table]:overflow-x-auto [&_table]:border-t [&_table]:border-foreground/80 [&_table]:text-sm",
        "[&_thead_tr]:border-b [&_thead_tr]:border-input",
        "[&_th]:px-3 [&_th]:py-3 [&_th]:text-left [&_th]:align-bottom [&_th]:text-sm [&_th]:font-medium [&_th]:text-muted-foreground [&_th:first-child]:pl-0",
        "[&_tbody_tr]:border-b [&_tbody_tr]:border-input",
        "[&_td]:px-3 [&_td]:py-3 [&_td]:align-top [&_td:first-child]:pl-0",
        // HR: one hairline
        "[&_hr]:my-10 [&_hr]:border-t [&_hr]:border-border",
        className
      )}
    >
      {children}
    </div>
  );
}
