import messages from "@messages/en.json";
import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { expect, it } from "vitest";

import { SkipLink } from "@/components/atoms/SkipLink/SkipLink";

it("moves focus to the content and leaves the open tab in the address", () => {
  window.history.replaceState(null, "", "#about");
  render(
    <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
      <SkipLink targetId="content" />
      <main id="content" tabIndex={-1} />
    </NextIntlClientProvider>,
  );

  fireEvent.click(screen.getByRole("link", { name: messages.nav.skip }));

  expect(screen.getByRole("main")).toHaveFocus();
  expect(window.location.hash).toBe("#about");
});
