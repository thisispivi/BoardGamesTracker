"use client";

import { ArrowRight, Dices, LayoutGrid, SlidersHorizontal } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/atoms/Button/Button";
import { GameArtwork } from "@/components/atoms/GameArtwork/GameArtwork";
import { PageHeader } from "@/components/atoms/PageHeader/PageHeader";
import { EmptyState } from "@/components/molecules/EmptyState/EmptyState";
import { GameFacts } from "@/components/molecules/GameFacts/GameFacts";
import { GameFilters } from "@/components/molecules/GameFilters/GameFilters";
import { Modal } from "@/components/molecules/Modal/Modal";
import type { LibraryFilters, LibraryGame } from "@/core";
import { cn } from "@/utils/cn";
import {
  createLibraryFilters,
  filterAndSortLibraryGames,
  listActiveFilters,
} from "@/utils/libraryFilters";
import { buildReelSequence, pickRandomGame, reelMargin } from "@/utils/picker";

/** Width of one cover on the reel, in pixels. */
const reelCardWidth = 148;

/** Distance between the left edges of two covers, in pixels. */
const reelStep = 182;

/** Pause on the winning cover before its details take over. */
const revealDelayMs = 480;

/** Prepared covers of one spin and the position of its winner. */
type ReelRun = {
  id: number;
  items: LibraryGame[];
  winnerIndex: number;
};

/** What the stage is showing. */
type Stage = "idle" | "landed" | "revealed" | "spinning";

/** Collection games available to the game-night picker. */
type GamePickerProps = { games: LibraryGame[] };

/**
 * Track offset that puts one cover in the middle of the reel.
 *
 * @param index - Position of the cover on the track.
 * @returns The horizontal offset in pixels.
 */
function centerOn(index: number): number {
  return -(index * reelStep + reelCardWidth / 2);
}

/**
 * Filter-and-reel page that chooses tonight's game from the collection.
 */
export function GamePicker({ games }: GamePickerProps): ReactNode {
  const locale = useLocale();
  const t = useTranslations();
  const reduceMotion = useReducedMotion();
  const [filters, setFilters] = useState<LibraryFilters>(() => ({
    ...createLibraryFilters(),
    gameType: "baseGames",
  }));
  const [run, setRun] = useState<ReelRun | null>(null);
  const [selected, setSelected] = useState<LibraryGame | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const stageRef = useRef<HTMLElement>(null);
  const baseGames = useMemo(
    () => games.filter((game) => !game.isExpansion),
    [games],
  );
  const candidates = useMemo(
    () => filterAndSortLibraryGames(baseGames, filters, locale),
    [baseGames, filters, locale],
  );
  const activeCount = listActiveFilters(filters, ["gameType"]).length;
  const isBusy = stage === "spinning" || stage === "landed";

  useEffect(() => {
    if (stage !== "landed") return;
    const timer = window.setTimeout(
      () => setStage("revealed"),
      reduceMotion ? 0 : revealDelayMs,
    );
    return () => window.clearTimeout(timer);
  }, [reduceMotion, stage]);

  /**
   * Applies new filters and puts the matching covers back on the reel.
   *
   * @param next - Complete filter state after the change.
   */
  function changeFilters(next: LibraryFilters): void {
    setFilters(next);
    setRun(null);
    setStage("idle");
  }

  /**
   * Picks the winner first, then runs a reel that slows down onto it.
   */
  function spin(): void {
    const winner = pickRandomGame(candidates);
    if (!winner || isBusy) return;
    setRun({
      id: (run?.id ?? 0) + 1,
      ...buildReelSequence(candidates, winner.gameId),
    });
    setSelected(winner);
    setStage("spinning");
  }

  /**
   * Shows a game chosen by hand and brings the stage into view.
   *
   * @param game - Game picked from the covers.
   */
  function choose(game: LibraryGame): void {
    setSelected(game);
    setRun(null);
    setStage("revealed");
    stageRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "nearest",
    });
  }

  if (baseGames.length === 0) {
    return (
      <>
        <PageHeader title={t("play.title")} />
        <EmptyState
          description={t("picker.emptyBody")}
          icon={Dices}
          title={t("picker.emptyTitle")}
        />
      </>
    );
  }

  const filterForm = (
    <GameFilters
      filters={filters}
      games={baseGames}
      onChange={changeFilters}
      showFavorites
      showPlayed
    />
  );
  const clearButton =
    activeCount > 0 ? (
      <button
        className="hover:bg-muted text-primary h-9 rounded-lg px-3 font-semibold transition-colors"
        onClick={() =>
          changeFilters({ ...createLibraryFilters(), gameType: "baseGames" })
        }
        type="button"
      >
        {t("libraryFilters.clearAll")}
      </button>
    ) : null;

  return (
    <>
      <PageHeader title={t("play.title")}>
        <div className="max-md:w-full lg:hidden">
          <Modal
            headerAction={clearButton}
            title={t("libraryFilters.filters")}
            trigger={
              <Button className="w-full" type="button" variant="surface">
                <SlidersHorizontal aria-hidden="true" />
                {t("libraryFilters.filters")}
                {activeCount > 0 ? (
                  <span className="bg-accent text-accent-foreground min-w-5 rounded-full px-1.25 text-center text-xs leading-5 font-bold">
                    {activeCount}
                  </span>
                ) : null}
              </Button>
            }
            variant="sheet"
          >
            {filterForm}
          </Modal>
        </div>
      </PageHeader>

      <div className="grid items-start gap-3 lg:grid-cols-[20.625rem_minmax(0,1fr)] xl:grid-cols-[25rem_minmax(0,1fr)]">
        <section
          aria-label={t("libraryFilters.filters")}
          className="bg-card rounded-2xl p-4.5 max-lg:hidden"
        >
          <div className="mb-3 flex h-9 items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight">
              {t("libraryFilters.filters")}
            </h2>
            {clearButton}
          </div>
          {filterForm}
        </section>

        <section
          aria-label={t("play.title")}
          className="bg-side text-side-foreground flex min-h-130 flex-col items-center gap-5 overflow-hidden rounded-3xl p-4.5 lg:sticky lg:top-5 lg:min-h-[clamp(37.5rem,calc(100dvh-7rem),53rem)]"
          ref={stageRef}
        >
          <CandidatesDialog candidates={candidates} onSelect={choose} />
          <p aria-live="polite" className="sr-only">
            {stage === "revealed" && selected ? selected.name : ""}
          </p>

          {stage === "revealed" && selected ? (
            <div className="grid flex-1 content-center justify-items-center gap-2 text-center">
              <GameArtwork
                className="animate-pop mb-3 aspect-auto h-62.5 w-52.5 rounded-2xl"
                decorative
                eager
                imageUrl={selected.imageUrl}
                name={selected.name}
                sizes="210px"
              />
              <h2 className="animate-enter text-3xl leading-tight font-bold tracking-tight text-balance wrap-anywhere">
                {selected.name}
              </h2>
              <GameFacts
                className="animate-enter justify-center text-base"
                game={selected}
                tone="side"
              />
            </div>
          ) : (
            <Reel
              candidates={candidates}
              isLanded={stage === "landed"}
              onLanded={() => setStage("landed")}
              reduceMotion={reduceMotion ?? false}
              run={run}
            />
          )}

          <Button
            className="bg-background text-primary dark:bg-primary dark:text-primary-foreground dark:hover:bg-side-active dark:hover:text-side-active-foreground mb-3 h-14.5 px-7.5 text-[1.0625rem] hover:bg-white"
            disabled={candidates.length === 0}
            onClick={spin}
            pending={isBusy}
            size="lg"
            type="button"
          >
            <Dices
              aria-hidden="true"
              className={cn(isBusy && "animate-spin")}
            />
            {t(
              candidates.length === 0
                ? "picker.noFit"
                : isBusy
                  ? "picker.choosing"
                  : stage === "revealed"
                    ? "picker.spinAgain"
                    : "picker.spin",
            )}
          </Button>
        </section>
      </div>
    </>
  );
}

/** Eligible games and the handler that receives a chosen one. */
type CandidatesDialogProps = {
  candidates: LibraryGame[];
  onSelect: (game: LibraryGame) => void;
};

/**
 * Shows every eligible game as a cover that can be chosen directly.
 */
function CandidatesDialog({
  candidates,
  onSelect,
}: CandidatesDialogProps): ReactNode {
  const t = useTranslations("picker");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Modal
      onOpenChange={setIsOpen}
      open={isOpen}
      size="lg"
      title={t("possibleGames", { count: candidates.length })}
      trigger={
        <Button
          className="h-12"
          disabled={candidates.length === 0}
          type="button"
          variant="side"
        >
          <LayoutGrid aria-hidden="true" />
          {t("possibleGames", { count: candidates.length })}
          <ArrowRight aria-hidden="true" />
        </Button>
      }
    >
      <div className="grid grid-cols-[repeat(auto-fill,minmax(6.75rem,1fr))] gap-3.5 pt-1">
        {candidates.map((game) => (
          <button
            className="group/game self-start rounded-lg text-left leading-tight font-semibold"
            key={game.gameId}
            onClick={() => {
              setIsOpen(false);
              onSelect(game);
            }}
            type="button"
          >
            <GameArtwork
              className="ease-spring mb-1.75 aspect-5/6 transition-transform duration-280 group-hover/game:-translate-y-1"
              decorative
              imageUrl={game.imageUrl}
              name={game.name}
            />
            <span className="line-clamp-2 wrap-anywhere">{game.name}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}

/** Covers at rest or spinning, and what to do once they stop. */
type ReelProps = {
  candidates: LibraryGame[];
  isLanded: boolean;
  onLanded: () => void;
  reduceMotion: boolean;
  run: ReelRun | null;
};

/**
 * Row of covers that runs past the middle and slows down onto the winner.
 */
function Reel({
  candidates,
  isLanded,
  onLanded,
  reduceMotion,
  run,
}: ReelProps): ReactNode {
  const items =
    run?.items ??
    Array.from(
      { length: candidates.length === 0 ? 0 : reelMargin * 2 + 1 },
      (_, index) => candidates[index % candidates.length],
    );
  const highlighted = run ? (isLanded ? run.winnerIndex : -1) : reelMargin;

  return (
    <div className="relative -mx-4.5 min-h-70 w-[calc(100%+2.25rem)] flex-1 overflow-hidden">
      <motion.div
        animate={{ x: centerOn(run?.winnerIndex ?? reelMargin) }}
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 -mt-22.5 flex gap-8.5"
        initial={{ x: centerOn(reelMargin) }}
        key={run?.id ?? "idle"}
        onAnimationComplete={() => {
          if (run && !isLanded) onLanded();
        }}
        transition={
          run && !reduceMotion
            ? { duration: 2.6, ease: [0.12, 0.7, 0.1, 1] }
            : { duration: 0.01 }
        }
      >
        {items.map((game, index) =>
          game ? (
            <span
              className={cn(
                "ease-spring h-45 w-37 shrink-0 rounded-xl transition-[scale,box-shadow] duration-280",
                index === highlighted &&
                  "scale-124 shadow-[0_0_0_8px_var(--accent)]",
              )}
              key={`${game.gameId}-${index}`}
            >
              <GameArtwork
                className="aspect-auto size-full rounded-[inherit]"
                decorative
                eager
                imageUrl={game.imageUrl}
                name={game.name}
                sizes="184px"
              />
            </span>
          ) : null,
        )}
      </motion.div>
    </div>
  );
}
