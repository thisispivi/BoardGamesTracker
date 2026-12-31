import messages from "@messages/en.json";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

const { removeGameAction } = vi.hoisted(() => ({ removeGameAction: vi.fn() }));

import { GameCard } from "@/components/organisms/GameCard/GameCard";
import type { LibraryGame } from "@/core";

vi.mock("@/server/actions/collection", () => ({
  removeGameAction,
  restoreGameAction: vi.fn(),
  toggleFavoriteAction: vi.fn(),
  togglePlayedAction: vi.fn(),
  updateCollectionItemAction: vi.fn(),
}));

const base: LibraryGame = {
  bggId: 224_517,
  bggRating: 8.6,
  categories: ["Economic", "Expansion for Base-game"],
  expandsBggIds: [],
  expansionBggIds: [],
  families: [],
  favorite: false,
  gameId: "game-id",
  gifted: false,
  hasPlayed: false,
  id: "item-id",
  imageUrl: null,
  isExpansion: false,
  maxPlayers: 4,
  maxPlaytime: 120,
  mechanics: ["Hand Management"],
  minPlayers: 2,
  minPlaytime: 60,
  moneySpent: 62.5,
  name: "Brass: Birmingham",
  notes: "",
  personalRating: null,
  thumbnailUrl: null,
  weight: 3.86,
  yearPublished: 2018,
};

const expansion: LibraryGame = {
  ...base,
  bggId: 300_000,
  gifted: true,
  id: "expansion-id",
  isExpansion: true,
  moneySpent: 0,
  name: "Brass: Birmingham Promo",
  yearPublished: 2021,
};

/**
 * Renders a card inside the English message provider used by every suite.
 *
 * @param node - Card element under test.
 */
function renderCard(node: React.ReactElement): void {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {node}
    </NextIntlClientProvider>,
  );
}

/**
 * Finds the button that opens a game's menu.
 *
 * @param name - Name of the game.
 * @returns The control that stays on the card while its menu is open.
 */
function menuButton(name: string): HTMLElement {
  return screen.getByRole("button", { name: `More actions for ${name}` });
}

/**
 * Opens a game's menu.
 *
 * @param name - Title shown on the card to use.
 */
function openMenu(name: string): void {
  fireEvent.click(menuButton(name));
}

/**
 * Removes a game through its menu.
 *
 * @param name - Title shown on the card to use.
 */
function removeGame(name: string): void {
  openMenu(name);
  fireEvent.click(screen.getByRole("button", { name: "Remove" }));
}

describe("GameCard", () => {
  it("shows year, price, taxonomy, and every table fact", () => {
    renderCard(<GameCard currency="EUR" game={base} />);

    expect(screen.getByText("2018")).toBeInTheDocument();
    expect(screen.getByText("€62.50")).toBeInTheDocument();
    expect(screen.getAllByText("Economic").length).toBeGreaterThan(0);
    expect(screen.queryAllByText("Expansion for Base-game")).toHaveLength(0);
    expect(screen.getByText("Players: 2–4")).toBeInTheDocument();
    expect(screen.getByText("Playtime: 2 h")).toBeInTheDocument();
    expect(screen.getByText("Complexity: 3.86")).toBeInTheDocument();
    expect(screen.getByText("BGG rating: 8.6")).toBeInTheDocument();
  });

  it("offers edit, BoardGameGeek, and removal behind the overflow menu", async () => {
    renderCard(<GameCard currency="EUR" game={base} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "More actions for Brass: Birmingham",
      }),
    );

    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open on BGG" })).toHaveAttribute(
      "href",
      "https://boardgamegeek.com/boardgame/224517",
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(removeGameAction).toHaveBeenCalledTimes(1));
    expect(removeGameAction.mock.calls[0]?.[0].get("itemId")).toBe("item-id");
  });

  it("names the open menu after its game", () => {
    renderCard(<GameCard currency="EUR" game={base} />);

    openMenu(base.name);

    expect(
      screen.getByRole("dialog", { name: `More actions for ${base.name}` }),
    ).toBeInTheDocument();
  });

  it("moves the focus to the next game after a removal", () => {
    const next = { ...base, id: "next-id", name: "Azul" };
    renderCard(
      <main id="content" tabIndex={-1}>
        <GameCard currency="EUR" game={base} />
        <GameCard currency="EUR" game={next} />
      </main>,
    );

    removeGame(base.name);
    expect(
      screen.getByRole("link", { name: "Open Azul on BoardGameGeek" }),
    ).toHaveFocus();

    removeGame(next.name);
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("moves the focus to the base game after its only expansion is removed", () => {
    renderCard(
      <GameCard
        currency="EUR"
        expansions={[expansion]}
        expansionsOpen
        game={base}
      />,
    );

    removeGame(expansion.name);

    expect(
      screen.getByRole("link", {
        name: "Open Brass: Birmingham on BoardGameGeek",
      }),
    ).toHaveFocus();
  });

  it("offers independent favorite and played controls", () => {
    renderCard(<GameCard currency="EUR" game={base} />);

    expect(
      screen.getByRole("button", { name: "Add to favorites" }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(
      screen.getByRole("button", { name: "Mark as played" }),
    ).toHaveAttribute("aria-pressed", "false");

    renderCard(<GameCard currency="EUR" game={{ ...base, hasPlayed: true }} />);
    expect(
      screen.getByRole("button", { name: "Mark as not played" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("lists expansions with their own year, price, and actions", () => {
    renderCard(
      <GameCard currency="EUR" expansions={[expansion]} game={base} />,
    );

    expect(
      screen.getByRole("link", {
        name: "Open Brass: Birmingham Promo on BoardGameGeek",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("2021")).toBeInTheDocument();
    expect(screen.getByText("Gifted")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "More actions for Brass: Birmingham Promo",
      }),
    ).toBeInTheDocument();
  });

  it("hides every mutation control for a shared collection", () => {
    renderCard(
      <GameCard currency="EUR" expansions={[expansion]} game={base} readOnly />,
    );

    expect(screen.queryByRole("button", { name: /More actions/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /favorites/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /played/ })).toBeNull();
    expect(
      screen.getByRole("link", {
        name: "Open Brass: Birmingham on BoardGameGeek",
      }),
    ).toBeInTheDocument();
  });
});
