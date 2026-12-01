import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { walletFacts } from "@/components/pricing/wallet-copy";

/** The pill on MCPs held back from the sign-up credit (lib/wallet/eligibility.ts). */
export const UNLOCK_LABEL = "Unlocks with first top-up";

/**
 * Soft-pink offer pill with a lock: the MCP is shown, not hidden, and a first
 * top-up unlocks it. The API enforces the rule; this is only the label.
 */
export function LockedPill({
  className,
  locale = "en",
}: {
  className?: string;
  locale?: "en" | "fr";
}) {
  const W = walletFacts(locale);
  const tooltip = `Compute-heavy MCPs (shell, code, browser) require a funded account. Your ${W.signupCredit} free credit covers standard MCPs. Top up from ${W.minTopup} to unlock these.`;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge variant="offer" className={cn("cursor-help", className)}>
            <Lock aria-hidden className="h-3 w-3" />
            {UNLOCK_LABEL}
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="top" align="center" className="max-w-xs">
          <p className="text-sm text-foreground">{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
