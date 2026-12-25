"use client";

import * as Slider from "@radix-ui/react-slider";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { LibraryFacetGame, NumberRange } from "@/core";
import { useDurationFormatter } from "@/hooks/useDurationFormatter";
import { cn } from "@/utils/cn";
import { playtimeStops } from "@/utils/libraryFilters";

/** Index of the last stop, which also stands for anything longer. */
const lastStop = playtimeStops.length - 1;

/** Games being filtered and the chosen playtime in minutes. */
type PlaytimeFieldProps = {
  games: LibraryFacetGame[];
  onValueChange: (value: NumberRange) => void;
  value: NumberRange;
};

/**
 * Picks a playtime range on a track whose stops grow with the length.
 *
 * The bars show how many games end between two stops, so an empty stretch is
 * visible before it is chosen. The handles always keep one stop between them.
 */
export function PlaytimeField({
  games,
  onValueChange,
  value,
}: PlaytimeFieldProps): ReactNode {
  const t = useTranslations("libraryFilters");
  const formatDuration = useDurationFormatter();
  const from = Math.max(
    0,
    playtimeStops.findIndex((stop) => stop >= value.min),
  );
  const foundTo = playtimeStops.findIndex((stop) => stop >= value.max);
  const to = foundTo === -1 ? lastStop : foundTo;
  const bars = playtimeStops
    .slice(1)
    .map(
      (stop, index) =>
        games.filter(
          (game) =>
            game.maxPlaytime > (playtimeStops[index] ?? 0) &&
            (game.maxPlaytime <= stop || index === lastStop - 1),
        ).length,
    );
  const most = Math.max(...bars, 1);

  return (
    <div>
      <div
        aria-hidden="true"
        className="grid h-11.5 grid-cols-9 items-end gap-1 px-3.25"
      >
        {bars.map((count, index) => (
          <span
            className={cn(
              "rounded-t-[0.3125rem] rounded-b-[0.125rem] transition-colors duration-280",
              index >= from && index < to ? "bg-primary" : "bg-muted-strong",
            )}
            key={playtimeStops[index + 1]}
            style={{ height: `${Math.max(9, (count / most) * 100)}%` }}
          />
        ))}
      </div>
      <Slider.Root
        className="relative -mt-1.25 flex h-9 touch-none items-center select-none"
        max={lastStop}
        minStepsBetweenThumbs={1}
        onValueChange={([start = 0, end = lastStop]) =>
          onValueChange({
            max: playtimeStops[end] ?? value.max,
            min: playtimeStops[start] ?? value.min,
          })
        }
        value={[from, to]}
      >
        <Slider.Track className="bg-muted-strong relative h-1.75 w-full rounded-full">
          <Slider.Range className="bg-primary absolute h-full" />
        </Slider.Track>
        {[from, to].map((stop, index) => (
          <Slider.Thumb
            aria-label={t(index === 0 ? "minPlaytime" : "maxPlaytime")}
            aria-valuetext={formatDuration(playtimeStops[stop] ?? 0)}
            className="bg-primary ring-card block size-6.5 cursor-grab rounded-full ring-4 transition-transform hover:scale-112 active:scale-120 active:cursor-grabbing"
            key={index === 0 ? "from" : "to"}
          />
        ))}
      </Slider.Root>
      <div
        aria-hidden="true"
        className="text-muted-foreground relative flex justify-between px-1 text-[0.8125rem]"
      >
        <span>{formatDuration(0)}</span>
        <span className="absolute left-[calc(0.8125rem+(100%-1.625rem)*4/9)] -translate-x-1/2">
          {formatDuration(60)}
        </span>
        <span>{formatDuration(playtimeStops[lastStop] ?? 0)}+</span>
      </div>
    </div>
  );
}
