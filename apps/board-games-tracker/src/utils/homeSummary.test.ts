import { describe, expect, it } from "vitest";

import { createLibraryGame } from "@/test/collectionGame";
import { pickHeaviestGame } from "@/utils/homeSummary";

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
