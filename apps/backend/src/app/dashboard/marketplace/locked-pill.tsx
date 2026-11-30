import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/** The pill on MCPs held back from the sign-up credit (lib/wallet/eligibility.ts). */
export const UNLOCK_LABEL = "Unlocks with first top-up";
export const UNLOCK_TOOLTIP = "Compute-heavy MCPs (shell, code, browser) require a funded account. Your €10 free credit covers standard MCPs. Top up from €5 to unlock these.";

/**
 * Soft-pink offer pill with a lock: the MCP is shown, not hidden, and a first
 * top-up unlocks it. The API enforces the rule; this is only the label.
 */
export function LockedPill({ className }: { className?: string }) {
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
          <p className="text-sm text-foreground">{UNLOCK_TOOLTIP}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
