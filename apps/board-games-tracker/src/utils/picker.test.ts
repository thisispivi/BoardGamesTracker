import { describe, expect, it } from "vitest";

import type { LibraryGame } from "@/core";
import { buildReelSequence, pickRandomGame } from "@/utils/picker";

/**
 * Builds a minimal candidate record for the random selection tests.
 *
 * @param overrides - Fields that distinguish the candidate under test.
 * @returns A collection game usable as a picker candidate.
 */
function candidate(overrides: Partial<LibraryGame>): LibraryGame {
  return {
    bggId: 1,
    bggRating: null,
    categories: [],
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
    mechanics: [],
    minPlayers: 2,
    minPlaytime: 30,
    moneySpent: 0,
    name: "Arboretum",
    notes: "",
    personalRating: null,
    thumbnailUrl: null,
    weight: null,
    yearPublished: null,
    ...overrides,
  };
}

describe("pickRandomGame", () => {
  const games = [
    candidate({ id: "duel", name: "Duel" }),
    candidate({ id: "party", name: "Party" }),
  ];

  it("returns null when no candidate qualifies", () => {
    expect(pickRandomGame([])).toBeNull();
  });

  it("uses the supplied random source", () => {
    expect(pickRandomGame(games, () => 0)).toBe(games[0]);
    expect(pickRandomGame(games, () => 0.99)).toBe(games[1]);
  });
});

describe("buildReelSequence", () => {
  const games = ["a", "b", "c", "d", "e"].map((gameId) => ({ gameId }));

  it.each([2, 3, 5])(
    "never puts a game next to itself, whoever wins, with %i candidates",
    (count) => {
      const pool = games.slice(0, count);
      for (const winner of pool) {
        for (const seed of [0, 0.3, 0.6, 0.99]) {
          const { items, winnerIndex } = buildReelSequence(
            pool,
            winner.gameId,
            () => seed,
          );
          expect(items[winnerIndex]).toBe(winner);
          for (let index = 1; index < items.length; index += 1) {
            expect(items[index]?.gameId).not.toBe(items[index - 1]?.gameId);
          }
        }
      }
    },
  );

  it("repeats a game only after every other candidate has shown", () => {
    const { items } = buildReelSequence(games, "c");

    for (let index = 0; index + games.length <= items.length; index += 1) {
      const window = items.slice(index, index + games.length);
      expect(new Set(window.map((game) => game.gameId)).size).toBe(
        games.length,
      );
    }
  });

  it("returns an empty reel when the winner is not a candidate", () => {
    expect(buildReelSequence(games, "missing")).toEqual({
      items: [],
      winnerIndex: 0,
    });
  });
});
