"use client";

import {
  ArrowRight,
  Clock3,
  Heart,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

import { Button, buttonVariants } from "@/components/atoms/Button/Button";
import { GameArtwork } from "@/components/atoms/GameArtwork/GameArtwork";
import { Segmented } from "@/components/atoms/Segmented/Segmented";
import { GameFacts } from "@/components/molecules/GameFacts/GameFacts";
import { GameToggle } from "@/components/molecules/GameToggle/GameToggle";
import { PurchaseDialog } from "@/components/organisms/PurchaseDialog/PurchaseDialog";
import type { HomeSummary, LibraryGame } from "@/core";
import { cn } from "@/utils/cn";

/** Games per row on a phone, where the shelf splits in two. */
const phoneRowSize = 4;

/** Shelves the user can switch between. */
type ShelfName = "favorites" | "recent" | "unplayed" | "wishlist";

/** Library snapshot, currency, and whether its games can be changed. */
type HomeShelfProps = {
  currency: string;
  readOnly?: boolean;
  summary: HomeSummary;
};

/**
 * Shelf of game boxes with the chosen one described underneath.
 */
export function HomeShelf({
  currency,
  readOnly = false,
  summary,
}: HomeShelfProps): ReactNode {
  const t = useTranslations("dashboard");
  const wishlist = useTranslations("wishlist");
  const shelves: Record<ShelfName, LibraryGame[]> = {
    favorites: summary.favoriteGames,
    recent: summary.recentlyAdded,
    unplayed: summary.unplayed,
    wishlist: summary.wishlist,
  };
  const [shelf, setShelf] = useState<ShelfName>(
    summary.unplayed.length > 0 ? "unplayed" : "recent",
  );
  const [hasSwitched, setHasSwitched] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const games = shelves[shelf];
  const selected = games.find((game) => game.id === selectedId) ?? games[0];
  const rows = [games.slice(0, phoneRowSize), games.slice(phoneRowSize)];
  const isWishlist = shelf === "wishlist";

  return (
    <section
      aria-label={t("shelf")}
      className="bg-side text-side-foreground overflow-hidden rounded-3xl p-3 md:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          className="w-full lg:max-w-160 lg:flex-1"
          label={t("shelf")}
          onValueChange={(name) => {
            setHasSwitched(true);
            setShelf(name);
          }}
          options={[
            {
              icon: <Sparkles aria-hidden="true" />,
              label: t("shelves.unplayed"),
              value: "unplayed",
            },
            {
              icon: <Clock3 aria-hidden="true" />,
              label: t("shelves.recent"),
              value: "recent",
            },
            {
              icon: <Heart aria-hidden="true" />,
              label: t("shelves.favorites"),
              value: "favorites",
            },
            {
              icon: <ShoppingBag aria-hidden="true" />,
              label: t("shelves.wishlist"),
              value: "wishlist",
            },
          ]}
          stacked
          tone="side"
          value={shelf}
        />
        <Link
          className={cn(buttonVariants({ variant: "side" }), "max-lg:hidden")}
          href={isWishlist ? "/wishlist" : "/collection"}
        >
          {t(isWishlist ? "openWishlist" : "openCollection")}
          <ArrowRight aria-hidden="true" />
        </Link>
      </div>

      {games.length === 0 ? (
        <div className="grid min-h-52 place-items-center px-8 text-center text-base md:min-h-72">
          {t(`emptyShelves.${shelf}`)}
        </div>
      ) : (
        <div
          className="py-2 md:flex md:min-h-70 md:items-end md:justify-center md:gap-5 md:px-4 md:pt-7 md:pb-5.5"
          key={shelf}
        >
          {rows.map((row, rowIndex) =>
            row.length === 0 ? null : (
              <div
                className="grid grid-cols-4 items-end gap-3.5 px-1 pt-3 pb-1.5 md:contents"
                key={rowIndex === 0 ? "first" : "second"}
              >
                {row.map((game, index) => (
                  <ShelfBox
                    game={game}
                    index={rowIndex * phoneRowSize + index}
                    isDropping={hasSwitched}
                    isSelected={game.id === selected?.id}
                    key={game.id}
                    onSelect={() => setSelectedId(game.id)}
                  />
                ))}
              </div>
            ),
          )}
        </div>
      )}

      {selected ? (
        <div
          className="bg-card text-foreground flex min-h-19 flex-wrap items-center gap-x-6.5 gap-y-3 rounded-2xl px-4 py-3.5 md:px-5"
          key={selected.id}
        >
          <h2 className="text-primary text-xl leading-tight font-bold tracking-tight wrap-anywhere max-md:w-full">
            {selected.name}
          </h2>
          <GameFacts game={selected} tone="side" />
          {readOnly ? null : (
            <div className="flex gap-2 max-md:w-full md:ml-auto">
              {isWishlist ? (
                <PurchaseDialog
                  currency={currency}
                  game={selected}
                  trigger={
                    <Button
                      className="max-md:w-full"
                      type="button"
                      variant="secondary"
                    >
                      <ShoppingCart aria-hidden="true" />
                      {wishlist("move")}
                    </Button>
                  }
                />
              ) : (
                <>
                  <GameToggle game={selected} kind="favorite" labelled />
                  <GameToggle game={selected} kind="played" labelled />
                </>
              )}
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}

/** Game standing on the shelf, its place, and how it is shown. */
type ShelfBoxProps = {
  game: LibraryGame;
  index: number;
  isDropping: boolean;
  isSelected: boolean;
  onSelect: () => void;
};

/**
 * Box cover in its own proportions. The chosen one is framed and points at the
 * details below, while the others step back. Covers drop in only when the
 * shelf is switched, because on a new page they replace the outline.
 */
function ShelfBox({
  game,
  index,
  isDropping,
  isSelected,
  onSelect,
}: ShelfBoxProps): ReactNode {
  return (
    <button
      aria-label={game.name}
      aria-pressed={isSelected}
      className={cn(
        "group/box aria-pressed:after:border-t-side-active relative min-w-0 rounded-md after:absolute after:top-[calc(100%+0.625rem)] after:left-1/2 after:hidden after:-translate-x-1/2 after:border-x-10 after:border-t-10 after:border-x-transparent md:max-w-41 md:flex-[0_1_10.25rem] md:aria-pressed:after:block",
        isDropping && "animate-drop",
      )}
      onClick={onSelect}
      style={{ animationDelay: `${index * 55}ms` }}
      type="button"
    >
      <span className="group-aria-pressed/box:outline-side-active ease-spring block origin-bottom rounded-md outline-4 outline-offset-3 outline-transparent transition duration-280 group-not-aria-pressed/box:opacity-65 group-not-aria-pressed/box:group-hover/box:-translate-y-1.5 group-not-aria-pressed/box:group-hover/box:opacity-100">
        {game.imageUrl ? (
          <Image
            alt=""
            className="h-auto max-h-59 w-full rounded-md object-cover"
            height={236}
            loading="eager"
            sizes="(max-width: 768px) 25vw, 172px"
            src={game.imageUrl}
            width={172}
          />
        ) : (
          <GameArtwork
            className="aspect-5/6 rounded-md"
            decorative
            imageUrl={null}
            name={game.name}
          />
        )}
      </span>
    </button>
  );
}
