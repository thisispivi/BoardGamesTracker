import type { ReactNode } from "react";

import { GameCardSkeleton } from "@/components/atoms/GameCardSkeleton/GameCardSkeleton";
import { LibraryGrid } from "@/components/atoms/LibraryGrid/LibraryGrid";

/** Accessible label announced while a library route streams its content. */
type LibraryPageSkeletonProps = {
  label: string;
};

/**
 * Reserves the title row, search row, and first cards during navigation.
 */
export function LibraryPageSkeleton({
  label,
}: LibraryPageSkeletonProps): ReactNode {
  return (
    <div aria-busy="true" aria-label={label} role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="animate-pulse">
        <div className="mb-4 flex flex-wrap items-center gap-2.5 md:mb-5">
          <div className="bg-muted-strong mr-auto h-9 w-48 rounded-lg" />
          <div className="bg-card h-11 w-full rounded-lg md:w-72" />
          <div className="bg-card h-11 w-28 rounded-lg" />
          <div className="bg-muted-strong h-11 w-36 rounded-lg" />
        </div>
        <LibraryGrid>
          {Array.from({ length: 9 }, (_, index) => (
            <GameCardSkeleton key={index} />
          ))}
        </LibraryGrid>
      </div>
    </div>
  );
}
