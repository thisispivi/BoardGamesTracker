import messages from "@messages/en.json";
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";

import { GameFacts } from "@/components/molecules/GameFacts/GameFacts";
import type { LibraryGame } from "@/core";

const game: LibraryGame = {
  bggId: 1,
  bggRating: 7.5,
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
  maxPlaytime: 90,
  mechanics: [],
  minPlayers: 2,
  minPlaytime: 45,
  moneySpent: 0,
  name: "Brass",
  notes: "",
  personalRating: null,
  thumbnailUrl: null,
  weight: 3.286,
  yearPublished: 2018,
};

describe("GameFacts", () => {
  it("rounds complexity to two decimals", () => {
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <GameFacts game={game} />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText("Complexity: 3.29")).toBeInTheDocument();
    expect(screen.getByText("Playtime: 1h 30m")).toBeInTheDocument();
  });
});
