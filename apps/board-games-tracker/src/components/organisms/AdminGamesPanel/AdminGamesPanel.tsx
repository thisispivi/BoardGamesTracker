"use client";

import { Clock3, Pencil, RefreshCw, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  type ReactNode,
  useActionState,
  useEffect,
  useEffectEvent,
  useState,
  useTransition,
} from "react";
import { toast } from "sonner";

import { AppSpinner } from "@/components/atoms/AppSpinner/AppSpinner";
import { Button } from "@/components/atoms/Button/Button";
import { GameArtwork } from "@/components/atoms/GameArtwork/GameArtwork";
import { IconButton } from "@/components/atoms/IconButton/IconButton";
import { SearchField } from "@/components/atoms/SearchField/SearchField";
import { Select } from "@/components/atoms/Select/Select";
import { ConfirmDialog } from "@/components/molecules/ConfirmDialog/ConfirmDialog";
import { LabeledField } from "@/components/molecules/LabeledField/LabeledField";
import { Modal, ModalFooter } from "@/components/molecules/Modal/Modal";
import { PagedList } from "@/components/molecules/PagedList/PagedList";
import {
  type AdminGame,
  type AdminGamesPage,
  type CollectionActionState,
  earliestPublicationYear,
  gameWeightRange,
  latestPublicationYear,
  maxGameDescriptionLength,
  maxGameNameLength,
  maxPlayerCount,
  maxPlaytimeMinutes,
  maxRating,
  maxTaxonomyListLength,
} from "@/core";
import { useActionFeedback } from "@/hooks/useActionFeedback";
import {
  getAdminGamesPageAction,
  refreshGameCatalogBatchAction,
  refreshGameFromBggAction,
  updateGameMetadataAction,
} from "@/server/actions/adminGames";
import { cn } from "@/utils/cn";

const initialState: CollectionActionState = { success: false, message: "" };

/** Initial paginated data displayed by the game administration panel. */
type AdminGamesPanelProps = {
  initialPage: AdminGamesPage;
};

/** Game record and close handler used by the metadata editor. */
type EditDialogProps = {
  game: AdminGame;
  onClose: () => void;
};

/**
 * Editable form for one shared game's metadata.
 *
 * @param root0 - Props.
 * @param root0.game - Game record displayed or changed by the component.
 * @param root0.onClose - Callback that dismisses the dialog.
 * @returns The rendered edit game metadata dialog.
 */
function EditGameMetadataDialog({ game, onClose }: EditDialogProps): ReactNode {
  const t = useTranslations();
  const [saveState, save, saving] = useActionState(
    updateGameMetadataAction,
    initialState,
  );
  const [refreshState, refresh, refreshing] = useActionState(
    refreshGameFromBggAction,
    initialState,
  );

  useActionFeedback(saveState, onClose);
  useActionFeedback(refreshState, onClose);

  return (
    <Modal
      description={t("adminGames.owners", { count: game.owners })}
      onOpenChange={(next) => (next ? null : onClose())}
      open
      size="lg"
      title={game.name}
    >
      <form action={refresh} className="mb-6">
        <input name="gameId" type="hidden" value={game.id} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground min-w-0 grow basis-72">
            {t("adminGames.refreshHelp")}
          </p>
          <Button disabled={refreshing} type="submit" variant="secondary">
            {refreshing ? (
              <AppSpinner className="size-4.5" label={t("common.loading")} />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            {t("adminGames.refresh")}
          </Button>
        </div>
      </form>

      <form action={save} className="space-y-5">
        <input name="gameId" type="hidden" value={game.id} />
        <LabeledField label={t("adminGames.name")}>
          <input
            className="field-input"
            defaultValue={game.name}
            maxLength={maxGameNameLength}
            name="name"
            required
          />
        </LabeledField>
        <div className="grid gap-4 md:grid-cols-3">
          <LabeledField label={t("add.year")}>
            <input
              className="field-input"
              defaultValue={game.yearPublished ?? ""}
              max={latestPublicationYear}
              min={earliestPublicationYear}
              name="yearPublished"
              type="number"
            />
          </LabeledField>
          <LabeledField label={t("add.minPlayers")}>
            <input
              className="field-input"
              defaultValue={game.minPlayers}
              max={maxPlayerCount}
              min={1}
              name="minPlayers"
              required
              type="number"
            />
          </LabeledField>
          <LabeledField label={t("add.maxPlayers")}>
            <input
              className="field-input"
              defaultValue={game.maxPlayers}
              max={maxPlayerCount}
              min={1}
              name="maxPlayers"
              required
              type="number"
            />
          </LabeledField>
          <LabeledField label={t("add.minMinutes")}>
            <input
              className="field-input"
              defaultValue={game.minPlaytime}
              max={maxPlaytimeMinutes}
              min={0}
              name="minPlaytime"
              required
              type="number"
            />
          </LabeledField>
          <LabeledField label={t("add.maxMinutes")}>
            <input
              className="field-input"
              defaultValue={game.maxPlaytime}
              max={maxPlaytimeMinutes}
              min={0}
              name="maxPlaytime"
              required
              type="number"
            />
          </LabeledField>
          <LabeledField label={t("add.complexity")}>
            <input
              className="field-input"
              defaultValue={game.weight ?? ""}
              max={gameWeightRange.max}
              min={0}
              name="weight"
              step="any"
              type="number"
            />
          </LabeledField>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <LabeledField label={t("adminGames.rating")}>
            <input
              className="field-input"
              defaultValue={game.bggRating ?? ""}
              max={maxRating}
              min={0}
              name="bggRating"
              step={0.01}
              type="number"
            />
          </LabeledField>
          <LabeledField label={t("adminGames.kind")}>
            <Select
              ariaLabel={t("adminGames.kind")}
              defaultValue={String(game.isExpansion)}
              name="isExpansion"
              options={[
                { label: t("adminGames.baseGame"), value: "false" },
                { label: t("common.expansion"), value: "true" },
              ]}
            />
          </LabeledField>
        </div>
        <LabeledField label={t("add.categories")}>
          <input
            className="field-input"
            defaultValue={game.categories.join(", ")}
            maxLength={maxTaxonomyListLength}
            name="categories"
          />
        </LabeledField>
        <LabeledField label={t("add.mechanics")}>
          <input
            className="field-input"
            defaultValue={game.mechanics.join(", ")}
            maxLength={maxTaxonomyListLength}
            name="mechanics"
          />
        </LabeledField>
        <LabeledField label={t("add.families")}>
          <input
            className="field-input"
            defaultValue={game.families.join(", ")}
            maxLength={maxTaxonomyListLength}
            name="families"
          />
        </LabeledField>
        <LabeledField label={t("add.description")}>
          <textarea
            className="field-input min-h-24 py-3"
            defaultValue={game.description}
            maxLength={maxGameDescriptionLength}
            name="description"
            rows={4}
          />
        </LabeledField>
        <ModalFooter>
          <Button onClick={onClose} type="button" variant="secondary">
            {t("common.cancel")}
          </Button>
          <Button disabled={saving} type="submit">
            {saving ? (
              <AppSpinner className="size-4.5" label={t("common.loading")} />
            ) : null}
            {t("adminGames.save")}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}

/**
 * Writes a range, or one number when both ends are the same.
 *
 * @param min - Lower end.
 * @param max - Upper end.
 * @returns The written range.
 */
function formatRange(min: number, max: number): string {
  return min === max ? String(min) : `${min}–${max}`;
}

/** Callback the catalog header runs once a refresh stops. */
type CatalogHeaderProps = {
  onFinished: () => void;
};

/** Games processed so far, and the catalog size once the first batch reports it. */
type CatalogRefreshProgress = {
  done: number;
  total: number | null;
};

/**
 * Titles the catalog section and refreshes every shared game from BoardGameGeek, one bounded batch at a time.
 *
 * The refresh button sits beside the title and wraps below it on narrow
 * screens. Batches run one after another from the browser, so a large catalog
 * never holds a request open past a proxy timeout and its progress stays
 * visible. Leaving the page stops the walk after the batch in flight; games
 * refreshed by then keep their new metadata.
 *
 * @param root0 - Props.
 * @param root0.onFinished - Callback run once the walk stops, whether it completed or failed.
 * @returns The section title, the refresh button, its confirmation dialog, and a progress bar with a live count while refreshing.
 */
function CatalogHeader({ onFinished }: CatalogHeaderProps): ReactNode {
  const t = useTranslations();
  const [confirming, setConfirming] = useState(false);
  const [progress, setProgress] = useState<CatalogRefreshProgress | null>(null);

  /**
   * Walks the catalog batch by batch and reports the outcome in a toast.
   *
   * @returns A promise that settles after the last batch, or after the first batch that fails.
   */
  async function refreshCatalog(): Promise<void> {
    setProgress({ done: 0, total: null });
    let cursor: string | null = null;
    let refreshed = 0;
    let failed = 0;
    try {
      do {
        const batch = await refreshGameCatalogBatchAction(cursor);
        refreshed += batch.refreshed;
        failed += batch.failed;
        setProgress({ done: refreshed + failed, total: batch.total });
        cursor = batch.nextCursor;
      } while (cursor !== null);
      if (failed === 0) {
        toast.success(t("adminGames.refreshAllDone", { count: refreshed }));
      } else {
        toast.warning(t("adminGames.refreshAllPartial", { failed, refreshed }));
      }
    } catch {
      toast.error(t("adminGames.refreshAllFailed"));
    } finally {
      setProgress(null);
      onFinished();
    }
  }

  /**
   * Hands the confirmation close and the catalog walk to a timer.
   *
   * State set inside a form action belongs to a transition, and React holds
   * pending transitions while a Server Action is in flight. Closing the dialog
   * here would therefore leave it covering the page for the whole refresh,
   * hiding the progress it is meant to reveal. The timer runs outside the
   * action, so the close commits immediately.
   *
   * @returns A promise that settles once the walk is scheduled.
   */
  async function startRefresh(): Promise<void> {
    setTimeout(() => {
      setConfirming(false);
      void refreshCatalog();
    }, 0);
  }

  return (
    <div className="mb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grow basis-72">
          <h2 className="text-lg font-bold tracking-tight">
            {t("adminGames.title")}
          </h2>
          <p className="text-muted-foreground max-w-[62ch]">
            {t("adminGames.body")}
          </p>
        </div>
        <Button
          disabled={progress !== null}
          onClick={() => setConfirming(true)}
          type="button"
          variant="secondary"
        >
          {progress === null ? (
            <RefreshCw aria-hidden="true" />
          ) : (
            <AppSpinner className="size-4.5" label={t("common.loading")} />
          )}
          {t("adminGames.refreshAll")}
        </Button>
      </div>
      {progress === null ? null : (
        <progress
          aria-label={t("adminGames.refreshAll")}
          className="bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary mt-4 block h-2 w-full appearance-none overflow-hidden rounded-full"
          max={progress.total === null ? undefined : progress.total}
          value={progress.total === null ? undefined : progress.done}
        />
      )}
      <p
        aria-live="polite"
        className={cn(
          "text-muted-foreground",
          progress === null ? null : "mt-2",
        )}
      >
        {progress === null
          ? null
          : progress.total === null
            ? t("adminGames.refreshAllStarting")
            : t("adminGames.refreshAllProgress", {
                done: progress.done,
                total: progress.total,
              })}
      </p>
      <ConfirmDialog
        action={startRefresh}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("adminGames.refreshAllConfirm")}
        description={t("adminGames.refreshAllBody")}
        fields={{}}
        onOpenChange={setConfirming}
        open={confirming}
        title={t("adminGames.refreshAllTitle")}
      />
    </div>
  );
}

/**
 * Searchable, paginated list of every shared game with a metadata editor.
 *
 * @param root0 - Props.
 * @param root0.initialPage - First server-rendered page of paginated records.
 * @returns The rendered admin games panel.
 */
export function AdminGamesPanel({
  initialPage,
}: AdminGamesPanelProps): ReactNode {
  const t = useTranslations();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(initialPage);
  const [appliedQuery, setAppliedQuery] = useState("");
  const [editing, setEditing] = useState<AdminGame | null>(null);
  const [catalogRefreshes, setCatalogRefreshes] = useState(0);
  const [pending, startTransition] = useTransition();
  const loadErrorMessage = t("adminGames.loadError");

  /**
   * Loads one validated administration page without blocking the panel.
   *
   * @param page - One-based page number to request.
   * @param search - Current game-name filter.
   */
  function loadPage(page: number, search: string): void {
    if (pending || page < 1 || page > result.pages) return;
    startTransition(async () => {
      try {
        setResult(await getAdminGamesPageAction(page, search));
      } catch {
        toast.error(loadErrorMessage);
      }
    });
  }
  useEffect(() => {
    if (query === appliedQuery) {
      return;
    }
    const timeout = window.setTimeout(() => {
      startTransition(async () => {
        try {
          setResult(await getAdminGamesPageAction(1, query));
          setAppliedQuery(query);
        } catch {
          toast.error(loadErrorMessage);
        }
      });
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [appliedQuery, loadErrorMessage, query]);

  const reloadCurrentPage = useEffectEvent(() =>
    loadPage(result.page, appliedQuery),
  );
  useEffect(() => {
    if (catalogRefreshes > 0) reloadCurrentPage();
  }, [catalogRefreshes]);

  return (
    <>
      <CatalogHeader
        onFinished={() => setCatalogRefreshes((count) => count + 1)}
      />
      <SearchField
        className="mb-3"
        label={t("adminGames.searchLabel")}
        onValueChange={setQuery}
        placeholder={t("adminGames.searchPlaceholder")}
        value={query}
      />

      <PagedList
        loadingLabel={t("adminGames.loading")}
        navigationLabel={t("adminGames.title")}
        onPageChange={(page) => loadPage(page, query)}
        page={result.page}
        pages={result.pages}
        pending={pending}
      >
        {result.games.length === 0 ? (
          <p className="text-muted-foreground py-12 text-center">
            {t("adminGames.empty")}
          </p>
        ) : (
          <ul>
            {result.games.map((game) => (
              <li className="flex items-center gap-3.5 py-2" key={game.id}>
                <GameArtwork
                  className="size-13 shrink-0 rounded-md"
                  imageUrl={game.imageUrl}
                  name={game.name}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{game.name}</p>
                  <p className="text-muted-foreground flex flex-wrap items-center gap-x-3.5 [&_span]:flex [&_span]:items-center [&_span]:gap-1.5 [&_svg]:size-4">
                    <span>
                      <Users aria-hidden="true" />
                      {formatRange(game.minPlayers, game.maxPlayers)}
                    </span>
                    <span>
                      <Clock3 aria-hidden="true" />
                      {formatRange(game.minPlaytime, game.maxPlaytime)}
                    </span>
                    <span>{game.yearPublished ?? t("common.yearUnknown")}</span>
                    {game.isExpansion ? (
                      <span className="text-accent font-semibold">
                        {t("common.expansion")}
                      </span>
                    ) : null}
                  </p>
                </div>
                <IconButton
                  hint={t("adminGames.editHint")}
                  label={t("adminGames.edit", { name: game.name })}
                  onClick={() => setEditing(game)}
                >
                  <Pencil aria-hidden="true" />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
      </PagedList>

      {editing ? (
        <EditGameMetadataDialog
          game={editing}
          key={editing.id}
          onClose={() => {
            setEditing(null);
            loadPage(result.page, query);
          }}
        />
      ) : null}
    </>
  );
}
