import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

/** Content that slides open and shut, and whether it is open. */
type FoldProps = {
  children: ReactNode;
  id?: string;
  open: boolean;
};

/**
 * Animates its content's height, keeping closed content out of reach of the
 * keyboard and assistive technology.
 */
export function Fold({ children, id, open }: FoldProps): ReactNode {
  return (
    <div
      className={cn(
        "grid transition-[grid-template-rows] duration-280",
        open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
      )}
      id={id}
      inert={!open}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
