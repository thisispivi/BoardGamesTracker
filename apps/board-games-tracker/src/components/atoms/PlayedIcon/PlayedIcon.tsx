import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

/** Placement and state of the played mark. */
type PlayedIconProps = {
  className?: string;
  filled?: boolean;
};

/**
 * Round tick that turns solid once a game has been played.
 *
 * The tick of a solid mark takes the color in `--tick`, so it stays readable
 * on whatever surface the control sits on.
 */
export function PlayedIcon({
  className,
  filled = false,
}: PlayedIconProps): ReactNode {
  return (
    <svg
      aria-hidden="true"
      className={cn("size-4.75", className)}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" fill={filled ? "currentColor" : "none"} r="10" />
      <path
        d="m8.5 12.2 2.4 2.4 4.6-5"
        stroke={filled ? "var(--tick, var(--card))" : "currentColor"}
      />
    </svg>
  );
}
