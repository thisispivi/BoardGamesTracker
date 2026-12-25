import type { ReactNode } from "react";

/** Page that has just been navigated to. */
type PageTransitionProps = {
  children: ReactNode;
};

/**
 * Eases every page in, because a template mounts again on each navigation.
 */
export default function PageTransition({
  children,
}: PageTransitionProps): ReactNode {
  return <div className="animate-enter">{children}</div>;
}
