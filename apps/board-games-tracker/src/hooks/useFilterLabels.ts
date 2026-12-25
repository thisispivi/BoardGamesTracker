import { useTranslations } from "next-intl";

import type { NumberRange } from "@/core";
import { useDurationFormatter } from "@/hooks/useDurationFormatter";
import {
  isFullRange,
  largestTable,
  playerRangeBounds,
  playtimeRangeBounds,
} from "@/utils/libraryFilters";

/** Writers for the two range filters. */
type FilterLabels = {
  players: (range: NumberRange) => string;
  playtime: (range: NumberRange) => string;
};

/**
 * Puts the player and playtime ranges into words for the active locale.
 *
 * @returns Writers used beside the controls and on the removable chips.
 */
export function useFilterLabels(): FilterLabels {
  const t = useTranslations("libraryFilters");
  const formatDuration = useDurationFormatter();

  return {
    players: (range) => {
      if (isFullRange(range, playerRangeBounds)) return t("anyPlayers");
      const isOpen = range.max >= playerRangeBounds.max;
      if (range.min >= largestTable) {
        return t("playersFrom", { count: largestTable });
      }
      if (range.min === range.max) return t("players", { count: range.min });
      return t("playersRange", {
        from: range.min,
        to: isOpen ? `${largestTable}+` : String(range.max),
      });
    },
    playtime: (range) => {
      if (isFullRange(range, playtimeRangeBounds)) return t("anyTime");
      if (range.min <= playtimeRangeBounds.min) {
        return t("timeUpTo", { time: formatDuration(range.max) });
      }
      if (range.max >= playtimeRangeBounds.max) {
        return t("timeOver", { time: formatDuration(range.min) });
      }
      return t("timeRange", {
        from: formatDuration(range.min),
        to: formatDuration(range.max),
      });
    },
  };
}
