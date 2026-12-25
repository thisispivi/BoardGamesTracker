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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const games = shelves[shelf];
  const selected = games.find((game) => game.id === selectedId) ?? games[0];
  const rows = [games.slice(0, phoneRowSize), games.slice(phoneRowSize)];
  const isWishlist = shelf === "wishlist";

  return (
    <section
      aria-label={t("shelf")}
      className="bg-side text-side-foreground overflow-hidden rounded-3xl p-3 pb-0 md:p-4 md:pb-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          className="w-full lg:max-w-160 lg:flex-1"
          label={t("shelf")}
          onValueChange={setShelf}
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
        <div className="md:after:bg-plank relative -mx-4 grid min-h-52 place-items-center px-8 text-center text-base md:min-h-72">
          {t(`emptyShelves.${shelf}`)}
        </div>
      ) : (
        <div
          className="md:after:bg-plank relative -mx-3 md:-mx-4 md:flex md:min-h-72 md:items-end md:justify-center md:gap-4 md:px-7 md:pt-8.5 md:pb-3 md:after:absolute md:after:inset-x-0 md:after:bottom-0 md:after:h-3"
          key={shelf}
        >
          {rows.map((row, rowIndex) =>
            row.length === 0 ? null : (
              <div
                className="max-md:after:bg-plank grid grid-cols-4 items-end gap-2.5 px-4 pt-6 pb-2.5 max-md:relative max-md:after:absolute max-md:after:inset-x-0 max-md:after:bottom-0 max-md:after:h-2.5 md:contents"
                key={rowIndex === 0 ? "first" : "second"}
              >
                {row.map((game, index) => (
                  <ShelfBox
                    game={game}
                    index={rowIndex * phoneRowSize + index}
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
          className="animate-enter flex min-h-19 flex-wrap items-center gap-x-6.5 gap-y-3 px-1 py-4 md:px-2"
          key={selected.id}
        >
          <h2 className="text-xl leading-tight font-bold tracking-tight wrap-anywhere max-md:w-full">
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
                      variant="side"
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
      ) : (
        <div className="h-4" />
      )}
    </section>
  );
}

/** Game standing on the shelf, its place, and whether it is the chosen one. */
type ShelfBoxProps = {
  game: LibraryGame;
  index: number;
  isSelected: boolean;
  onSelect: () => void;
};

/**
 * Box cover in its own proportions, lifted off the shelf when chosen.
 */
function ShelfBox({
  game,
  index,
  isSelected,
  onSelect,
}: ShelfBoxProps): ReactNode {
  return (
    <button
      aria-label={game.name}
      aria-pressed={isSelected}
      className="group/box animate-drop min-w-0 rounded-t-lg md:max-w-43 md:flex-[0_1_10.75rem]"
      onClick={onSelect}
      style={{ animationDelay: `${index * 55}ms` }}
      type="button"
    >
      <span className="ease-spring block origin-bottom transition duration-280 group-not-aria-pressed/box:not-group-hover/box:brightness-88 group-hover/box:-translate-y-2 group-hover/box:-rotate-[1.5deg] group-aria-pressed/box:-translate-y-2 group-aria-pressed/box:scale-104 md:group-aria-pressed/box:scale-107">
        {game.imageUrl ? (
          <Image
            alt=""
            className="h-auto max-h-59 w-full rounded-t-md rounded-b-[0.125rem] object-cover"
            height={236}
            loading="eager"
            sizes="(max-width: 768px) 25vw, 172px"
            src={game.imageUrl}
            width={172}
          />
        ) : (
          <GameArtwork
            className="aspect-5/6 rounded-t-md rounded-b-[0.125rem]"
            decorative
            imageUrl={null}
            name={game.name}
          />
        )}
      </span>
    </button>
  );
}
