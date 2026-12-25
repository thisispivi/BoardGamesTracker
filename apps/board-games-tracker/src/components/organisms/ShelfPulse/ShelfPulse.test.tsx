import messages from "@messages/en.json";
import { render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";

import { ShelfPulse } from "@/components/organisms/ShelfPulse/ShelfPulse";
import type { HomeSummary } from "@/core";

const summary: HomeSummary = {
  baseGames: 30,
  expansions: 4,
  favoriteGames: [],
  playedBaseGames: 12,
  recentlyAdded: [],
  totalSpent: 412.5,
  unplayed: [],
  wishlist: [],
  wishlistGames: 0,
};

/** Longest wait for the figures to finish counting up, in milliseconds. */
const countLimit = { timeout: 3000 };

/**
 * Renders the summary in English with a euro currency.
 */
function renderPulse() {
  render(
    <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
      <ShelfPulse currency="EUR" summary={summary} />
    </NextIntlClientProvider>,
  );
}

describe("ShelfPulse", () => {
  it("states played base games against every base game", async () => {
    renderPulse();

    expect(
      await screen.findByRole("heading", { name: /12.*30/ }, countLimit),
    ).toBeInTheDocument();
  });

  it("counts base games and expansions apart, and what they cost", async () => {
    renderPulse();

    const figure = (name: string) => screen.getByText(name).parentElement;
    await waitFor(() => {
      expect(figure(messages.dashboard.games)).toHaveTextContent("30");
      expect(figure(messages.dashboard.expansions)).toHaveTextContent("4");
      expect(figure(messages.dashboard.spent)).toHaveTextContent("€412.50");
    }, countLimit);
  });
});
