"use client";

import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { type ReactNode, useSyncExternalStore } from "react";

import { cn } from "@/utils/cn";

/** Colors of the small page drawn for each choice, whatever theme is in use. */
const themeChoices = [
  {
    page: "bg-[#f6f4ed]",
    side: "bg-[#18594b]",
    tile: "bg-[#e4e6dd]",
    value: "light",
  },
  {
    page: "bg-[#111511]",
    side: "bg-[#1c3129]",
    tile: "bg-[#2b362f]",
    value: "dark",
  },
  {
    page: "bg-[linear-gradient(115deg,#f6f4ed_50%,#111511_50%)]",
    side: "bg-[#18594b]",
    tile: "bg-[#7f8a82]",
    value: "system",
  },
] as const;

/**
 * Subscribes to nothing, because being in a browser never changes.
 *
 * @returns A function that has nothing to undo.
 */
function subscribe(): () => void {
  return () => undefined;
}

/**
 * Chooses the light or dark look, or follows the device.
 *
 * The saved choice is only known in the browser, so nothing is marked in the
 * server's HTML.
 */
export function ThemePicker(): ReactNode {
  const t = useTranslations("theme");
  const { setTheme, theme } = useTheme();
  const isBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const chosen = isBrowser ? theme : undefined;

  return (
    <div
      aria-label={t("label")}
      className="mt-3 grid grid-cols-3 gap-2 md:gap-3"
      role="radiogroup"
    >
      {themeChoices.map(({ page, side, tile, value }) => (
        <label
          className="bg-muted not-has-checked:hover:bg-muted-strong has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-accent relative rounded-xl p-2 pb-2.5 text-center font-semibold transition-colors duration-280 has-focus-visible:outline-3"
          key={value}
        >
          <input
            checked={chosen === value}
            className="sr-only"
            name="theme"
            onChange={() => setTheme(value)}
            type="radio"
            value={value}
          />
          <span
            aria-hidden="true"
            className={cn(
              "mb-2 grid h-23 grid-cols-[26%_1fr] overflow-hidden rounded-lg",
              page,
            )}
          >
            <span className={side} />
            <span className="mx-2 my-3.5 grid content-start gap-1.75 md:mx-3">
              <span className={cn("h-6.5 rounded-sm", tile)} />
              <span className={cn("h-6.5 rounded-sm", tile)} />
            </span>
          </span>
          {t(value)}
        </label>
      ))}
    </div>
  );
}
