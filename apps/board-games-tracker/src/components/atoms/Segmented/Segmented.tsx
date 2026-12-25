"use client";

import { type ReactNode, useId } from "react";

import { cn } from "@/utils/cn";

/** One choice of a segmented control. */
type SegmentedOption<Value extends string> = {
  icon?: ReactNode;
  label: string;
  value: Value;
};

/** Choices, current value, and surface of a segmented control. */
type SegmentedProps<Value extends string> = {
  className?: string;
  label: string;
  onValueChange: (value: Value) => void;
  options: readonly SegmentedOption<Value>[];
  stacked?: boolean;
  tone?: "card" | "side";
  value: Value;
};

/**
 * Picks one of a few choices, with a thumb that slides to the selected one.
 *
 * Every segment has the same width, so the thumb is placed by index in CSS and
 * needs no measuring. The choices are native radio inputs, which brings arrow
 * keys and form semantics along. `stacked` puts the icon above the label on
 * phones, where four choices would otherwise cut their labels.
 */
export function Segmented<Value extends string>({
  className,
  label,
  onValueChange,
  options,
  stacked = false,
  tone = "card",
  value,
}: SegmentedProps<Value>): ReactNode {
  const name = useId();
  const selected = options.findIndex((option) => option.value === value);

  return (
    <div
      aria-label={label}
      className={cn(
        "relative isolate grid auto-cols-fr grid-flow-col rounded-lg p-1",
        tone === "side" ? "bg-white/10" : "bg-muted",
        className,
      )}
      role="radiogroup"
    >
      {selected === -1 ? null : (
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-y-1 left-1 -z-10 rounded-md transition-transform duration-280",
            tone === "side" ? "bg-side-active" : "bg-primary",
          )}
          style={{
            transform: `translateX(${selected * 100}%)`,
            width: `calc((100% - 0.5rem) / ${options.length})`,
          }}
        />
      )}
      {options.map((option) => (
        <label
          className={cn(
            "has-focus-visible:outline-accent relative flex min-w-0 items-center justify-center rounded-md font-semibold whitespace-nowrap transition-colors duration-280 has-focus-visible:outline-3 [&_svg]:size-4.75 [&_svg]:shrink-0",
            stacked
              ? "max-md:h-13.5 max-md:flex-col max-md:gap-1 max-md:px-0.5 max-md:text-xs md:h-9 md:gap-2 md:px-3"
              : "h-9 gap-1.5 px-1.5 sm:gap-2 sm:px-3",
            tone === "side"
              ? "has-checked:text-side-active-foreground not-has-checked:hover:bg-white/8"
              : "has-checked:text-primary-foreground not-has-checked:hover:text-primary",
          )}
          key={option.value}
        >
          <input
            checked={option.value === value}
            className="sr-only"
            name={name}
            onChange={() => onValueChange(option.value)}
            type="radio"
            value={option.value}
          />
          {option.icon}
          <span className="max-w-full truncate">{option.label}</span>
        </label>
      ))}
    </div>
  );
}
