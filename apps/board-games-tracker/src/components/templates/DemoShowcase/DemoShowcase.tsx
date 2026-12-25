"use client";

import english from "@messages/en.json";
import italian from "@messages/it.json";
import { Languages, Palette } from "lucide-react";
import { NextIntlClientProvider, useLocale, useTranslations } from "next-intl";
import { type ReactNode, useSyncExternalStore } from "react";

import { Tile } from "@/components/atoms/Tile/Tile";
import { AboutProject } from "@/components/molecules/AboutProject/AboutProject";
import { LocalePicker } from "@/components/molecules/LocalePicker/LocalePicker";
import { SettingRow } from "@/components/molecules/SettingRow/SettingRow";
import { ThemePicker } from "@/components/molecules/ThemePicker/ThemePicker";
import { CollectionBrowser } from "@/components/organisms/CollectionBrowser/CollectionBrowser";
import { CollectionStatistics } from "@/components/organisms/CollectionStatistics/CollectionStatistics";
import { DemoWishlistBrowser } from "@/components/organisms/DemoWishlistBrowser/DemoWishlistBrowser";
import { GamePicker } from "@/components/organisms/GamePicker/GamePicker";
import { HomeOverview } from "@/components/organisms/HomeOverview/HomeOverview";
import { SettingsTabs } from "@/components/organisms/SettingsTabs/SettingsTabs";
import { AppShell } from "@/components/templates/AppShell/AppShell";
import { Providers } from "@/components/templates/Providers/Providers";
import type { AppLocale, DemoLibrary, DemoView } from "@/core";
import { defaultLocale, isLocale } from "@/i18n/config";
import { demoNow, summarizeDemoLibrary } from "@/utils/demoLibrary";

/** Message catalogs bundled into the static demo, one per supported locale. */
const demoMessages = { en: english, it: italian } satisfies Record<
  AppLocale,
  typeof english
>;

/** Browser storage key that keeps the demo language across static pages. */
const demoLocaleStorageKey = "demoLocale";

/** Components in this tab that re-render when the demo language changes. */
const demoLocaleListeners = new Set<() => void>();

/**
 * Subscribes to demo language changes from this tab and from other tabs.
 *
 * @param listener - Callback React runs when the stored language changes.
 * @returns A function that removes the subscription.
 */
function subscribeToDemoLocale(listener: () => void): () => void {
  demoLocaleListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    demoLocaleListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/**
 * Reads the language the visitor picked on an earlier demo page.
 *
 * @returns The stored supported language, or the default locale when none or an unknown one is stored.
 */
function readDemoLocale(): AppLocale {
  const stored = window.localStorage.getItem(demoLocaleStorageKey);
  return isLocale(stored) ? stored : defaultLocale;
}

/**
 * Supplies the language of the statically rendered HTML.
 *
 * @returns The default locale, which every exported page is prerendered in.
 */
function readServerDemoLocale(): AppLocale {
  return defaultLocale;
}

/**
 * Stores a supported language for every demo page and re-renders this tab.
 *
 * @param value - Language picked in the dropdown; unsupported values are ignored.
 */
function storeDemoLocale(value: string): void {
  if (!isLocale(value)) return;
  window.localStorage.setItem(demoLocaleStorageKey, value);
  for (const listener of demoLocaleListeners) listener();
}

/** Static deployment prefix, fictional library, and selected public page. */
type DemoShowcaseProps = {
  basePath: string;
  library: DemoLibrary;
  view: DemoView;
};

/**
 * Renders the product shell and pages for the fictional account.
 *
 * The language is kept in browser storage because each exported page mounts
 * its own React tree, and the theme follows the system like the product.
 *
 * @param root0 - Static deployment and fictional account data.
 * @param root0.basePath - Static deployment asset prefix.
 * @param root0.library - Fictional account data without credentials.
 * @param root0.view - Selected showcase page.
 * @returns The showcase with locally switchable language and theme.
 */
export function DemoShowcase({
  basePath,
  library,
  view,
}: DemoShowcaseProps): ReactNode {
  const locale = useSyncExternalStore(
    subscribeToDemoLocale,
    readDemoLocale,
    readServerDemoLocale,
  );
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={demoMessages[locale]}
      now={demoNow}
      timeZone="Europe/Berlin"
    >
      <Providers nonce={undefined}>
        <DemoShell basePath={basePath} library={library} view={view} />
      </Providers>
    </NextIntlClientProvider>
  );
}

/**
 * Renders the product shell around the selected page.
 *
 * @param root0 - Component properties.
 * @param root0.basePath - Static deployment prefix for logo assets.
 * @param root0.library - Fictional collection and wishlist.
 * @param root0.view - Product page selected by the static route.
 * @returns The navigation with the page beside it.
 */
function DemoShell({ basePath, library, view }: DemoShowcaseProps): ReactNode {
  const t = useTranslations("demo");
  return (
    <AppShell
      account={{
        caption: t("title"),
        href: "/settings",
        isAdmin: false,
        name: "Alex Morgan",
      }}
      counts={{
        collection: library.collection.filter((game) => !game.isExpansion)
          .length,
        wishlist: library.wishlist.length,
      }}
    >
      <div className="animate-enter">
        <DemoPage basePath={basePath} library={library} view={view} />
      </div>
    </AppShell>
  );
}

/**
 * Settings that work without an account, with a note on what the demo is.
 *
 * @param root0 - Component properties.
 * @param root0.basePath - Static deployment prefix for picture assets.
 * @returns The settings page of the demo.
 */
function DemoSettings({
  basePath,
}: Pick<DemoShowcaseProps, "basePath">): ReactNode {
  const locale = useLocale();
  const t = useTranslations();
  return (
    <SettingsTabs
      notice={
        <p className="bg-card mb-3 max-w-265 rounded-2xl px-5.5 py-4">
          {t("demo.description")}{" "}
          <a
            className="text-primary font-semibold underline underline-offset-4"
            href="https://github.com/thisispivi/BoardGamesTracker"
            rel="noreferrer"
            target="_blank"
          >
            {t("demo.source")}
          </a>
        </p>
      }
      panels={{
        about: <AboutProject assetBasePath={basePath} />,
        general: (
          <>
            <Tile icon={Palette} title={t("theme.label")}>
              <ThemePicker />
            </Tile>
            <Tile>
              <SettingRow icon={Languages} title={t("locale.language")}>
                <LocalePicker locale={locale} onValueChange={storeDemoLocale} />
              </SettingRow>
            </Tile>
          </>
        ),
      }}
    />
  );
}

/**
 * Renders one product page from the fictional library without mutation controls.
 *
 * @param root0 - Component properties.
 * @param root0.basePath - Static deployment prefix for picture assets.
 * @param root0.library - Validated fictional library.
 * @param root0.view - Page chosen by the static route.
 * @returns The rendered page.
 */
function DemoPage({ basePath, library, view }: DemoShowcaseProps): ReactNode {
  const t = useTranslations();
  switch (view) {
    case "dashboard":
      return (
        <HomeOverview
          currency="EUR"
          firstName="Alex"
          readOnly
          summary={summarizeDemoLibrary(library)}
        />
      );
    case "collection":
      return (
        <CollectionBrowser
          currency="EUR"
          source={{ games: library.collection, kind: "shared" }}
          title={t("collection.title")}
        />
      );
    case "wishlist":
      return <DemoWishlistBrowser games={library.wishlist} />;
    case "play":
      return <GamePicker games={library.collection} />;
    case "settings":
      return <DemoSettings basePath={basePath} />;
    case "stats":
      return (
        <CollectionStatistics collection={library.collection} currency="EUR" />
      );
  }
}
