"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

import type { SelectOption } from "@/core";
import { cn } from "@/utils/cn";

/** Properties that configure the accessible select primitive. */
type SelectProps = {
  ariaLabel: string;
  className?: string;
  defaultValue?: string;
  name?: string;
  onValueChange?: (value: string) => void;
  options: SelectOption<ReactNode>[];
  value?: string;
};

/**
 * Animated, theme-aware select control backed by Radix primitives.
 *
 * @param root0 - Props.
 * @param root0.ariaLabel - Accessible name announced for the control.
 * @param root0.className - Optional classes merged with the component styles.
 * @param root0.defaultValue - Initial value shown before the user changes the selection.
 * @param root0.name - Form field name submitted with the selected value.
 * @param root0.onValueChange - Callback invoked with the next selected value or values.
 * @param root0.options - Selectable values displayed by the control.
 * @param root0.value - Selected value when the caller controls the component.
 * @returns The rendered select.
 */
export function Select({
  ariaLabel,
  className,
  defaultValue,
  name,
  onValueChange,
  options,
  value,
}: SelectProps): ReactNode {
  return (
    <SelectPrimitive.Root
      {...(defaultValue === undefined ? {} : { defaultValue })}
      {...(name === undefined ? {} : { name })}
      {...(onValueChange === undefined ? {} : { onValueChange })}
      {...(value === undefined ? {} : { value })}
    >
      <SelectPrimitive.Trigger
        aria-label={ariaLabel}
        className={cn(
          "bg-muted hover:bg-muted-strong flex h-11 w-full min-w-0 items-center justify-between gap-2.5 rounded-lg px-3.5 text-left font-semibold transition-colors",
          className,
        )}
      >
        <SelectPrimitive.Value />
        <SelectPrimitive.Icon asChild>
          <ChevronDown className="text-primary size-4.75 transition-transform duration-280 in-data-[state=open]:rotate-180" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          className="float-content bg-popover shadow-float z-110 max-h-[min(19rem,var(--radix-select-content-available-height))] min-w-(--radix-select-trigger-width) overflow-hidden rounded-xl p-1.5"
          collisionPadding={12}
          position="popper"
          sideOffset={6}
        >
          <SelectPrimitive.Viewport className="grid gap-0.5">
            {options.map((option) => (
              <SelectPrimitive.Item
                className="data-[state=checked]:bg-primary! data-[state=checked]:text-primary-foreground relative flex min-h-10.5 cursor-pointer items-center rounded-md py-2 pr-10 pl-3 font-semibold transition-colors outline-none select-none data-highlighted:bg-[color-mix(in_srgb,var(--primary)_13%,var(--popover))]"
                key={option.value}
                value={option.value}
              >
                <SelectPrimitive.ItemText>
                  {option.label}
                </SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="absolute right-3">
                  <Check className="size-4.75" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
