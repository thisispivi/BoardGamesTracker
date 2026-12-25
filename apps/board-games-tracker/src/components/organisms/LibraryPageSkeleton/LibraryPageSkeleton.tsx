import type { ReactNode } from "react";

import { GameCardSkeleton } from "@/components/atoms/GameCardSkeleton/GameCardSkeleton";
import { LibraryGrid } from "@/components/atoms/LibraryGrid/LibraryGrid";
import { PageHeader } from "@/components/atoms/PageHeader/PageHeader";
import { SkeletonRegion } from "@/components/atoms/SkeletonRegion/SkeletonRegion";

/** Title of the library that is loading. */
type LibraryPageSkeletonProps = {
  title: string;
};

/**
 * Outline of a library page: its title, search, filters, and first cards.
 */
export function LibraryPageSkeleton({
  title,
}: LibraryPageSkeletonProps): ReactNode {
  return (
    <SkeletonRegion>
      <PageHeader title={title}>
        <div className="bg-card h-11 flex-1 rounded-lg md:w-65 md:flex-none" />
        <div className="bg-card h-11 w-26.5 rounded-lg" />
        <div className="bone h-11 w-22.5 rounded-lg md:w-36.5" />
      </PageHeader>
      <LibraryGrid>
        {Array.from({ length: 12 }, (_, index) => (
          <GameCardSkeleton key={index} />
        ))}
      </LibraryGrid>
    </SkeletonRegion>
  );
}
