import messages from "@messages/en.json";
import { render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";

import { ShelfPulse } from "@/components/organisms/ShelfPulse/ShelfPulse";
import type { HomeSummary } from "@/core";
import { createLibraryGame } from "@/test/collectionGame";

const summary: HomeSummary = {
  baseGames: 30,
  expansions: 4,
  favoriteGames: [],
  favorites: 1,
  heaviestGame: null,
  playedBaseGames: 12,
  recentlyAdded: [],
  totalSpent: 412.5,
  unplayed: [],
  wishlist: [],
  wishlistGames: 0,
};

/**
 * Renders the summary in English with a euro currency.
 *
 * @param overrides - Snapshot fields that differ from the sample shelf.
 * @returns The rendering result.
 */
function renderPulse(overrides: Partial<HomeSummary> = {}) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
      <ShelfPulse currency="EUR" summary={{ ...summary, ...overrides }} />
    </NextIntlClientProvider>,
  );
}

describe("ShelfPulse", () => {
  it("states played base games against every base game", () => {
    renderPulse();

    expect(screen.getByRole("heading", { name: /12.*30/ })).toBeInTheDocument();
    expect(
      within(
        screen.getByRole("region", { name: messages.dashboard.glanceTitle }),
      ).getByText("€412.50"),
    ).toBeInTheDocument();
  });

  it("leaves the heaviest game out until one has a complexity rating", () => {
    renderPulse();

    expect(screen.queryByText(messages.dashboard.heaviest)).toBeNull();
  });

  it("names the heaviest game with its weight", () => {
    renderPulse({
      heaviestGame: createLibraryGame({
        bggId: 2,
        name: "Brass",
        weight: 3.9,
      }),
    });

    expect(screen.getByRole("heading", { name: "Brass" })).toBeInTheDocument();
    expect(screen.getByText("3.90")).toBeInTheDocument();
  });
});
