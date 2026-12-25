import { describe, expect, it } from "vitest";

import type { LibraryFilters, LibraryGame } from "@/core";
import {
  clearFilter,
  createLibraryFilters,
  filterAndSortLibraryGames,
  isFullRange,
  listActiveFilters,
  pickTableSize,
  playerRangeBounds,
} from "@/utils/libraryFilters";

/**
 * Builds a complete game record with focused filter-test overrides.
 *
 * @param overrides - Fields that distinguish the game under test.
 * @returns A collection game suitable for browser filtering tests.
 */
function game(overrides: Partial<LibraryGame>): LibraryGame {
  return {
    bggId: 1,
    bggRating: 7.5,
    categories: ["Strategy"],
    expansionBggIds: [],
    expandsBggIds: [],
    families: [],
    favorite: false,
    gameId: "game-id",
    gifted: false,
    hasPlayed: false,
    id: "item-id",
    imageUrl: null,
    isExpansion: false,
    maxPlayers: 4,
    maxPlaytime: 60,
    mechanics: ["Drafting"],
    minPlayers: 2,
    minPlaytime: 30,
    moneySpent: 0,
    name: "Arboretum",
    notes: "",
    personalRating: null,
    thumbnailUrl: null,
    weight: 2.13,
    yearPublished: 2015,
    ...overrides,
  };
}

/**
 * Applies focused filter overrides to a fresh default filter state.
 *
 * @param overrides - Filter values exercised by the test.
 * @returns A complete shared library filter state.
 */
function filters(overrides: Partial<LibraryFilters>): LibraryFilters {
  return { ...createLibraryFilters(), ...overrides };
}

describe("filterAndSortLibraryGames", () => {
  const games = [
    game({ id: "b", name: "Brass", weight: 3.86, maxPlaytime: 120 }),
    game({
      favorite: true,
      hasPlayed: true,
      id: "a",
      name: "Azul",
      weight: 1.78,
    }),
    game({
      categories: ["Expansion"],
      id: "e",
      isExpansion: true,
      maxPlayers: 5,
      mechanics: ["Deck Building"],
      minPlayers: 3,
      name: "Brass Expansion",
      weight: null,
    }),
  ];

  it("combines player, complexity, taxonomy, favorite, and played filters", () => {
    const result = filterAndSortLibraryGames(
      games,
      filters({
        categories: ["Strategy"],
        favoriteFilter: "yes",
        mechanics: ["Drafting"],
        players: { max: 2, min: 2 },
        playedFilter: "yes",
        weight: "light",
      }),
      "en",
    );

    expect(result.map(({ name }) => name)).toEqual(["Azul"]);
  });

  it("filters explicit negative favorite and played states", () => {
    const result = filterAndSortLibraryGames(
      games,
      filters({ favoriteFilter: "no", playedFilter: "no" }),
      "en",
    );

    expect(result.map(({ name }) => name)).toEqual([
      "Brass",
      "Brass Expansion",
    ]);
  });

  it("filters expansions and maximum duration independently", () => {
    const result = filterAndSortLibraryGames(
      games,
      filters({ gameType: "expansions", playtime: { max: 90, min: 15 } }),
      "en",
    );

    expect(result.map(({ name }) => name)).toEqual(["Brass Expansion"]);
  });

  it("sorts known complexity descending while keeping unrated games last", () => {
    const result = filterAndSortLibraryGames(
      games,
      filters({ sort: "weightDescending" }),
      "en",
    );

    expect(result.map(({ name }) => name)).toEqual([
      "Brass",
      "Azul",
      "Brass Expansion",
    ]);
  });

  it("tolerates a typo without matching unrelated tags", () => {
    const shelf = [
      game({ id: "wingspan", name: "Wingspan" }),
      game({ id: "catan", mechanics: ["Dice Rolling"], name: "Catan" }),
      game({ id: "scythe", mechanics: ["Deck Building"], name: "Scythe" }),
    ];
    const search = (query: string): string[] =>
      filterAndSortLibraryGames(shelf, filters({ query }), "en").map(
        ({ name }) => name,
      );

    expect(search("wing")).toEqual(["Wingspan"]);
    expect(search("cattan")).toEqual(["Catan"]);
  });

  it("preserves explicit time ordering after fuzzy search", () => {
    const result = filterAndSortLibraryGames(
      games,
      filters({ query: "brass", sort: "timeAscending" }),
      "en",
    );

    expect(result.map(({ name }) => name)).toEqual([
      "Brass Expansion",
      "Brass",
    ]);
  });

  it("keeps games with unknown duration last in ascending time order", () => {
    const result = filterAndSortLibraryGames(
      [
        game({ name: "Unknown", maxPlaytime: 0 }),
        game({ name: "Long", maxPlaytime: 120 }),
        game({ name: "Short", maxPlaytime: 30 }),
      ],
      filters({ sort: "timeAscending" }),
      "en",
    );

    expect(result.map(({ name }) => name)).toEqual([
      "Short",
      "Long",
      "Unknown",
    ]);
  });

  it("keeps every game while a range still spans its full bounds", () => {
    const result = filterAndSortLibraryGames(
      [game({ name: "Unknown", maxPlaytime: 0 })],
      filters({}),
      "en",
    );

    expect(result.map(({ name }) => name)).toEqual(["Unknown"]);
  });

  it("drops games with an unknown duration once playtime is narrowed", () => {
    const result = filterAndSortLibraryGames(
      [game({ name: "Unknown", maxPlaytime: 0 })],
      filters({ playtime: { max: 120, min: 0 } }),
      "en",
    );

    expect(result).toEqual([]);
  });

  it("keeps games whose player span overlaps the selected range", () => {
    const result = filterAndSortLibraryGames(
      [
        game({ name: "Duel", maxPlayers: 2, minPlayers: 2 }),
        game({ name: "Party", maxPlayers: 10, minPlayers: 6 }),
      ],
      filters({ players: { max: 4, min: 3 } }),
      "en",
    );

    expect(result.map(({ name }) => name)).toEqual([]);
  });
});

describe("range helpers", () => {
  it("treats only a range covering its bounds as inactive", () => {
    expect(isFullRange(playerRangeBounds, playerRangeBounds)).toBe(true);
    expect(isFullRange({ max: 4, min: 1 }, playerRangeBounds)).toBe(false);
  });
});

describe("pickTableSize", () => {
  it("asks for one table size, stretches to a range, then starts over", () => {
    const single = pickTableSize(playerRangeBounds, 4);
    expect(single).toEqual({ max: 4, min: 4 });
    const range = pickTableSize(single, 2);
    expect(range).toEqual({ max: 4, min: 2 });
    expect(pickTableSize(range, 3)).toEqual({ max: 3, min: 3 });
  });

  it("clears the only chosen size when it is pressed again", () => {
    expect(pickTableSize({ max: 4, min: 4 }, 4)).toEqual(playerRangeBounds);
  });

  it("reads the largest size as that many players or more", () => {
    const largest = pickTableSize(playerRangeBounds, 8);
    expect(largest).toEqual({ max: playerRangeBounds.max, min: 8 });
    expect(pickTableSize(largest, 8)).toEqual(playerRangeBounds);
    expect(pickTableSize(largest, 5)).toEqual({
      max: playerRangeBounds.max,
      min: 5,
    });
  });
});

describe("active filters", () => {
  const filters: LibraryFilters = {
    ...createLibraryFilters(),
    categories: ["Economic", "Fantasy"],
    favoriteFilter: "yes",
    players: { max: 4, min: 3 },
    query: "root",
    sort: "weightDescending",
    weight: "heavy",
  };

  it("lists nothing for a freshly created filter state", () => {
    expect(listActiveFilters(createLibraryFilters())).toEqual([]);
  });

  it("lists every chosen value but neither search nor ordering", () => {
    expect(listActiveFilters(filters)).toEqual([
      { facet: "players" },
      { facet: "weight" },
      { facet: "favoriteFilter" },
      { facet: "categories", value: "Economic" },
      { facet: "categories", value: "Fantasy" },
    ]);
  });

  it("skips the filters a surface does not offer", () => {
    expect(
      listActiveFilters(filters, ["favoriteFilter", "categories"]),
    ).toEqual([{ facet: "players" }, { facet: "weight" }]);
  });

  it("clears one filter, or one value of a list filter", () => {
    expect(clearFilter(filters, "players").players).toEqual(playerRangeBounds);
    expect(clearFilter(filters, "categories", "Fantasy").categories).toEqual([
      "Economic",
    ]);
    expect(clearFilter(filters, "categories").categories).toEqual([]);
    expect(clearFilter(filters, "weight").categories).toEqual(
      filters.categories,
    );
  });
});
