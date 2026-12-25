"use client";

import { X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { LibraryFilters } from "@/core";
import { useFilterLabels } from "@/hooks/useFilterLabels";
import { getTaxonomyLabel } from "@/utils/gameTaxonomy";
import {
  clearFilter,
  createLibraryFilters,
  listActiveFilters,
} from "@/utils/libraryFilters";

/** Shared look of one removable filter. */
const chipClass =
  "animate-enter bg-muted-strong hover:bg-primary hover:text-primary-foreground flex min-h-8.5 items-center gap-1.5 rounded-lg px-3 text-[0.8125rem] font-semibold transition-colors";

/** Filter state and its update handler. */
type ActiveFiltersProps = {
  filters: LibraryFilters;
  onChange: (filters: LibraryFilters) => void;
};

/**
 * Shows every active filter as a chip that removes it when pressed.
 */
export function ActiveFilters({
  filters,
  onChange,
}: ActiveFiltersProps): ReactNode {
  const locale = useLocale();
  const t = useTranslations("libraryFilters");
  const weightName = useTranslations("stats.complexity");
  const labels = useFilterLabels();
  const active = listActiveFilters(filters);
  if (active.length === 0) return null;

  /**
   * Names one active filter the way its control does.
   *
   * @param filter - Active filter to name.
   * @returns The text shown on its chip.
   */
  function nameOf(filter: (typeof active)[number]): string {
    const { facet, value = "" } = filter;
    if (facet === "players") return labels.players(filters.players);
    if (facet === "playtime") return labels.playtime(filters.playtime);
    if (facet === "weight") {
      return filters.weight === "all" ? "" : weightName(filters.weight);
    }
    if (facet === "playedFilter") return t(`played.${filters.playedFilter}`);
    if (facet === "favoriteFilter") {
      return t(
        filters.favoriteFilter === "yes" ? "favorite.yes" : "notFavorites",
      );
    }
    if (facet === "gameType") return t(`gameType.${filters.gameType}`);
    return getTaxonomyLabel(
      value,
      facet === "categories" ? "category" : "mechanic",
      locale,
    );
  }

  return (
    <ul aria-label={t("active")} className="-mt-1.5 mb-4 flex flex-wrap gap-2">
      {active.map((filter) => {
        const name = nameOf(filter);
        return (
          <li key={`${filter.facet}-${filter.value ?? ""}`}>
            <button
              aria-label={t("remove", { name })}
              className={chipClass}
              onClick={() =>
                onChange(clearFilter(filters, filter.facet, filter.value))
              }
              type="button"
            >
              {name}
              <X aria-hidden="true" className="size-3.75" />
            </button>
          </li>
        );
      })}
      {active.length > 1 ? (
        <li>
          <button
            className={chipClass}
            onClick={() =>
              onChange({
                ...createLibraryFilters(),
                query: filters.query,
                sort: filters.sort,
              })
            }
            type="button"
          >
            {t("clearAll")}
          </button>
        </li>
      ) : null}
    </ul>
  );
}
