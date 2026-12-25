import type { ReactNode } from "react";

/** How many of the four bars are lit. */
type LevelIconProps = {
  level: number;
};

/**
 * Four rising bars with the first few lit, one per complexity level.
 */
export function LevelIcon({ level }: LevelIconProps): ReactNode {
  return (
    <svg
      aria-hidden="true"
      className="size-5"
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      {[0, 1, 2, 3].map((bar) => (
        <rect
          height={7 + bar * 4}
          key={bar}
          opacity={bar < level ? 1 : 0.28}
          rx="1.5"
          width="4"
          x={1 + bar * 6}
          y={15 - bar * 4}
        />
      ))}
    </svg>
  );
}
