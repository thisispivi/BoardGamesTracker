import messages from "@messages/en.json";
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";

import { ProjectLinks } from "@/components/molecules/ProjectLinks/ProjectLinks";

describe("ProjectLinks", () => {
  it("opens every destination in a new context without a referrer", () => {
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <ProjectLinks />
      </NextIntlClientProvider>,
    );

    const links = screen.getAllByRole("link");

    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "https://demo.boardgames.pivi.dev/",
      "https://github.com/thisispivi/BoardGamesTracker",
      "https://github.com/thisispivi",
      "https://linktree.pivi.dev/",
    ]);
    for (const link of links) {
      expect(link).toHaveAccessibleName(/opens in a new tab/);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
  });
});
