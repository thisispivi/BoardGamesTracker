"use client";

import { Check, type LucideIcon, Monitor, Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { type ReactNode, useSyncExternalStore } from "react";

import type { ThemePreference } from "@/core";
import { cn } from "@/utils/cn";

/** Colors of the small page drawn for each choice, whatever theme is in use. */
const themeChoices = [
  {
    icon: Sun,
    page: "bg-[#f6f4ed]",
    side: "bg-[#18594b]",
    tile: "bg-[#e4e6dd]",
    value: "light",
  },
  {
    icon: Moon,
    page: "bg-[#111511]",
    side: "bg-[#1c3129]",
    tile: "bg-[#2b362f]",
    value: "dark",
  },
  {
    icon: Monitor,
    page: "bg-[linear-gradient(115deg,#f6f4ed_50%,#111511_50%)]",
    side: "bg-[#18594b]",
    tile: "bg-[#7f8a82]",
    value: "system",
  },
] as const satisfies readonly {
  icon: LucideIcon;
  page: string;
  side: string;
  tile: string;
  value: ThemePreference;
}[];

/**
 * Subscribes to nothing, because being in a browser never changes.
 *
 * @returns A function that has nothing to undo.
 */
function subscribe(): () => void {
  return () => undefined;
}

/** Callback that stores the choice, absent where nobody is signed in. */
type ThemePickerProps = {
  onSave?: (formData: FormData) => Promise<void>;
};

/**
 * Chooses the light or dark look, or follows the device.
 *
 * The saved choice is only known in the browser, so nothing is marked in the
 * server's HTML.
 */
export function ThemePicker({ onSave }: ThemePickerProps): ReactNode {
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
      {themeChoices.map(({ icon: Icon, page, side, tile, value }) => (
        <label
          className="group/theme bg-muted hover:bg-muted-strong has-checked:ring-accent has-focus-visible:outline-accent relative rounded-xl p-2 pb-2.5 font-semibold transition duration-280 has-checked:ring-4 has-focus-visible:outline-3 has-focus-visible:outline-offset-6"
          key={value}
        >
          <input
            checked={chosen === value}
            className="sr-only"
            name="theme"
            onChange={() => {
              setTheme(value);
              const formData = new FormData();
              formData.set("theme", value);
              void onSave?.(formData).catch(() => undefined);
            }}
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
          <span className="flex items-center justify-center gap-2 [&_svg]:size-4.75">
            <Icon aria-hidden="true" className="text-primary" />
            {t(value)}
          </span>
          <span
            aria-hidden="true"
            className="bg-accent text-accent-foreground ease-spring absolute top-3.5 right-3.5 grid size-6 scale-0 place-items-center rounded-full transition-transform duration-280 group-has-checked/theme:scale-100"
          >
            <Check className="size-4" strokeWidth={3} />
          </span>
        </label>
      ))}
    </div>
  );
}
