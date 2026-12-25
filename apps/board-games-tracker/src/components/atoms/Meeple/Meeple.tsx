import type { SVGProps } from "react";
import type { ReactNode } from "react";

/**
 * Draws the wooden game figure used for players and played games.
 */
export function Meeple(props: SVGProps<SVGSVGElement>): ReactNode {
  return (
    <svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24" {...props}>
      <path d="M12 2.2a3.7 3.7 0 0 0-3.5 4.9C5.6 7.9 2 9.6 2 11.6c0 1.3 1 1.9 2.3 1.9h2.9c-.6 2.2-2.4 4.6-3.3 6.6-.5 1.1.1 1.9 1.3 1.9h4.1c.7 0 1.1-.3 1.4-.9l1.3-2.5 1.3 2.5c.3.6.7.9 1.4.9h4.1c1.2 0 1.8-.8 1.3-1.9-.9-2-2.7-4.4-3.3-6.6h2.9c1.3 0 2.3-.6 2.3-1.9 0-2-3.6-3.7-6.5-4.5A3.7 3.7 0 0 0 12 2.2z" />
    </svg>
  );
}
