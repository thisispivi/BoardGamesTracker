"use client";

import {
  ArrowDownUp,
  Brain,
  CircleCheck,
  Clock3,
  Heart,
  Layers,
  type LucideIcon,
  Shapes,
  Tags,
  Users,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useMemo } from "react";

import { InfoHint } from "@/components/atoms/InfoHint/InfoHint";
import { Segmented } from "@/components/atoms/Segmented/Segmented";
import { Select } from "@/components/atoms/Select/Select";
import { ComplexityField } from "@/components/molecules/ComplexityField/ComplexityField";
import { MultiSelect } from "@/components/molecules/MultiSelect/MultiSelect";
import { PlayerCountField } from "@/components/molecules/PlayerCountField/PlayerCountField";
import { PlaytimeField } from "@/components/molecules/PlaytimeField/PlaytimeField";
import type {
  LibraryBooleanFilter,
  LibraryFacetGame,
  LibraryFilters,
  LibraryGameType,
  LibrarySort,
  MultiSelectOption,
} from "@/core";
import { useFilterLabels } from "@/hooks/useFilterLabels";
import { getTaxonomyLabel, isExpansionCategory } from "@/utils/gameTaxonomy";
import {
  clearFilter,
  type FilterFacet,
  listActiveFilters,
} from "@/utils/libraryFilters";

const librarySorts: LibrarySort[] = [
  "nameAscending",
  "nameDescending",
  "weightAscending",
  "weightDescending",
  "timeAscending",
  "timeDescending",
];

const libraryGameTypes: LibraryGameType[] = ["all", "baseGames", "expansions"];

const libraryBooleanFilters: LibraryBooleanFilter[] = ["all", "yes", "no"];

/**
 * Counts the games behind each category or mechanic, most common first.
 *
 * Expansion marker categories are dropped because the game-type filter already
 * covers them.
 *
 * @param games - Games whose taxonomy fills the list.
 * @param taxonomy - Which of the two lists to build.
 * @param locale - Language of the labels.
 * @returns One option per value found.
 */
function facetOptions(
  games: LibraryFacetGame[],
  taxonomy: "categories" | "mechanics",
  locale: string,
): MultiSelectOption[] {
  const counts = new Map<string, number>();
  for (const game of games) {
    for (const value of new Set(game[taxonomy])) {
      if (taxonomy === "categories" && isExpansionCategory(value)) continue;
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return [...counts]
    .map(([value, count]) => ({
      count,
      label: getTaxonomyLabel(
        value,
        taxonomy === "categories" ? "category" : "mechanic",
        locale,
      ),
      value,
    }))
    .sort(
      (left, right) =>
        right.count - left.count ||
        left.label.localeCompare(right.label, locale),
    );
}

/** Filter state, the games behind it, and which optional filters are offered. */
type GameFiltersProps = {
  filters: LibraryFilters;
  games: LibraryFacetGame[];
  onChange: (filters: LibraryFilters) => void;
  showFavorites?: boolean;
  showGameType?: boolean;
  showPlayed?: boolean;
  showSort?: boolean;
};

/**
 * Every filter of a library, shared by the filter sheet and the game picker.
 */
export function GameFilters({
  filters,
  games,
  onChange,
  showFavorites = false,
  showGameType = false,
  showPlayed = false,
  showSort = false,
}: GameFiltersProps): ReactNode {
  const locale = useLocale();
  const t = useTranslations("libraryFilters");
  const weightName = useTranslations("stats.complexity");
  const labels = useFilterLabels();
  const active = new Set(
    listActiveFilters(filters).map((filter) => filter.facet),
  );
  const categories = useMemo(
    () => facetOptions(games, "categories", locale),
    [games, locale],
  );
  const mechanics = useMemo(
    () => facetOptions(games, "mechanics", locale),
    [games, locale],
  );

  /**
   * Prepares the clear button of one filter.
   *
   * @param facet - Filter the button belongs to.
   * @returns The handler, or null while the filter is not set.
   */
  function clearing(facet: FilterFacet): (() => void) | null {
    return active.has(facet)
      ? () => onChange(clearFilter(filters, facet))
      : null;
  }

  return (
    <div className="grid gap-5.5">
      <FilterField
        hint={t("hints.players")}
        icon={Users}
        label={t("names.players")}
        onClear={clearing("players")}
        value={labels.players(filters.players)}
      >
        <PlayerCountField
          games={games}
          onValueChange={(players) => onChange({ ...filters, players })}
          value={filters.players}
        />
      </FilterField>
      <FilterField
        hint={t("hints.playtime")}
        icon={Clock3}
        label={t("names.playtime")}
        onClear={clearing("playtime")}
        value={labels.playtime(filters.playtime)}
      >
        <PlaytimeField
          games={games}
          onValueChange={(playtime) => onChange({ ...filters, playtime })}
          value={filters.playtime}
        />
      </FilterField>
      <FilterField
        hint={t("hints.complexity")}
        icon={Brain}
        label={t("names.complexity")}
        onClear={clearing("weight")}
        value={
          filters.weight === "all"
            ? t("anyComplexity")
            : weightName(filters.weight)
        }
      >
        <ComplexityField
          onValueChange={(weight) => onChange({ ...filters, weight })}
          value={filters.weight}
        />
      </FilterField>
      {showPlayed ? (
        <FilterField
          hint={t("hints.played")}
          icon={CircleCheck}
          label={t("names.played")}
          onClear={clearing("playedFilter")}
        >
          <Segmented
            label={t("names.played")}
            onValueChange={(playedFilter) =>
              onChange({ ...filters, playedFilter })
            }
            options={libraryBooleanFilters.map((value) => ({
              label: t(`played.${value}`),
              value,
            }))}
            value={filters.playedFilter}
          />
        </FilterField>
      ) : null}
      {showFavorites ? (
        <FilterField
          hint={t("hints.favorites")}
          icon={Heart}
          label={t("names.favorites")}
          onClear={clearing("favoriteFilter")}
        >
          <Segmented
            label={t("names.favorites")}
            onValueChange={(favoriteFilter) =>
              onChange({ ...filters, favoriteFilter })
            }
            options={libraryBooleanFilters.map((value) => ({
              label: t(`favorite.${value}`),
              value,
            }))}
            value={filters.favoriteFilter}
          />
        </FilterField>
      ) : null}
      {showGameType ? (
        <FilterField
          hint={t("hints.gameType")}
          icon={Layers}
          label={t("names.gameType")}
          onClear={clearing("gameType")}
        >
          <Segmented
            label={t("names.gameType")}
            onValueChange={(gameType) => onChange({ ...filters, gameType })}
            options={libraryGameTypes.map((value) => ({
              label: t(`gameType.${value}`),
              value,
            }))}
            value={filters.gameType}
          />
        </FilterField>
      ) : null}
      <FilterField
        hint={t("hints.taxonomy")}
        icon={Tags}
        label={t("names.taxonomy")}
        onClear={
          active.has("categories") || active.has("mechanics")
            ? () => onChange({ ...filters, categories: [], mechanics: [] })
            : null
        }
      >
        <div className="grid gap-2">
          <MultiSelect
            emptyLabel={t("noFilterOptions")}
            icon={Tags}
            label={t("names.categories")}
            onValueChange={(values) =>
              onChange({ ...filters, categories: values })
            }
            options={categories}
            searchPlaceholder={t("searchCategories")}
            values={filters.categories}
          />
          <MultiSelect
            emptyLabel={t("noFilterOptions")}
            icon={Shapes}
            label={t("names.mechanics")}
            onValueChange={(values) =>
              onChange({ ...filters, mechanics: values })
            }
            options={mechanics}
            searchPlaceholder={t("searchMechanics")}
            values={filters.mechanics}
          />
        </div>
      </FilterField>
      {showSort ? (
        <FilterField
          hint={t("hints.sort")}
          icon={ArrowDownUp}
          label={t("names.sort")}
          onClear={
            filters.sort === "nameAscending"
              ? null
              : () => onChange({ ...filters, sort: "nameAscending" })
          }
        >
          <Select
            ariaLabel={t("names.sort")}
            onValueChange={(value) =>
              onChange({
                ...filters,
                sort:
                  librarySorts.find((sort) => sort === value) ??
                  "nameAscending",
              })
            }
            options={librarySorts.map((value) => ({
              label: t(`sort.${value}`),
              value,
            }))}
            value={filters.sort}
          />
        </FilterField>
      ) : null}
    </div>
  );
}

/** Name, explanation, and current value shown above one filter. */
type FilterFieldProps = {
  children: ReactNode;
  hint: string;
  icon: LucideIcon;
  label: string;
  onClear: (() => void) | null;
  value?: string;
};

/**
 * Names one filter, says what it is set to, and clears it.
 */
function FilterField({
  children,
  hint,
  icon: Icon,
  label,
  onClear,
  value,
}: FilterFieldProps): ReactNode {
  const t = useTranslations("libraryFilters");
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex min-h-8 items-center gap-2 font-bold">
        <Icon aria-hidden="true" className="text-primary size-4.75 shrink-0" />
        {label}
        <InfoHint>{hint}</InfoHint>
        <span className="ml-auto flex min-w-0 items-center gap-1 text-right font-semibold">
          {value === undefined ? null : (
            <span className={onClear ? "text-accent" : "text-muted-foreground"}>
              {value}
            </span>
          )}
          {onClear ? (
            <button
              aria-label={t("clear", { name: label })}
              className="text-primary hover:bg-muted animate-pop flex h-8 shrink-0 items-center gap-1 rounded-md px-2 transition-colors"
              onClick={onClear}
              type="button"
            >
              <X aria-hidden="true" className="size-4" />
              {t("clearShort")}
            </button>
          ) : null}
        </span>
      </div>
      {children}
    </div>
  );
}
