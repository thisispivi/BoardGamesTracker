"use client";

import { ArrowLeft, ChevronRight, ExternalLink, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type ReactNode, type SubmitEvent, useEffect, useState } from "react";

import { AppSpinner } from "@/components/atoms/AppSpinner/AppSpinner";
import { Button, buttonVariants } from "@/components/atoms/Button/Button";
import { GameArtwork } from "@/components/atoms/GameArtwork/GameArtwork";
import { SearchField } from "@/components/atoms/SearchField/SearchField";
import { SkeletonRegion } from "@/components/atoms/SkeletonRegion/SkeletonRegion";
import { GiftedPriceField } from "@/components/molecules/GiftedPriceField/GiftedPriceField";
import { Modal, ModalFooter } from "@/components/molecules/Modal/Modal";
import {
  type BggMetadata,
  type GameDiscoveryResult,
  gameMetadataResponseSchema,
  gameSearchResponseSchema,
  searchQueryLengthRange,
} from "@/core";
import { useActionFeedback } from "@/hooks/useActionFeedback";
import { useFormAction } from "@/hooks/useFormAction";
import { addGameAction } from "@/server/actions/collection";
import { normalizeSearchText } from "@/utils/search";
import { TtlCache } from "@/utils/ttlCache";

/** Delay that prevents unfinished typing from exhausting free search engines. */
const searchDelayMs = 600;

/** Longest wait for a search or a game's details, in milliseconds. */
const requestTimeoutMs = 30_000;

/**
 * Client-side results cache shared by every dialog instance in the tab.
 *
 * Selection tokens stay valid for an hour, so a ten-minute lifetime keeps
 * repeated searches instant while never serving a token that cannot be saved.
 */
const resultCache = new TtlCache<GameDiscoveryResult[]>(10 * 60_000, 50);

/**
 * Builds the cache key for a search term, matching server-side normalization.
 *
 * @param term - The trimmed search term typed by the user.
 * @returns A stable key that ignores case, accents, and filler words.
 */
function cacheKey(term: string): string {
  return normalizeSearchText(term) || term.toLowerCase();
}

/** Properties that select the destination and currency for a new game. */
type AddGameDialogProps = {
  currency: string;
  destination?: "collection" | "wishlist";
  variant?: "primary" | "surface";
};

/**
 * Debounced search dialog for adding a title or pasted BGG game URL.
 *
 * @param root0 - Props.
 * @param root0.currency - ISO currency code used to format monetary values.
 * @param root0.destination - Library section that receives the selected game.
 * @param root0.variant - Color of the button that opens the dialog.
 * @returns The rendered add game dialog.
 */
export function AddGameDialog({
  currency,
  destination = "collection",
  variant = "primary",
}: AddGameDialogProps): ReactNode {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GameDiscoveryResult[]>([]);
  const [selected, setSelected] = useState<GameDiscoveryResult | null>(null);
  const [loaded, setLoaded] = useState<{
    bggId: number;
    metadata: BggMetadata | null;
  } | null>(null);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [state, submit, adding] = useFormAction(addGameAction);
  const router = useRouter();
  const term = query.trim();
  const cached = term.length < 3 ? undefined : resultCache.peek(cacheKey(term));
  const visibleResults = cached ?? results;
  const loadingDetails = selected !== null && loaded?.bggId !== selected.bggId;
  const details =
    loaded?.bggId === selected?.bggId ? (loaded?.metadata ?? null) : null;

  /**
   * Resets ephemeral search state whenever the dialog is dismissed.
   *
   * @param nextOpen - Next open state emitted by the dialog primitive.
   */
  function changeOpen(nextOpen: boolean): void {
    setOpen(nextOpen);
    if (!nextOpen) {
      setQuery("");
      setResults([]);
      setSelected(null);
      setLoaded(null);
      setSearching(false);
      setHasSearched(false);
      setSearchError(null);
    }
  }

  /**
   * Clears stale discovery state immediately while the user keeps typing.
   *
   * @param nextQuery - Latest search text entered by the user.
   */
  function changeQuery(nextQuery: string): void {
    setQuery(nextQuery);
    setResults([]);
    setSearching(false);
    setHasSearched(false);
    setSearchError(null);
  }

  useActionFeedback(state, () => {
    router.refresh();
    changeOpen(false);
  });

  useEffect(() => {
    if (!selected) {
      return;
    }

    const controller = new AbortController();
    const bggId = selected.bggId;
    void fetch(`/api/games/metadata?bggId=${bggId}`, {
      signal: AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(requestTimeoutMs),
      ]),
    })
      .then(async (response) => {
        const payload = gameMetadataResponseSchema.safeParse(
          await response.json(),
        );
        setLoaded({
          bggId,
          metadata: payload.success ? payload.data.metadata : null,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setLoaded({ bggId, metadata: null });
      });

    return () => controller.abort();
  }, [selected]);

  useEffect(() => {
    if (!open || selected || term.length < 3 || cached) {
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      setSearching(true);
      void fetch(`/api/games/search?q=${encodeURIComponent(term)}`, {
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(requestTimeoutMs),
        ]),
      })
        .then(async (response) => {
          const payload = gameSearchResponseSchema.safeParse(
            await response.json(),
          );
          if (!response.ok || !payload.success) {
            setSearchError(
              (payload.success ? payload.data.error : undefined) ??
                "unavailable",
            );
            setResults([]);
            return;
          }
          const found = payload.data.results;
          if (found.length > 0) {
            resultCache.set(cacheKey(term), found);
          }
          setResults(found);
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") {
            return;
          }
          setSearchError("unavailable");
          setResults([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setSearching(false);
            setHasSearched(true);
          }
        });
    }, searchDelayMs);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [cached, open, selected, term]);

  return (
    <Modal
      description={selected ? t("add.selectedBody") : t("add.searchBody")}
      onOpenChange={changeOpen}
      open={open}
      size="lg"
      title={
        selected
          ? selected.name
          : t(destination === "wishlist" ? "wishlist.add" : "add.button")
      }
      trigger={
        <Button
          aria-label={t(
            destination === "wishlist" ? "wishlist.add" : "add.button",
          )}
          type="button"
          variant={variant}
        >
          <Plus aria-hidden="true" />
          <span className="max-[23.75rem]:sr-only lg:hidden">
            {t("add.short")}
          </span>
          <span className="max-lg:hidden">
            {t(destination === "wishlist" ? "wishlist.add" : "add.button")}
          </span>
        </Button>
      }
    >
      {selected ? (
        loadingDetails ? (
          <SkeletonRegion>
            <div className="flex gap-4">
              <div className="bone h-31 w-26 shrink-0" />
              <div className="grid content-center gap-2">
                <div className="bone h-11 w-48 rounded-lg" />
                <div className="bone h-11 w-40 rounded-lg" />
              </div>
            </div>
            {destination === "collection" ? (
              <div className="bone mt-5 h-19 rounded-lg" />
            ) : null}
            <div className="bone mt-5 ml-auto h-11 w-36 rounded-lg" />
          </SkeletonRegion>
        ) : (
          <SelectedGameForm
            adding={adding}
            currency={currency}
            destination={destination}
            details={details}
            onChooseAnother={() => setSelected(null)}
            onSubmit={submit}
            selected={selected}
          />
        )
      ) : (
        <>
          <SearchField
            autoFocus
            label={t("add.gameTitle")}
            maxLength={searchQueryLengthRange.max}
            onValueChange={changeQuery}
            placeholder={t("add.searchPlaceholder")}
            value={query}
          >
            {searching ? (
              <AppSpinner
                className="text-primary absolute top-[calc(50%-0.5rem)] right-4 size-4"
                label={t("common.loading")}
              />
            ) : null}
          </SearchField>

          <div
            aria-live="polite"
            className="mt-3 grid content-start gap-1.5 md:min-h-64"
          >
            {visibleResults.map((result) => (
              <button
                className="hover:bg-muted flex w-full items-center gap-3.5 rounded-xl p-2 text-left transition-colors"
                key={result.bggId}
                onClick={() => setSelected(result)}
                type="button"
              >
                <GameArtwork
                  className="size-15 shrink-0"
                  decorative
                  imageUrl={result.imageUrl}
                  name={result.name}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.9375rem] leading-tight font-bold wrap-anywhere">
                    {result.name}
                  </span>
                  <span className="text-muted-foreground mt-0.5 block">
                    {result.yearPublished ?? t("common.yearUnknown")}
                    {result.isExpansion ? (
                      <span className="text-accent ml-2.25 font-semibold">
                        {t("common.expansion")}
                      </span>
                    ) : null}
                  </span>
                </span>
                <ChevronRight
                  aria-hidden="true"
                  className="text-primary size-4.75 shrink-0"
                />
              </button>
            ))}
            {!searching && searchError ? (
              <p className="text-danger py-10 text-center">
                {searchError === "unavailable"
                  ? t("add.unavailable")
                  : searchError}
              </p>
            ) : null}
            {!searching &&
            !searchError &&
            (hasSearched || cached !== undefined) &&
            visibleResults.length === 0 ? (
              <p className="text-muted-foreground py-10 text-center">
                {t("add.resultsHint")}
              </p>
            ) : null}
          </div>
        </>
      )}
    </Modal>
  );
}

/** Selected discovery data and callbacks used by the add-game form. */
type SelectedGameFormProps = {
  adding: boolean;
  currency: string;
  destination: "collection" | "wishlist";
  details: BggMetadata | null;
  onChooseAnother: () => void;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  selected: GameDiscoveryResult;
};

/**
 * Confirmation form after a trusted discovery result has been selected.
 *
 * Catalog details come only from BoardGameGeek; the user supplies just what
 * belongs to their own copy, the price and whether it was a gift.
 *
 * @param root0 - Props.
 * @param root0.adding - Whether the add operation is pending.
 * @param root0.currency - ISO currency code used to format monetary values.
 * @param root0.destination - Library section that receives the selected game.
 * @param root0.details - BoardGameGeek metadata for the selected game, when it loaded.
 * @param root0.onChooseAnother - Callback that returns the dialog to search results.
 * @param root0.onSubmit - Handler that submits the form.
 * @param root0.selected - Discovery result currently chosen by the user.
 * @returns The validated add-game form for the current discovery result.
 */
function SelectedGameForm({
  adding,
  currency,
  destination,
  details,
  onChooseAnother,
  onSubmit,
  selected,
}: SelectedGameFormProps): ReactNode {
  const t = useTranslations();
  return (
    <form className="space-y-5" onSubmit={onSubmit}>
      <input name="destination" type="hidden" value={destination} />
      <input
        name="selectionToken"
        type="hidden"
        value={selected.selectionToken}
      />
      <div className="flex gap-4">
        <GameArtwork
          className="h-31 w-26 shrink-0"
          decorative
          imageUrl={selected.imageUrl}
          name={selected.name}
        />
        <div className="grid content-center justify-items-start gap-2">
          <a
            className={buttonVariants({ variant: "secondary" })}
            href={selected.bggUrl}
            rel="noreferrer"
            target="_blank"
          >
            <ExternalLink aria-hidden="true" />
            {t("add.viewBgg")}
          </a>
          <Button onClick={onChooseAnother} type="button" variant="secondary">
            <ArrowLeft aria-hidden="true" />
            {t("add.chooseAnother")}
          </Button>
        </div>
      </div>

      {details ? null : (
        <p className="text-accent rounded-lg bg-[color-mix(in_srgb,var(--accent)_13%,var(--card))] px-4 py-3">
          {t("add.metadataUnavailable")}
        </p>
      )}

      {destination === "collection" ? (
        <GiftedPriceField currency={currency} />
      ) : (
        <>
          <input name="moneySpent" type="hidden" value="0" />
          <input name="gifted" type="hidden" value="false" />
        </>
      )}
      <ModalFooter>
        <Button pending={adding} type="submit">
          {adding ? (
            <AppSpinner className="size-4.5" label={t("common.loading")} />
          ) : (
            <Plus aria-hidden="true" />
          )}
          {t(destination === "wishlist" ? "wishlist.addSubmit" : "add.submit")}
        </Button>
      </ModalFooter>
    </form>
  );
}
