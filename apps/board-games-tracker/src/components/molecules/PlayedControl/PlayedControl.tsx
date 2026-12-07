"use client";

import { CircleCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Tooltip } from "@/components/atoms/Tooltip/Tooltip";
import type { CollectionGame } from "@/core";
import { togglePlayedAction } from "@/server/actions/collection";
import { cn } from "@/utils/cn";

/** Game record used by the played-status control. */
type PlayedControlProps = { game: CollectionGame };

/**
 * Marks an owned game as played or not played from its card.
 *
 * @param root0 - Props.
 * @param root0.game - Owned game whose private played status may change.
 * @returns An accessible played-status toggle.
 */
export function PlayedControl({ game }: PlayedControlProps): ReactNode {
  const t = useTranslations();
  const label = game.hasPlayed ? t("game.markUnplayed") : t("game.markPlayed");

  return (
    <form action={togglePlayedAction}>
      <input name="itemId" type="hidden" value={game.id} />
      <input name="hasPlayed" type="hidden" value={String(!game.hasPlayed)} />
      <Tooltip content={label}>
        <button
          aria-label={label}
          aria-pressed={game.hasPlayed}
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-full transition",
            game.hasPlayed
              ? "text-primary hover:bg-primary/10"
              : "text-muted-foreground hover:bg-muted hover:text-primary",
          )}
          type="submit"
        >
          <CircleCheck aria-hidden="true" className="size-4" />
        </button>
      </Tooltip>
    </form>
  );
}
