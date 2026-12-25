import type { ReactNode } from "react";

/** Cards laid out by the grid. */
type LibraryGridProps = {
  children: ReactNode;
};

/**
 * Fits as many game cards per row as their width allows.
 */
export function LibraryGrid({ children }: LibraryGridProps): ReactNode {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,23.125rem),1fr))] items-start gap-3">
      {children}
    </div>
  );
}
