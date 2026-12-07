"use client";

import type { ReactNode } from "react";

import {
  rankingLabelGap,
  rankingLabelHeight,
  rankingLabelInset,
  rankingLabelWidth,
} from "@/utils/chartTheme";

/** Placement and text supplied by Recharts for one ranking axis tick. */
type RankingTickProps = {
  payload?: { value?: string };
  y?: number;
};

/**
 * Ranking axis label rendered flush with the left edge of the plotting area.
 *
 * The label is laid out as text in a box the width of its gutter, so the
 * browser ellipsizes it exactly where the bars begin. Counting characters
 * instead let a wide-glyph name spill its ellipsis over the first bar, since
 * the same count measures wider in capitals than in lower case.
 *
 * @param root0 - Props.
 * @param root0.payload - Axis entry carrying the label of the row.
 * @param root0.y - Vertical center of the row, in pixels.
 * @returns The label of one ranked row.
 */
export function RankingTick({ payload, y }: RankingTickProps): ReactNode {
  return (
    <foreignObject
      height={rankingLabelHeight}
      width={rankingLabelWidth - rankingLabelInset - rankingLabelGap}
      x={rankingLabelInset}
      y={(y ?? 0) - rankingLabelHeight / 2}
    >
      <span className="text-foreground block truncate text-[0.8125rem] leading-5">
        {payload?.value ?? ""}
      </span>
    </foreignObject>
  );
}
