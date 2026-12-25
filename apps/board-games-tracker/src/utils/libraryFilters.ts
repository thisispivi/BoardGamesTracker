import Fuse from "fuse.js";

import type {
  LibraryBooleanFilter,
  LibraryFilters,
  LibraryGame,
  LibraryWeightFilter,
  NumberRange,
} from "@/core";
import { getGameWeightBand } from "@/utils/gameWeight";
import { normalizeSearchText } from "@/utils/search";

/** Inclusive player-count bounds offered by the shared filter panel. */
export const playerRangeBounds: NumberRange = { max: 12, min: 1 };

/** Inclusive playtime bounds in minutes offered by the shared filter panel. */
export const playtimeRangeBounds: NumberRange = { max: 360, min: 0 };

/** Playtimes, in minutes, the playtime control stops at. The last one also covers anything longer. */
export const playtimeStops = [
  0, 15, 30, 45, 60, 90, 120, 180, 240, 360,
] as const;

/** Largest table offered by the player control, which also covers any larger one. */
export const largestTable = 8;

/**
 * Reports whether a range still spans its full bounds and filters nothing out.
 *
 * @param range - Range currently selected by the user.
 * @param bounds - Inclusive bounds offered by the control.
 * @returns Whether the range leaves every value eligible.
 */
export function isFullRange(range: NumberRange, bounds: NumberRange): boolean {
  return range.min <= bounds.min && range.max >= bounds.max;
}

/**
 * Works out the player range after a table size is pressed.
 *
 * The first press asks for exactly that many players, a second one on another
 * size stretches to a range, and pressing the only chosen size again clears it.
 * Once a range is set, the next press starts over.
 *
 * @param current - Range before the press; the full bounds when nothing is chosen.
 * @param size - Pressed table size, where the largest also means anything above it.
 * @returns The new range; the full bounds when the choice was cleared.
 */
export function pickTableSize(current: NumberRange, size: number): NumberRange {
  const upTo = (value: number): number =>
    value >= largestTable ? playerRangeBounds.max : value;
  const isSingle =
    !isFullRange(current, playerRangeBounds) &&
    current.max === upTo(current.min);
  if (!isSingle) return { max: upTo(size), min: size };
  if (current.min === size) return { ...playerRangeBounds };
  return {
    max: upTo(Math.max(current.min, size)),
    min: Math.min(current.min, size),
  };
}

/**
 * Creates an independent default state for a library browser.
 *
 * @returns Filters that show every game in ascending name order.
 */
export function createLibraryFilters(): LibraryFilters {
  return {
    categories: [],
    favoriteFilter: "all",
    gameType: "all",
    mechanics: [],
    players: { ...playerRangeBounds },
    playedFilter: "all",
    playtime: { ...playtimeRangeBounds },
    query: "",
    sort: "nameAscending",
    weight: "all",
  };
}

/**
 * Checks a Boolean value against an inclusive, affirmative, or negative facet.
 *
 * @param value - Predicate stored on the candidate game.
 * @param filter - Three-state selection currently applied to the predicate.
 * @returns Whether the candidate remains eligible.
 */
function matchesBooleanFilter(
  value: boolean,
  filter: LibraryBooleanFilter,
): boolean {
  return filter === "all" || (filter === "yes") === value;
}

/**
 * Checks whether a known complexity belongs to the requested BGG weight band.
 *
 * An unrated game matches no band, so narrowing the complexity filter always
 * hides it rather than guessing where it belongs.
 *
 * @param weight - BGG complexity on its inclusive one-to-five scale, or null when unrated.
 * @param filter - Complexity band selected by the user.
 * @returns Whether the game belongs in the selected band.
 */
function matchesWeight(
  weight: number | null,
  filter: LibraryWeightFilter,
): boolean {
  return filter === "all" || getGameWeightBand(weight) === filter;
}

/**
 * Compares nullable metrics while keeping unrated games after known values.
 *
 * @param left - First metric, or null when unavailable.
 * @param right - Second metric, or null when unavailable.
 * @param direction - Sort multiplier where one is ascending and negative one is descending.
 * @returns A comparator result that places null values last in either direction.
 */
function compareNullableMetric(
  left: number | null,
  right: number | null,
  direction: 1 | -1,
): number {
  if (left === null && right === null) return 0;
  if (left === null) return 1;
  if (right === null) return -1;
  return (left - right) * direction;
}

/**
 * Filters and sorts games for every browsing surface that shares these filters.
 *
 * A player or playtime range still spanning its full bounds excludes nothing,
 * so games with an unknown duration only disappear once the range is narrowed.
 *
 * @param games - Collection or wishlist records available to browse.
 * @param filters - Current search, facet, and ordering choices.
 * @param locale - Active locale used to order equal and name-sorted games.
 * @returns A new array containing only matching games in the requested order.
 */
export function filterAndSortLibraryGames(
  games: LibraryGame[],
  filters: LibraryFilters,
  locale: string,
): LibraryGame[] {
  const playersActive = !isFullRange(filters.players, playerRangeBounds);
  const playtimeActive = !isFullRange(filters.playtime, playtimeRangeBounds);
  const filtered = games.filter(
    (game) =>
      matchesBooleanFilter(game.favorite, filters.favoriteFilter) &&
      matchesBooleanFilter(game.hasPlayed, filters.playedFilter) &&
      (filters.gameType === "all" ||
        (filters.gameType === "expansions") === game.isExpansion) &&
      (!playersActive ||
        (game.minPlayers <= filters.players.max &&
          game.maxPlayers >= filters.players.min)) &&
      (!playtimeActive ||
        (game.maxPlaytime > 0 &&
          game.maxPlaytime >= filters.playtime.min &&
          (filters.playtime.max >= playtimeRangeBounds.max ||
            game.maxPlaytime <= filters.playtime.max))) &&
      matchesWeight(game.weight, filters.weight) &&
      (filters.categories.length === 0 ||
        filters.categories.some((category) =>
          game.categories.includes(category),
        )) &&
      (filters.mechanics.length === 0 ||
        filters.mechanics.some((mechanic) =>
          game.mechanics.includes(mechanic),
        )),
  );
  const term = normalizeSearchText(filters.query);
  const searched = term
    ? new Fuse(filtered, {
        keys: [
          { name: "name", weight: 0.8 },
          { name: "categories", weight: 0.25 },
          { name: "mechanics", weight: 0.35 },
          { name: "families", weight: 0.15 },
        ],
        threshold: 0.24,
        ignoreLocation: true,
        useTokenSearch: true,
      })
        .search(term)
        .map((result) => result.item)
    : filtered;

  return searched.toSorted((left, right) => {
    const nameOrder = left.name.localeCompare(right.name, locale);
    if (filters.sort === "nameAscending") return nameOrder;
    if (filters.sort === "nameDescending") return -nameOrder;
    if (filters.sort === "weightAscending") {
      return compareNullableMetric(left.weight, right.weight, 1) || nameOrder;
    }
    if (filters.sort === "weightDescending") {
      return compareNullableMetric(left.weight, right.weight, -1) || nameOrder;
    }
    if (filters.sort === "timeAscending") {
      return (
        compareNullableMetric(
          left.maxPlaytime > 0 ? left.maxPlaytime : null,
          right.maxPlaytime > 0 ? right.maxPlaytime : null,
          1,
        ) || nameOrder
      );
    }
    return (
      compareNullableMetric(
        left.maxPlaytime > 0 ? left.maxPlaytime : null,
        right.maxPlaytime > 0 ? right.maxPlaytime : null,
        -1,
      ) || nameOrder
    );
  });
}

/**
 * Clears one filter, or a single value of a list filter.
 *
 * @param filters - Current filter state.
 * @param facet - Filter to clear.
 * @param value - Category or mechanic to drop; the whole list when omitted.
 * @returns The state without that filter.
 */
export function clearFilter(
  filters: LibraryFilters,
  facet: FilterFacet,
  value?: string,
): LibraryFilters {
  if (
    value !== undefined &&
    (facet === "categories" || facet === "mechanics")
  ) {
    return {
      ...filters,
      [facet]: filters[facet].filter((entry) => entry !== value),
    };
  }
  return { ...filters, [facet]: createLibraryFilters()[facet] };
}

/** One filter narrowing the list, and the value it holds for list filters. */
type ActiveFilter = { facet: FilterFacet; value?: string };

/** Filters that narrow a library beyond its search text. */
export type FilterFacet = Exclude<keyof LibraryFilters, "query" | "sort">;

/** Filters a browsing surface leaves out. */
type HiddenFacets = readonly FilterFacet[];

/**
 * Lists the filters currently narrowing a library, one entry per chosen value.
 *
 * Search and ordering are left out because both are always visible on their
 * own. Facets a surface does not offer are skipped, so it can never report a
 * filter the user cannot see or clear.
 *
 * @param filters - Current filter state.
 * @param hidden - Facets the surface does not offer.
 * @returns The active filters in the order the panel shows them.
 */
export function listActiveFilters(
  filters: LibraryFilters,
  hidden: HiddenFacets = [],
): ActiveFilter[] {
  const active: ActiveFilter[] = [];
  if (!isFullRange(filters.players, playerRangeBounds)) {
    active.push({ facet: "players" });
  }
  if (!isFullRange(filters.playtime, playtimeRangeBounds)) {
    active.push({ facet: "playtime" });
  }
  if (filters.weight !== "all") active.push({ facet: "weight" });
  if (filters.playedFilter !== "all") active.push({ facet: "playedFilter" });
  if (filters.favoriteFilter !== "all") {
    active.push({ facet: "favoriteFilter" });
  }
  if (filters.gameType !== "all") active.push({ facet: "gameType" });
  active.push(
    ...filters.categories.map((value): ActiveFilter => ({
      facet: "categories",
      value,
    })),
    ...filters.mechanics.map((value): ActiveFilter => ({
      facet: "mechanics",
      value,
    })),
  );
  return active.filter(({ facet }) => !hidden.includes(facet));
}
