import { Info } from "lucide-react";
import type { ReactNode } from "react";

import { Tooltip } from "@/components/atoms/Tooltip/Tooltip";

/** Explanation shown on request beside a title. */
type InfoHintProps = {
  children: string;
};

/**
 * Small information icon that explains the title beside it.
 *
 * @param root0 - Props.
 * @param root0.children - Explanation of what the control or chart does.
 * @returns The rendered icon with its tooltip.
 */
export function InfoHint({ children }: InfoHintProps): ReactNode {
  return (
    <Tooltip content={children} openOnTap tone="card">
      <button
        aria-label={children}
        className="text-muted-foreground hover:text-primary -m-1.5 inline-grid size-7 shrink-0 place-items-center rounded-md align-middle transition-colors"
        type="button"
      >
        <Info aria-hidden="true" className="size-4" />
      </button>
    </Tooltip>
  );
}
