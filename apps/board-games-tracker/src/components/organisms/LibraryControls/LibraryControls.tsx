"use client";

import { SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { Button } from "@/components/atoms/Button/Button";
import { PageHeader } from "@/components/atoms/PageHeader/PageHeader";
import { SearchField } from "@/components/atoms/SearchField/SearchField";
import { ActiveFilters } from "@/components/molecules/ActiveFilters/ActiveFilters";
import { GameFilters } from "@/components/molecules/GameFilters/GameFilters";
import { Modal, ModalFooter } from "@/components/molecules/Modal/Modal";
import type { LibraryFacetGame, LibraryFilters } from "@/core";
import {
  createLibraryFilters,
  listActiveFilters,
} from "@/utils/libraryFilters";

/** Title, filter state, the games behind it, and the optional add-game control. */
type LibraryControlsProps = {
  action?: ReactNode;
  filters: LibraryFilters;
  games: LibraryFacetGame[];
  headingLevel?: "h1" | "h2";
  onChange: (filters: LibraryFilters) => void;
  resultCount: number;
  showFavorites?: boolean;
  showGameType?: boolean;
  showPlayed?: boolean;
  title: string;
  total: number;
};

/**
 * Title row of a library: its size, search, filters, and add button.
 *
 * Every other filter lives in a sheet, and the active ones stay visible as
 * chips under the title. Pressing `/` jumps to the search box.
 */
export function LibraryControls({
  action,
  filters,
  games,
  headingLevel = "h1",
  onChange,
  resultCount,
  showFavorites = false,
  showGameType = false,
  showPlayed = false,
  title,
  total,
}: LibraryControlsProps): ReactNode {
  const common = useTranslations("common");
  const t = useTranslations("libraryFilters");
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const activeCount = listActiveFilters(filters).length;

  useEffect(() => {
    /**
     * Focuses the search box unless the key was typed into a field or dialog.
     *
     * @param event - Key press anywhere on the page.
     */
    function focusSearch(event: KeyboardEvent): void {
      const target = event.target;
      if (
        event.key !== "/" ||
        (target instanceof HTMLElement &&
          target.closest("input, textarea, [role=dialog]"))
      ) {
        return;
      }
      event.preventDefault();
      searchRef.current?.focus();
    }
    document.addEventListener("keydown", focusSearch);
    return () => document.removeEventListener("keydown", focusSearch);
  }, []);

  return (
    <>
      <PageHeader
        as={headingLevel}
        count={
          resultCount === total
            ? String(total)
            : common("fraction", { part: resultCount, total })
        }
        title={title}
      >
        <SearchField
          className="flex-1 md:w-65 md:flex-none"
          inputRef={searchRef}
          label={t("searchLabel")}
          onValueChange={(query) => onChange({ ...filters, query })}
          placeholder={t("names.search")}
          tone="card"
          value={filters.query}
        />
        <Modal
          headerAction={
            activeCount > 0 ? (
              <button
                className="hover:bg-muted text-primary h-9 rounded-lg px-3 font-semibold transition-colors"
                onClick={() =>
                  onChange({
                    ...createLibraryFilters(),
                    query: filters.query,
                    sort: filters.sort,
                  })
                }
                type="button"
              >
                {t("clearAll")}
              </button>
            ) : null
          }
          onOpenChange={setIsSheetOpen}
          open={isSheetOpen}
          title={t("filters")}
          trigger={
            <Button type="button" variant="surface">
              <SlidersHorizontal aria-hidden="true" />
              {t("filters")}
              {activeCount > 0 ? (
                <span className="bg-accent text-accent-foreground min-w-5 rounded-full px-1.25 text-center text-xs leading-5 font-bold">
                  {activeCount}
                </span>
              ) : null}
            </Button>
          }
          variant="sheet"
        >
          <GameFilters
            filters={filters}
            games={games}
            onChange={onChange}
            showFavorites={showFavorites}
            showGameType={showGameType}
            showPlayed={showPlayed}
            showSort
          />
          <ModalFooter>
            <Button
              className="h-12.5 w-full"
              onClick={() => setIsSheetOpen(false)}
              type="button"
            >
              {t("showResults", { count: resultCount })}
            </Button>
          </ModalFooter>
        </Modal>
        {action}
      </PageHeader>
      <ActiveFilters filters={filters} onChange={onChange} />
    </>
  );
}
