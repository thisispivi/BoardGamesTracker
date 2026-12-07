import { describe, expect, it } from "vitest";

import { createLibraryGame } from "@/test/collectionGame";
import {
  homeShowcaseSize,
  pickHeaviestGame,
  pickShowcase,
} from "@/utils/homeSummary";

describe("pickHeaviestGame", () => {
  it("ignores unrated games and breaks weight ties by name", () => {
    const games = [
      createLibraryGame({ bggId: 1, name: "Zebra", weight: 4.2 }),
      createLibraryGame({ bggId: 2, name: "Unrated", weight: null }),
      createLibraryGame({ bggId: 3, name: "Apple", weight: 4.2 }),
      createLibraryGame({ bggId: 4, name: "Zero", weight: 0 }),
    ];

    expect(pickHeaviestGame(games)?.name).toBe("Apple");
  });

  it("returns null when no game is rated", () => {
    expect(
      pickHeaviestGame([
        createLibraryGame({ bggId: 1, name: "Unrated", weight: 0 }),
      ]),
    ).toBeNull();
  });
});

describe("pickShowcase", () => {
  it("puts favourites first, then artwork, and keeps the newest-first order", () => {
    const games = [
      createLibraryGame({
        bggId: 1,
        name: "Game 1",
        favorite: false,
        imageUrl: null,
      }),
      createLibraryGame({
        bggId: 2,
        name: "Game 2",
        favorite: false,
        imageUrl: "/a.jpg",
      }),
      createLibraryGame({
        bggId: 3,
        name: "Game 3",
        favorite: true,
        imageUrl: null,
      }),
      createLibraryGame({
        bggId: 4,
        name: "Game 4",
        favorite: false,
        imageUrl: "/b.jpg",
      }),
    ];

    expect(pickShowcase(games).map((game) => game.bggId)).toEqual([3, 2, 4, 1]);
  });

  it("caps the hero at its size", () => {
    const games = Array.from({ length: 9 }, (_, index) =>
      createLibraryGame({ bggId: index + 1, name: `Game ${index + 1}` }),
    );

    expect(pickShowcase(games)).toHaveLength(homeShowcaseSize);
  });
});
