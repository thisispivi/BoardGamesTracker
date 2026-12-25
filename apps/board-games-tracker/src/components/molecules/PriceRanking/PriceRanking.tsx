"use client";

import type { CSSProperties, ReactNode } from "react";

import { GameArtwork } from "@/components/atoms/GameArtwork/GameArtwork";
import type { PurchaseDatum } from "@/core";

/** Dearest purchases, highest first, and how to write a price. */
type PriceRankingProps = {
  formatPrice: (value: number) => string;
  purchases: PurchaseDatum[];
};

/**
 * Price bars topped by the game's cover; the bars lie flat on a phone.
 */
export function PriceRanking({
  formatPrice,
  purchases,
}: PriceRankingProps): ReactNode {
  const highest = purchases[0]?.value ?? 1;
  return (
    <ol className="grid gap-3.5 md:flex md:h-82.5">
      {purchases.map((purchase, index) => {
        const share: CSSProperties & Record<"--share", number> = {
          "--share": purchase.value / highest,
        };
        return (
          <li
            className="group/price grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 md:flex md:min-w-0 md:flex-1 md:flex-col md:justify-end md:gap-0 md:text-center"
            key={purchase.bggId}
            style={share}
          >
            <strong className="col-start-3 row-span-2 row-start-1 font-bold md:mb-1.25">
              {formatPrice(purchase.value)}
            </strong>
            <span
              className="animate-drop z-1 col-start-1 row-span-2 row-start-1 block size-11 md:-mb-(--cover) md:h-(--cover) md:w-full md:max-w-18.5 md:[--cover:min(4.625rem,calc(var(--share)*13.75rem))]"
              style={{ animationDelay: `${index * 80 + 250}ms` }}
            >
              <GameArtwork
                className="ease-spring aspect-auto size-full transition-transform duration-280 md:group-hover/price:-translate-y-1.5"
                decorative
                imageUrl={purchase.imageUrl}
                name={purchase.name}
                sizes="74px"
              />
            </span>
            <span
              aria-hidden="true"
              className="bg-accent max-md:animate-grow-x md:animate-grow-y col-start-2 row-start-2 h-2.5 w-[calc(var(--share)*100%)] origin-left rounded-full md:h-[calc(var(--share)*13.75rem)] md:w-full md:max-w-18.5 md:origin-bottom md:rounded-lg"
              style={{ animationDelay: `${index * 80}ms` }}
            />
            <span className="col-start-2 row-start-1 truncate text-[0.8125rem] leading-tight md:mt-2 md:line-clamp-2 md:h-8 md:w-full md:wrap-anywhere md:whitespace-normal">
              {purchase.name}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
