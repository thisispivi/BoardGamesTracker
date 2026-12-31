"use client";

import * as Popover from "@radix-ui/react-popover";
import { EllipsisVertical, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useRef, useState } from "react";

import { IconButton } from "@/components/atoms/IconButton/IconButton";
import { EditGameDialog } from "@/components/organisms/EditGameDialog/EditGameDialog";
import type { LibraryGame } from "@/core";
import { getBggGameUrl } from "@/utils/bggGameUrl";
import { cn } from "@/utils/cn";

/** Shared look of one row inside the menu. */
const menuItemClass =
  "flex min-h-10.5 w-full items-center gap-2.75 rounded-md px-2.75 text-left font-semibold transition-colors hover:bg-[color-mix(in_srgb,var(--primary)_13%,var(--popover))] [&_svg]:size-4.75 [&_svg]:shrink-0 [&_svg]:text-primary";

/** Game, currency, and removal handler used by the per-card menu. */
type GameActionsMenuProps = {
  currency: string;
  game: LibraryGame;
  onRemove: () => void;
};

/**
 * Menu offering the edit, BoardGameGeek, and removal actions of a game.
 *
 * The menu closes before the editor opens, so focus moves from the trigger into
 * the dialog instead of into a control that is about to unmount.
 */
export function GameActionsMenu({
  currency,
  game,
  onRemove,
}: GameActionsMenuProps): ReactNode {
  const t = useTranslations("game");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const label = t("moreActions", { name: game.name });

  return (
    <>
      <Popover.Root onOpenChange={setIsMenuOpen} open={isMenuOpen}>
        <Popover.Trigger asChild ref={triggerRef}>
          <IconButton hint={t("more")} label={label}>
            <EllipsisVertical aria-hidden="true" />
          </IconButton>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="end"
            aria-label={label}
            className="float-content bg-popover shadow-float z-70 grid w-60 gap-0.5 rounded-xl p-1.5 focus:outline-none"
            collisionPadding={12}
            sideOffset={6}
          >
            <button
              className={menuItemClass}
              onClick={() => {
                setIsMenuOpen(false);
                setIsEditOpen(true);
              }}
              type="button"
            >
              <Pencil aria-hidden="true" />
              {t("edit")}
            </button>
            <a
              className={menuItemClass}
              href={getBggGameUrl(game.bggId)}
              onClick={() => setIsMenuOpen(false)}
              rel="noopener noreferrer"
              target="_blank"
            >
              <ExternalLink aria-hidden="true" />
              {t("openBgg")}
            </a>
            <button
              className={cn(menuItemClass, "text-danger [&_svg]:text-danger")}
              onClick={() => {
                setIsMenuOpen(false);
                onRemove();
              }}
              type="button"
            >
              <Trash2 aria-hidden="true" />
              {t("remove")}
            </button>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <EditGameDialog
        currency={currency}
        game={game}
        onOpenChange={setIsEditOpen}
        open={isEditOpen}
        returnFocusRef={triggerRef}
      />
    </>
  );
}
