"use client";

import { ChevronDown, type LucideIcon } from "lucide-react";
import { type ReactNode, useId, useState } from "react";

import { Fold } from "@/components/atoms/Fold/Fold";
import { SearchField } from "@/components/atoms/SearchField/SearchField";
import type { MultiSelectOption } from "@/core";
import { cn } from "@/utils/cn";
import { normalizeSearchText } from "@/utils/search";

/** Choices, wording, and chosen values of one list filter. */
type MultiSelectProps = {
  emptyLabel: string;
  icon: LucideIcon;
  label: string;
  onValueChange: (values: string[]) => void;
  options: MultiSelectOption[];
  searchPlaceholder: string;
  values: string[];
};

/**
 * Searchable set of choices that unfolds in place, each with its game count.
 */
export function MultiSelect({
  emptyLabel,
  icon: Icon,
  label,
  onValueChange,
  options,
  searchPlaceholder,
  values,
}: MultiSelectProps): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const panelId = useId();
  const term = normalizeSearchText(query);
  const visible = options.filter((option) =>
    normalizeSearchText(option.label).includes(term),
  );

  return (
    <div>
      <button
        aria-controls={panelId}
        aria-expanded={isOpen}
        className="bg-muted hover:bg-muted-strong flex h-11 w-full items-center gap-2.5 rounded-lg px-3.5 text-left font-semibold transition-colors"
        onClick={() => setIsOpen(!isOpen)}
        type="button"
      >
        <Icon aria-hidden="true" className="text-primary size-4.75" />
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {values.length > 0 ? (
          <span className="text-accent">{values.length}</span>
        ) : null}
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "text-primary size-4.75 transition-transform duration-280",
            isOpen && "rotate-180",
          )}
        />
      </button>
      <Fold id={panelId} open={isOpen}>
        <div className="p-1 pt-2">
          <SearchField
            className="mb-2"
            label={searchPlaceholder}
            onValueChange={setQuery}
            placeholder={searchPlaceholder}
            value={query}
          />
          <div
            aria-label={label}
            className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto overscroll-contain p-1"
            role="group"
          >
            {visible.map((option) => {
              const isChosen = values.includes(option.value);
              return (
                <button
                  aria-pressed={isChosen}
                  className="bg-muted hover:bg-muted-strong aria-pressed:bg-primary aria-pressed:text-primary-foreground min-h-8.5 rounded-lg px-2.75 py-1 text-left text-[0.8125rem] font-semibold transition-colors"
                  key={option.value}
                  onClick={() =>
                    onValueChange(
                      isChosen
                        ? values.filter((value) => value !== option.value)
                        : [...values, option.value],
                    )
                  }
                  type="button"
                >
                  {option.label}
                  <span className="ml-1.5 text-xs font-medium">
                    {option.count}
                  </span>
                </button>
              );
            })}
            {visible.length === 0 ? (
              <p className="text-muted-foreground px-1.5 py-2">{emptyLabel}</p>
            ) : null}
          </div>
        </div>
      </Fold>
    </div>
  );
}
