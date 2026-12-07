/**
 * Saturated series colors, deliberately independent of the interface palette.
 *
 * Every chart paints its marks in a single entry, so bar length rather than a
 * shifting hue carries the comparison. The values are picked to stay legible on
 * both the light and the dark translucent panels.
 */
export const chartColors = {
  amber: "#e8871e",
  emerald: "#12a594",
  indigo: "#6366f1",
  rose: "#e0457b",
  sky: "#0e9ad6",
} as const;

/** Shared value-axis label styling for every Cartesian chart. */
export const axisTick = {
  fill: "var(--foreground)",
  fillOpacity: 0.72,
  fontSize: 12,
};

/** Hover highlight drawn behind the active bar. */
export const tooltipCursor = { fill: "var(--muted)", opacity: 0.5 };

/** Left edge, in pixels, where a ranking label starts inside its gutter. */
export const rankingLabelInset = 2;

/** Horizontal space, in pixels, reserved for the labels of a ranking chart. */
export const rankingLabelWidth = 188;

/** Clear space, in pixels, kept between a ranking label and the bars. */
export const rankingLabelGap = 12;

/** Line box height, in pixels, of one ranking label. */
export const rankingLabelHeight = 20;
