import type { ReactNode } from "react";

/** Page that has just been navigated to. */
type PageTransitionProps = {
  children: ReactNode;
};

/**
 * Fades in what tiles contain, on navigation and whenever content replaces an
 * outline, while the tiles themselves stay solid.
 */
export default function PageTransition({
  children,
}: PageTransitionProps): ReactNode {
  return <div className="settle">{children}</div>;
}
