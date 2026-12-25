"use client";

import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import type { ReactNode } from "react";

/** Element that triggers a tooltip and the content it reveals. */
type TooltipProps = {
  children: React.ReactElement;
  content: React.ReactNode;
};

/**
 * Accessible themed tooltip with consistent timing, spacing, and animation.
 */
export function Tooltip({ children, content }: TooltipProps): ReactNode {
  return (
    <TooltipPrimitive.Provider delayDuration={250} skipDelayDuration={100}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            className="float-content bg-foreground text-background z-120 max-w-72 rounded-md px-3 py-1.5 text-[0.8125rem] leading-snug font-semibold"
            collisionPadding={8}
            side="top"
            sideOffset={8}
          >
            {content}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
