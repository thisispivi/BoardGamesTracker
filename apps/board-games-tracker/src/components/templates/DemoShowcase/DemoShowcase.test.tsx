import messages from "@messages/en.json";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppShell } from "@/components/templates/AppShell/AppShell";
import { DemoShowcase } from "@/components/templates/DemoShowcase/DemoShowcase";
import { type DemoView, demoViews } from "@/core";
import { createDemoLibrary } from "@/utils/demoLibrary";

vi.mock("next/navigation", () => ({ usePathname: () => "/collection/" }));
vi.mock("@/server/actions/collection", () => ({}));

/**
 * Reports a light system theme, which JSDOM cannot evaluate on its own.
 *
 * @param query - Media query requested by the theme provider.
 * @returns A media query list that never matches and never changes.
 */
function matchNoMedia(query: string): MediaQueryList {
  return {
    addEventListener: vi.fn(),
    addListener: vi.fn(),
    dispatchEvent: vi.fn(),
    matches: false,
    media: query,
    onchange: null,
    removeEventListener: vi.fn(),
    removeListener: vi.fn(),
  };
}

/**
 * Renders one page of the static demo.
 *
 * @param view - Demo page to render; the collection by default.
 */
function renderDemo(view: DemoView = "collection"): void {
  render(
    <DemoShowcase basePath="" library={createDemoLibrary()} view={view} />,
  );
}

/**
 * Lists the accessible names of the links in the sidebar navigation.
 *
 * @returns The link names in rendering order.
 */
function getSidebarLinkNames(): string[] {
  const [sidebar] = screen.getAllByRole("navigation", {
    name: messages.nav.primary,
  });
  if (!sidebar) throw new Error("The sidebar navigation is missing.");
  return within(sidebar)
    .getAllByRole("link")
    .map((link) => link.textContent);
}

describe("static demo shell", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.matchMedia = matchNoMedia;
  });

  it.each(demoViews)("renders the %s page inside the product shell", (view) => {
    renderDemo(view);
    expect(
      screen.getByRole("button", { name: messages.nav.open }),
    ).toBeInTheDocument();
    expect(screen.getByRole("main")).not.toBeEmptyDOMElement();
  });

  it("offers the product's mobile navigation drawer", () => {
    renderDemo();
    fireEvent.click(screen.getByRole("button", { name: messages.nav.open }));
    const drawer = screen.getByRole("dialog", { name: messages.nav.primary });
    expect(within(drawer).getByText("Alex Morgan")).toBeInTheDocument();
  });

  it("shows the product's navigation", () => {
    renderDemo();
    const demoLinks = getSidebarLinkNames();
    cleanup();
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AppShell
          account={{
            caption: "",
            href: "/profile",
            isAdmin: false,
            name: "Alex Morgan",
          }}
          counts={{ collection: 18, wishlist: 6 }}
        >
          {null}
        </AppShell>
      </NextIntlClientProvider>,
    );
    expect(getSidebarLinkNames()).toEqual(demoLinks);
  });

  it("says on the settings page that nothing can be changed", () => {
    renderDemo("settings");
    expect(
      screen.getByRole("link", { name: messages.demo.source }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: messages.settings.tabs.general }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: messages.settings.tabs.clear }),
    ).toBeNull();
  });

  it("renders the product's collection shelf without owner controls", () => {
    renderDemo();
    expect(
      screen.getByRole("heading", {
        name: new RegExp(messages.collection.title),
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: messages.navigation.logout }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Mark as played" }),
    ).not.toBeInTheDocument();
  });

  it("keeps the picked language when another demo page loads", () => {
    renderDemo();
    window.localStorage.setItem("demoLocale", "it");
    cleanup();
    renderDemo();
    expect(
      screen.getAllByRole("link", { name: /Collezione/ }).length,
    ).toBeGreaterThan(0);
  });

  it("falls back to English for an unknown stored language", () => {
    window.localStorage.setItem("demoLocale", "xx");
    renderDemo();
    expect(
      screen.getAllByRole("link", {
        name: new RegExp(messages.navigation.collection),
      }).length,
    ).toBeGreaterThan(0);
  });
});
