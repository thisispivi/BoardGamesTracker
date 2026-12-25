import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import type { LibraryGame } from "@/core";
import {
  removeGameAction,
  restoreGameAction,
} from "@/server/actions/collection";

/** Whether a game is on its way out, and the call that removes it. */
type RemoveGame = {
  isRemoved: boolean;
  remove: () => void;
};

/**
 * Removes a game at once and offers to undo it from the message that follows.
 *
 * Undo puts back the exact entry the server removed, with its price, notes,
 * rating, and marks. The game shows again when removing it fails.
 *
 * @param game - Collection or wishlist entry to remove.
 * @returns The removal state and the function that starts it.
 */
export function useRemoveGame(game: LibraryGame): RemoveGame {
  const t = useTranslations("game");
  const [isRemoved, setIsRemoved] = useState(false);
  const [, startTransition] = useTransition();

  /**
   * Hides the game, removes it, and shows the message with its undo button.
   */
  function remove(): void {
    const formData = new FormData();
    formData.set("itemId", game.id);
    setIsRemoved(true);
    startTransition(async () => {
      try {
        const removed = await removeGameAction(formData);
        if (!removed) return;
        toast.success(t("removed", { name: game.name }), {
          action: {
            label: t("undo"),
            onClick: () => {
              setIsRemoved(false);
              startTransition(async () => {
                try {
                  await restoreGameAction(removed);
                } catch {
                  toast.error(t("saveFailed"));
                }
              });
            },
          },
          duration: 8_000,
        });
      } catch {
        setIsRemoved(false);
        toast.error(t("saveFailed"));
      }
    });
  }

  return { isRemoved, remove };
}
