import type { ReactNode } from "react";

/** BoardGameGeek weight on its one-to-five scale. */
type WeightBarProps = {
  weight: number;
};

/**
 * Five blocks filled up to a game's complexity.
 */
export function WeightBar({ weight }: WeightBarProps): ReactNode {
  return (
    <span aria-hidden="true" className="flex gap-1">
      {[0, 1, 2, 3, 4].map((step) => (
        <span
          className="bg-muted-strong h-2.25 w-5 overflow-hidden rounded-[0.1875rem]"
          key={step}
        >
          <span
            className="bg-accent animate-grow-x block h-full origin-left"
            style={{
              width: `${Math.min(1, Math.max(0, weight - step)) * 100}%`,
            }}
          />
        </span>
      ))}
    </span>
  );
}
