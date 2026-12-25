"use client";

import { Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useState, useTransition } from "react";
import { toast } from "sonner";

import { buttonVariants } from "@/components/atoms/Button/Button";
import { IconButton } from "@/components/atoms/IconButton/IconButton";
import { PlayedIcon } from "@/components/atoms/PlayedIcon/PlayedIcon";
import type { LibraryGame } from "@/core";
import {
  toggleFavoriteAction,
  togglePlayedAction,
} from "@/server/actions/collection";
import { cn } from "@/utils/cn";

/** Game, the mark being toggled, and whether the control carries its name. */
type GameToggleProps = {
  game: LibraryGame;
  kind: "favorite" | "played";
  labelled?: boolean;
};

/**
 * Marks a game as a favorite or as played.
 *
 * The mark changes at once and goes back, with a message, if saving fails. A
 * new value from the server always wins over the local one.
 */
export function GameToggle({
  game,
  kind,
  labelled = false,
}: GameToggleProps): ReactNode {
  const t = useTranslations("game");
  const saved = kind === "favorite" ? game.favorite : game.hasPlayed;
  const [local, setLocal] = useState({ saved, shown: saved });
  const [, startTransition] = useTransition();
  if (local.saved !== saved) setLocal({ saved, shown: saved });
  const isOn = local.shown;

  /**
   * Shows the opposite mark immediately, then saves it.
   */
  function toggle(): void {
    const next = !isOn;
    const formData = new FormData();
    formData.set("itemId", game.id);
    formData.set(kind === "favorite" ? "favorite" : "hasPlayed", String(next));
    setLocal({ saved, shown: next });
    startTransition(async () => {
      try {
        await (kind === "favorite"
          ? toggleFavoriteAction(formData)
          : togglePlayedAction(formData));
      } catch {
        setLocal({ saved, shown: !next });
        toast.error(t("saveFailed"));
      }
    });
  }

  const icon =
    kind === "favorite" ? (
      <Heart
        aria-hidden="true"
        className={cn(isOn && "animate-hop fill-current")}
      />
    ) : (
      <PlayedIcon className={cn(isOn && "animate-hop")} filled={isOn} />
    );

  if (labelled) {
    return (
      <button
        aria-pressed={isOn}
        className={cn(
          buttonVariants({ variant: "side" }),
          "max-md:flex-1 max-md:px-2.5",
          isOn &&
            "bg-side-active text-side-active-foreground hover:bg-side-active [--tick:var(--side-active)]",
        )}
        onClick={toggle}
        type="button"
      >
        {icon}
        {t(kind)}
      </button>
    );
  }

  const hint =
    kind === "favorite"
      ? t(isOn ? "removeFavorite" : "addFavorite")
      : t(isOn ? "markUnplayed" : "markPlayed");
  return (
    <IconButton
      aria-pressed={isOn}
      className={cn(
        isOn && (kind === "favorite" ? "text-accent" : "text-primary"),
      )}
      label={hint}
      onClick={toggle}
    >
      {icon}
    </IconButton>
  );
}
