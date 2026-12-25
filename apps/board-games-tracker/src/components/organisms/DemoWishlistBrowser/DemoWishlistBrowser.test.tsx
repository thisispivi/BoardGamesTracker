import messages from "@messages/en.json";
import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";

import { DemoWishlistBrowser } from "@/components/organisms/DemoWishlistBrowser/DemoWishlistBrowser";
import { createDemoLibrary } from "@/utils/demoLibrary";

describe("static demo wishlist", () => {
  it("searches the wishlist without showing account mutation controls", () => {
    const { wishlist } = createDemoLibrary();
    const [first] = wishlist;
    if (!first) throw new Error("The demo wishlist is empty.");
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <DemoWishlistBrowser games={wishlist} />
      </NextIntlClientProvider>,
    );
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(
      wishlist.length,
    );
    expect(
      screen.queryByRole("button", {
        name: /to your collection|from the wishlist/,
      }),
    ).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search games" }), {
      target: { value: first.name },
    });
    expect(
      screen.getByRole("heading", { name: first.name }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search games" }), {
      target: { value: "zzqxvnonexistenttitle" },
    });
    expect(
      screen.getByText(messages.libraryFilters.noMatches),
    ).toBeInTheDocument();
  });
});
