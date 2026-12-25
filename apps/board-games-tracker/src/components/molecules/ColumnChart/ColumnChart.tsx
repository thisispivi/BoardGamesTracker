"use client";

import type { ReactNode } from "react";

import { Tooltip } from "@/components/atoms/Tooltip/Tooltip";
import { cn } from "@/utils/cn";

/** One column: what it stands for, its height, and its spoken description. */
type Column = {
  description: string;
  label: string;
  value: number;
};

/** Columns, their color, and an optional selection. */
type ColumnChartProps = {
  columns: Column[];
  icon?: ReactNode;
  onSelect?: (index: number) => void;
  selected?: number;
  tone?: "accent" | "primary";
};

/**
 * Columns that grow into place, each with its count on top.
 *
 * With `onSelect` every column is a button and only the selected one is lit.
 */
export function ColumnChart({
  columns,
  icon,
  onSelect,
  selected,
  tone = "primary",
}: ColumnChartProps): ReactNode {
  const highest = Math.max(...columns.map(({ value }) => value), 1);
  const lit = tone === "accent" ? "bg-accent" : "bg-primary";

  return (
    <ul className="flex min-h-62.5 flex-1 gap-1.5 md:gap-2.5">
      {columns.map(({ description, label, value }, index) => {
        const content = (
          <>
            <strong className="font-bold">{value}</strong>
            {value > 0 ? (
              <span
                className={cn(
                  "animate-grow-y w-full max-w-13.5 origin-bottom rounded-[0.5625rem] transition-colors duration-280",
                  onSelect && index !== selected
                    ? "bg-muted-strong group-hover/column:bg-[color-mix(in_srgb,var(--primary)_45%,var(--card))]"
                    : lit,
                )}
                style={{
                  animationDelay: `${index * 70}ms`,
                  height: `${(value / highest) * 78}%`,
                }}
              />
            ) : null}
            <span
              className={cn(
                "flex min-h-8 items-start gap-0.75 text-center text-[0.8125rem] leading-tight [&_svg]:size-3.75",
                onSelect ? "items-center font-bold" : "text-muted-foreground",
              )}
            >
              {label}
              {icon}
            </span>
          </>
        );
        const columnClass =
          "group/column flex size-full flex-col items-center justify-end gap-1.5 rounded-lg";
        return (
          <li className="min-w-0 flex-1" key={label}>
            {onSelect ? (
              <button
                aria-label={description}
                aria-pressed={index === selected}
                className={columnClass}
                onClick={() => onSelect(index)}
                type="button"
              >
                {content}
              </button>
            ) : (
              <Tooltip content={description}>
                <div className={columnClass}>{content}</div>
              </Tooltip>
            )}
          </li>
        );
      })}
    </ul>
  );
}
