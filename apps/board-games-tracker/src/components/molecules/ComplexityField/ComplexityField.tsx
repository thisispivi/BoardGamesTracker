"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { LevelIcon } from "@/components/atoms/LevelIcon/LevelIcon";
import type { LibraryWeightFilter } from "@/core";
import { gameWeightBands } from "@/utils/gameWeight";

/** Chosen complexity, or `all` for none. */
type ComplexityFieldProps = {
  onValueChange: (value: LibraryWeightFilter) => void;
  value: LibraryWeightFilter;
};

/**
 * Four complexity levels; pressing the chosen one again clears it.
 */
export function ComplexityField({
  onValueChange,
  value,
}: ComplexityFieldProps): ReactNode {
  const t = useTranslations("stats.complexity");
  return (
    <div className="@container">
      <div className="grid grid-cols-2 gap-1.5 @xs:grid-cols-4">
        {gameWeightBands.map((band, index) => (
          <button
            aria-pressed={band === value}
            className="bg-muted hover:bg-muted-strong aria-pressed:bg-primary aria-pressed:text-primary-foreground [&_svg]:text-primary aria-pressed:[&_svg]:text-primary-foreground grid justify-items-center gap-1.25 rounded-lg px-1 py-2.5 text-[0.8125rem] font-semibold transition duration-280 active:scale-96"
            key={band}
            onClick={() => onValueChange(band === value ? "all" : band)}
            type="button"
          >
            <LevelIcon level={index + 1} />
            {t(band)}
          </button>
        ))}
      </div>
    </div>
  );
}
