import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

/** Optional classes for the placeholder card. */
type GameCardSkeletonProps = {
  className?: string;
};

/**
 * Outlines a library card while its data loads.
 *
 * The placeholder is decorative; the surrounding region announces progress
 * and supplies the pulse animation.
 */
export function GameCardSkeleton({
  className,
}: GameCardSkeletonProps): ReactNode {
  return (
    <div className={cn("bg-card flex gap-3.5 rounded-xl p-2.5", className)}>
      <div className="bg-muted h-31 w-26 shrink-0 rounded-md" />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5 pt-1">
        <div className="bg-muted h-4.5 w-3/5 rounded-sm" />
        <div className="bg-muted h-3.5 w-1/4 rounded-sm" />
        <div className="bg-muted h-5 w-4/5 rounded-sm" />
        <div className="bg-muted mt-auto mb-1 h-4 w-11/12 rounded-sm" />
      </div>
    </div>
  );
}
