"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useActionState } from "react";

import { AppSpinner } from "@/components/atoms/AppSpinner/AppSpinner";
import { Button } from "@/components/atoms/Button/Button";
import { GiftedPriceField } from "@/components/molecules/GiftedPriceField/GiftedPriceField";
import { LabeledField } from "@/components/molecules/LabeledField/LabeledField";
import { Modal, ModalFooter } from "@/components/molecules/Modal/Modal";
import type { CollectionActionState, LibraryGame } from "@/core";
import { maxNotesLength, maxRating } from "@/core";
import { useActionFeedback } from "@/hooks/useActionFeedback";
import { updateCollectionItemAction } from "@/server/actions/collection";

const initialState: CollectionActionState = { success: false, message: "" };

/** Owned game, currency, and externally owned visibility of the editor. */
type EditGameDialogProps = {
  currency: string;
  game: LibraryGame;
  onOpenChange: (open: boolean) => void;
  open: boolean;
};

/**
 * Editor for the owner's price, rating, and notes on a game.
 *
 * Visibility belongs to the caller so the editor can be opened from a menu item
 * that unmounts itself, which a self-owned trigger could not survive.
 */
export function EditGameDialog({
  currency,
  game,
  onOpenChange,
  open,
}: EditGameDialogProps): ReactNode {
  const t = useTranslations();
  const [state, action, isPending] = useActionState(
    updateCollectionItemAction,
    initialState,
  );

  useActionFeedback(state, () => onOpenChange(false));

  return (
    <Modal
      onOpenChange={onOpenChange}
      open={open}
      title={t("edit.title", { name: game.name })}
    >
      <form action={action} className="space-y-4">
        <input name="itemId" type="hidden" value={game.id} />
        <GiftedPriceField
          companionField={
            <LabeledField label={t("edit.rating")}>
              <input
                className="field-input"
                defaultValue={game.personalRating ?? ""}
                max={maxRating}
                min={0}
                name="personalRating"
                step="0.1"
                type="number"
              />
            </LabeledField>
          }
          currency={currency}
          defaultGifted={game.gifted}
          defaultValue={game.moneySpent}
        />
        <LabeledField label={t("edit.notes")}>
          <textarea
            className="field-input h-auto min-h-28 py-3"
            defaultValue={game.notes}
            maxLength={maxNotesLength}
            name="notes"
            rows={4}
          />
        </LabeledField>
        <ModalFooter>
          <Button
            onClick={() => onOpenChange(false)}
            type="button"
            variant="secondary"
          >
            {t("common.cancel")}
          </Button>
          <Button disabled={isPending} type="submit">
            {isPending ? (
              <AppSpinner className="size-4.5" label={t("common.loading")} />
            ) : null}
            {t("edit.save")}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
