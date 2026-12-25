"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useMemo } from "react";

import { Tooltip } from "@/components/atoms/Tooltip/Tooltip";
import type { CountDatum } from "@/core";
import { useElementWidth } from "@/hooks/useElementWidth";
import { packBubbles } from "@/utils/chartLayout";
import { cn } from "@/utils/cn";

/** Height of the bubble area, in pixels. */
const chartHeight = 330;

/** Labels and counts, most common first. */
type BubbleChartProps = {
  data: CountDatum[];
};

/**
 * Shrinks a label until its longest word fits across the bubble.
 *
 * @param name - Label written inside the bubble.
 * @param radius - Radius of the bubble, in pixels.
 * @returns Font size in pixels.
 */
function labelSize(name: string, radius: number): number {
  const longestWord = Math.max(...name.split(/\s/).map((word) => word.length));
  return Math.min(12.5, (radius * 2 - 14) / (longestWord * 0.56));
}

/**
 * Packed bubbles whose size follows how many games each label holds.
 */
export function BubbleChart({ data }: BubbleChartProps): ReactNode {
  const t = useTranslations("stats");
  const [ref, width] = useElementWidth();
  const bubbles = useMemo(
    () =>
      packBubbles(
        data.map(({ value }) => value),
        width,
        chartHeight,
      ),
    [data, width],
  );

  return (
    <div className="relative" ref={ref} style={{ height: chartHeight }}>
      <ul>
        {bubbles.map(({ radius, x, y }, index) => {
          const datum = data[index];
          if (!datum) return null;
          const count = t("gamesCount", { count: datum.value });
          return (
            <Tooltip content={`${datum.name}: ${count}`} key={datum.name}>
              <li
                className={cn(
                  "animate-pop ease-spring absolute grid place-content-center overflow-hidden rounded-full p-1.5 text-center leading-[1.15] font-semibold transition-transform duration-280 hover:z-10 hover:scale-107",
                  index === 0
                    ? "bg-primary text-primary-foreground"
                    : index === 1
                      ? "bg-accent text-accent-foreground"
                      : "bg-[color-mix(in_srgb,var(--primary)_26%,var(--card))]",
                )}
                style={{
                  animationDelay: `${index * 60}ms`,
                  fontSize: labelSize(datum.name, radius),
                  height: radius * 2,
                  left: x - radius,
                  top: y - radius,
                  width: radius * 2,
                }}
              >
                <strong className="text-[1.1875rem] font-bold">
                  {datum.value}
                </strong>
                <span className="line-clamp-3 hyphens-auto">{datum.name}</span>
              </li>
            </Tooltip>
          );
        })}
      </ul>
    </div>
  );
}
