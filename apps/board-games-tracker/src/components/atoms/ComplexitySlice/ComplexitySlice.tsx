"use client";

import type { ReactNode } from "react";
import type { PieSectorShapeProps } from "recharts";
import { Sector } from "recharts";

import { fittingCornerRadius } from "@/utils/fittingCornerRadius";

/**
 * Complexity ring slice that keeps its rounded corners at any slice width.
 *
 * Recharts hangs pointer handling on the layer wrapping the shape and reads the
 * item attributes off the drawn path for touch, so both are forwarded while the
 * remaining sector props are re-derived here.
 *
 * @param root0 - Sector geometry and presentation supplied by Recharts.
 * @param root0."data-recharts-item-id" - Identifier of the owning graphical item.
 * @param root0."data-recharts-item-index" - Position of the slice in the data.
 * @param root0.cornerRadius - Rounding requested by the chart, in pixels.
 * @param root0.cx - Horizontal center of the ring, in pixels.
 * @param root0.cy - Vertical center of the ring, in pixels.
 * @param root0.endAngle - Trailing edge of the slice, in degrees.
 * @param root0.fill - Color painted inside the slice.
 * @param root0.innerRadius - Inner edge of the ring, in pixels.
 * @param root0.outerRadius - Outer edge of the ring, in pixels.
 * @param root0.startAngle - Leading edge of the slice, in degrees.
 * @returns One rounded sector of the complexity ring.
 */
export function ComplexitySlice({
  "data-recharts-item-id": itemId,
  "data-recharts-item-index": itemIndex,
  cornerRadius,
  cx,
  cy,
  endAngle,
  fill,
  innerRadius,
  outerRadius,
  startAngle,
}: PieSectorShapeProps): ReactNode {
  return (
    <Sector
      cornerRadius={fittingCornerRadius({
        cornerRadius: cornerRadius ?? 0,
        endAngle,
        innerRadius,
        outerRadius,
        startAngle,
      })}
      cx={cx}
      cy={cy}
      data-recharts-item-id={itemId}
      data-recharts-item-index={itemIndex}
      endAngle={endAngle}
      {...(fill === undefined ? {} : { fill })}
      innerRadius={innerRadius}
      outerRadius={outerRadius}
      startAngle={startAngle}
      stroke="none"
    />
  );
}
