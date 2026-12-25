"use client";

import { BookOpen } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useCallback, useMemo } from "react";

import { fetchLibraryPage } from "@/client/libraryPages";
import { LibraryGrid } from "@/components/atoms/LibraryGrid/LibraryGrid";
import { PageHeader } from "@/components/atoms/PageHeader/PageHeader";
import { EmptyState } from "@/components/molecules/EmptyState/EmptyState";
import { LibraryInfiniteLoader } from "@/components/molecules/LibraryInfiniteLoader/LibraryInfiniteLoader";
import { NoMatches } from "@/components/molecules/NoMatches/NoMatches";
import { GameCard } from "@/components/organisms/GameCard/GameCard";
import { LibraryControls } from "@/components/organisms/LibraryControls/LibraryControls";
import type {
  LibraryFacetGame,
  LibraryGame,
  LibraryPage,
  LibraryPageLoader,
} from "@/core";
import { useLibraryPages } from "@/hooks/useLibraryPages";
import { groupCollection } from "@/utils/collectionGrouping";
import { createLibraryFilters } from "@/utils/libraryFilters";
import {
  createFirstPageQuery,
  paginateLibraryGames,
} from "@/utils/libraryPages";

/**
 * Where collection cards come from.
 *
 * The signed-in account pages its database through the library endpoint. A
 * public share already holds its redacted games in memory and pages them locally,
 * so visitors never reach an authenticated endpoint.
 */
type CollectionSource =
  | {
      facetGames: LibraryFacetGame[];
      initialPage: LibraryPage;
      kind: "private";
    }
  | { games: LibraryGame[]; kind: "shared" };

/** Collection source, title, and optional add-game control used by the browser. */
type CollectionBrowserProps = {
  currency: string;
  expansionsOpen?: boolean;
  headingLevel?: "h1" | "h2";
  quickAction?: ReactNode;
  source: CollectionSource;
  title: string;
};

/**
 * Browses base games with their expansions, loading further pages while scrolling.
 *
 * @param root0 - Props.
 * @param root0.currency - ISO currency code used to format monetary values.
 * @param root0.expansionsOpen - Whether the expansions under each game start open.
 * @param root0.headingLevel - Level of the title, lower when the page has its own.
 * @param root0.quickAction - Optional add-game trigger beside the title.
 * @param root0.source - Private first page and facets, or the games of a public share, which is read-only.
 * @param root0.title - Heading shown with the number of games.
 * @returns The rendered collection browser.
 */
export function CollectionBrowser({
  currency,
  expansionsOpen = false,
  headingLevel = "h1",
  quickAction,
  source,
  title,
}: CollectionBrowserProps): ReactNode {
  const locale = useLocale();
  const t = useTranslations();
  const sharedGames = source.kind === "shared" ? source.games : null;
  const serverPage = source.kind === "private" ? source.initialPage : null;
  const facetGames =
    source.kind === "shared" ? source.games : source.facetGames;
  const isReadOnly = sharedGames !== null;
  const initialPage = useMemo(
    () =>
      serverPage ??
      paginateLibraryGames(sharedGames ?? [], createFirstPageQuery(), locale),
    [locale, serverPage, sharedGames],
  );
  const loadPage = useCallback<LibraryPageLoader>(
    (query, signal) =>
      sharedGames
        ? Promise.resolve(paginateLibraryGames(sharedGames, query, locale))
        : fetchLibraryPage({ ...query, location: "collection" }, signal),
    [locale, sharedGames],
  );
  const {
    filters,
    hasFailed,
    hasMore,
    isLoading,
    loadMore,
    page,
    retry,
    setFilters,
  } = useLibraryPages(initialPage, loadPage);
  const grouped = useMemo(() => groupCollection(page.games), [page.games]);

  const { expansions, baseGames } = useMemo(() => {
    const expansionCount = facetGames.filter((game) => game.isExpansion).length;
    return {
      baseGames: facetGames.length - expansionCount,
      expansions: expansionCount,
    };
  }, [facetGames]);
  const isExpansionList =
    filters.gameType === "expansions" ||
    (filters.gameType === "all" && baseGames === 0);

  if (facetGames.length === 0) {
    return (
      <>
        <PageHeader as={headingLevel} count="0" title={title} />
        <EmptyState
          action={quickAction}
          {...(isReadOnly ? {} : { description: t("collection.emptyBody") })}
          icon={BookOpen}
          title={t("collection.emptyTitle")}
        />
      </>
    );
  }

  return (
    <>
      <LibraryControls
        action={quickAction}
        filters={filters}
        games={facetGames}
        headingLevel={headingLevel}
        onChange={setFilters}
        resultCount={
          isExpansionList
            ? page.expansionCount
            : page.baseGameCount || page.total
        }
        showFavorites
        showGameType
        showPlayed={!isReadOnly}
        title={title}
        total={isExpansionList ? expansions : baseGames}
      />

      {grouped.groups.length > 0 ? (
        <LibraryGrid>
          {grouped.groups.map((group, index) => (
            <GameCard
              currency={currency}
              expansions={group.expansions}
              expansionsOpen={expansionsOpen}
              game={group.base}
              index={index}
              key={group.base.id}
              readOnly={isReadOnly}
            />
          ))}
        </LibraryGrid>
      ) : null}

      {grouped.ungrouped.length > 0 ? (
        <section>
          {isExpansionList ? null : (
            <h2 className="text-primary mt-8 mb-3.5 text-lg font-bold tracking-tight">
              {t("collection.otherExpansions")}
            </h2>
          )}
          <LibraryGrid>
            {grouped.ungrouped.map((expansion, index) => (
              <GameCard
                currency={currency}
                game={expansion}
                index={index}
                key={expansion.id}
                readOnly={isReadOnly}
              />
            ))}
          </LibraryGrid>
        </section>
      ) : null}

      {page.games.length === 0 && !isLoading ? (
        <NoMatches onReset={() => setFilters(createLibraryFilters())} />
      ) : null}

      <LibraryInfiniteLoader
        hasFailed={hasFailed}
        hasMore={hasMore}
        isLoading={isLoading}
        onLoadMore={loadMore}
        onRetry={retry}
      />
    </>
  );
}
