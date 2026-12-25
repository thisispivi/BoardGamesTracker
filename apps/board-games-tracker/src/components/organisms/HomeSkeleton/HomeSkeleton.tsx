import type { ReactNode } from "react";

/** Accessible label announced while the home page streams. */
type HomeSkeletonProps = {
  label: string;
};

/**
 * Reserves the greeting, the shelf, and the totals while the home page loads.
 */
export function HomeSkeleton({ label }: HomeSkeletonProps): ReactNode {
  return (
    <div aria-busy="true" aria-label={label} role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="animate-pulse">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3.5 md:mb-5">
          <div className="bg-muted-strong h-11 w-120 max-w-full rounded-lg" />
          <div className="bg-muted-strong h-13.5 w-full rounded-lg md:w-56" />
        </div>
        <div className="bg-side h-90 rounded-3xl" />
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <div className="bg-card h-44 rounded-2xl" />
          <div className="bg-card h-44 rounded-2xl" />
          <div className="bg-card h-44 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
