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
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useMemo } from "react";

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
import { cn } from "@/utils/cn";
import { getTaxonomyLabel, isExpansionCategory } from "@/utils/gameTaxonomy";
import { listActiveFilters } from "@/utils/libraryFilters";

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

  return (
    <div className="grid gap-5.5">
      <FilterField
        icon={Users}
        isActive={active.has("players")}
        label={t("names.players")}
        value={labels.players(filters.players)}
      >
        <PlayerCountField
          games={games}
          onValueChange={(players) => onChange({ ...filters, players })}
          value={filters.players}
        />
      </FilterField>
      <FilterField
        icon={Clock3}
        isActive={active.has("playtime")}
        label={t("names.playtime")}
        value={labels.playtime(filters.playtime)}
      >
        <PlaytimeField
          games={games}
          onValueChange={(playtime) => onChange({ ...filters, playtime })}
          value={filters.playtime}
        />
      </FilterField>
      <FilterField
        icon={Brain}
        isActive={active.has("weight")}
        label={t("names.complexity")}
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
        <FilterField icon={CircleCheck} label={t("names.played")}>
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
        <FilterField icon={Heart} label={t("names.favorites")}>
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
        <FilterField icon={Layers} label={t("names.gameType")}>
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
      <FilterField icon={Tags} label={t("names.taxonomy")}>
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
        <FilterField icon={ArrowDownUp} label={t("names.sort")}>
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

/** Name, icon, and current value shown above one filter. */
type FilterFieldProps = {
  children: ReactNode;
  icon: LucideIcon;
  isActive?: boolean;
  label: string;
  value?: string;
};

/**
 * Names one filter and says what it is currently set to.
 */
function FilterField({
  children,
  icon: Icon,
  isActive = false,
  label,
  value,
}: FilterFieldProps): ReactNode {
  return (
    <div className="min-w-0">
      <p className="mb-2.25 flex items-center gap-2 font-bold">
        <Icon aria-hidden="true" className="text-primary size-4.75 shrink-0" />
        {label}
        {value === undefined ? null : (
          <span
            className={cn(
              "ml-auto text-right font-semibold",
              isActive ? "text-accent" : "text-muted-foreground",
            )}
          >
            {value}
          </span>
        )}
      </p>
      {children}
    </div>
  );
}
