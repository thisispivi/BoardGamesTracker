"use client";

import english from "@messages/en.json";
import italian from "@messages/it.json";
import { NextIntlClientProvider, useTranslations } from "next-intl";
import { type ReactNode, useSyncExternalStore } from "react";

import { PageHeader } from "@/components/atoms/PageHeader/PageHeader";
import { LocalePicker } from "@/components/molecules/LocalePicker/LocalePicker";
import { CollectionBrowser } from "@/components/organisms/CollectionBrowser/CollectionBrowser";
import { CollectionStatistics } from "@/components/organisms/CollectionStatistics/CollectionStatistics";
import { DemoWishlistBrowser } from "@/components/organisms/DemoWishlistBrowser/DemoWishlistBrowser";
import { GamePicker } from "@/components/organisms/GamePicker/GamePicker";
import { HomeHero } from "@/components/organisms/HomeHero/HomeHero";
import { RecentlyAdded } from "@/components/organisms/RecentlyAdded/RecentlyAdded";
import { ShelfPulse } from "@/components/organisms/ShelfPulse/ShelfPulse";
import { UnplayedRail } from "@/components/organisms/UnplayedRail/UnplayedRail";
import { WishlistSpotlight } from "@/components/organisms/WishlistSpotlight/WishlistSpotlight";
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

/** Fictional account shown in the shell instead of a signed-in user. */
const demoUser = { email: "alex@example.invalid", name: "Alex Morgan" };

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
 * @returns Nothing.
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
      <Providers initialTheme={undefined} nonce={undefined}>
        <AppShell
          accountAction={<DemoNotice />}
          assetBasePath={basePath}
          hasSettings={false}
          localeSelect={
            <div className="min-w-0 flex-1">
              <LocalePicker locale={locale} onValueChange={storeDemoLocale} />
            </div>
          }
          user={demoUser}
        >
          <DemoPage library={library} view={view} />
        </AppShell>
      </Providers>
    </NextIntlClientProvider>
  );
}

/**
 * Explains that the account is fictional and links to the source code.
 *
 * @returns The notice shown where the product shows the sign-out button.
 */
function DemoNotice(): ReactNode {
  const t = useTranslations();
  return (
    <div className="mt-3 space-y-2 px-3">
      <p className="text-primary text-sm font-bold">{t("demo.title")}</p>
      <p className="text-muted-foreground text-xs leading-5">
        {t("demo.description")}
      </p>
      <a
        className="text-primary inline-block text-sm font-semibold underline underline-offset-4"
        href="https://github.com/thisispivi/BoardGamesTracker"
        rel="noreferrer"
        target="_blank"
      >
        {t("demo.source")}
      </a>
    </div>
  );
}

/** Fictional library and the page selected by the static route. */
type DemoPageProps = {
  library: DemoLibrary;
  view: DemoView;
};

/**
 * Renders one product page from the fictional library without mutation controls.
 *
 * @param root0 - Public showcase content.
 * @param root0.library - Fictional account data without credentials.
 * @param root0.view - Page selected by the static route.
 * @returns The selected product page.
 */
function DemoPage({ library, view }: DemoPageProps): ReactNode {
  const t = useTranslations();
  if (view === "dashboard") {
    const summary = summarizeDemoLibrary(library);
    return (
      <>
        <HomeHero firstName="Alex" summary={summary} />
        <ShelfPulse currency="EUR" summary={summary} />
        <UnplayedRail games={summary.unplayed} />
        <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <RecentlyAdded items={summary.recentlyAdded} />
          <WishlistSpotlight
            count={summary.wishlistGames}
            games={summary.wishlist}
          />
        </div>
      </>
    );
  }
  if (view === "collection" || view === "wishlist") {
    return (
      <>
        <PageHeader
          description={t(`${view}.count`, { count: library[view].length })}
          eyebrow={t(`${view}.eyebrow`)}
          title={t(`${view}.title`)}
        />
        {view === "collection" ? (
          <CollectionBrowser
            currency="EUR"
            source={{ games: library.collection, kind: "shared" }}
          />
        ) : (
          <DemoWishlistBrowser games={library.wishlist} />
        )}
      </>
    );
  }
  if (view === "play") {
    return (
      <>
        <PageHeader
          description={t("play.description")}
          eyebrow={t("play.eyebrow")}
          title={t("play.title")}
        />
        <GamePicker games={library.collection} />
      </>
    );
  }
  return (
    <CollectionStatistics collection={library.collection} currency="EUR" />
  );
}
