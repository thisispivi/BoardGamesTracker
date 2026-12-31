import { useTranslations } from "next-intl";
import { type RefObject, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import type { LibraryGame } from "@/core";
import {
  removeGameAction,
  restoreGameAction,
} from "@/server/actions/collection";

/** Element showing the game, whether it is on its way out, and the call that removes it. */
type RemoveGame<TElement extends HTMLElement> = {
  entryRef: RefObject<TElement | null>;
  isRemoved: boolean;
  remove: () => void;
};

/**
 * Moves the focus off an entry that is about to disappear.
 *
 * It goes to the next entry, the previous one, or the card around an only
 * expansion. The page content takes it when nothing else is left.
 *
 * @param entry - Element showing the removed game.
 */
function focusNeighbor(entry: HTMLElement | null): void {
  let next = entry?.nextElementSibling;
  while (next?.matches("[inert]")) next = next.nextElementSibling;
  let previous = entry?.previousElementSibling;
  while (previous?.matches("[inert]")) {
    previous = previous.previousElementSibling;
  }
  const neighbor = next ?? previous ?? entry?.parentElement?.closest("article");
  const target =
    neighbor?.querySelector<HTMLElement>("a, button") ??
    document.getElementById("content");
  target?.focus();
}

/**
 * Removes a game at once and offers to undo it from the message that follows.
 *
 * Undo puts back the exact entry the server removed, with its price, notes,
 * rating, and marks. The game shows again when removing it fails.
 *
 * @param game - Collection or wishlist entry to remove.
 * @returns The entry to attach, the removal state, and the function that starts it.
 */
export function useRemoveGame<TElement extends HTMLElement = HTMLElement>(
  game: LibraryGame,
): RemoveGame<TElement> {
  const t = useTranslations("game");
  const entryRef = useRef<TElement>(null);
  const [isRemoved, setIsRemoved] = useState(false);
  const [, startTransition] = useTransition();

  /**
   * Hides the game, removes it, and shows the message with its undo button.
   */
  function remove(): void {
    const formData = new FormData();
    formData.set("itemId", game.id);
    setIsRemoved(true);
    focusNeighbor(entryRef.current);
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

  return { entryRef, isRemoved, remove };
}
