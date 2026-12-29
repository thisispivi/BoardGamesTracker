"use client";

import { ShoppingBag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

import { AppSpinner } from "@/components/atoms/AppSpinner/AppSpinner";
import { Button } from "@/components/atoms/Button/Button";
import { GiftedPriceField } from "@/components/molecules/GiftedPriceField/GiftedPriceField";
import { Modal, ModalFooter } from "@/components/molecules/Modal/Modal";
import type { LibraryGame } from "@/core";
import { useActionFeedback } from "@/hooks/useActionFeedback";
import { useFormAction } from "@/hooks/useFormAction";
import { moveWishlistToCollectionAction } from "@/server/actions/collection";

/** Wishlist game, currency, and the control that opens the dialog. */
type PurchaseDialogProps = {
  currency: string;
  game: LibraryGame;
  trigger: ReactNode;
};

/**
 * Moves one wishlist game into the collection, asking what it cost.
 */
export function PurchaseDialog({
  currency,
  game,
  trigger,
}: PurchaseDialogProps): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const [state, submit, isPending] = useFormAction(
    moveWishlistToCollectionAction,
  );
  const router = useRouter();
  const t = useTranslations();

  useActionFeedback(state, () => {
    router.refresh();
    setIsOpen(false);
  });

  return (
    <Modal
      description={t("wishlist.purchaseBody")}
      onOpenChange={setIsOpen}
      open={isOpen}
      title={t("wishlist.purchaseTitle", { name: game.name })}
      trigger={trigger}
    >
      <form onSubmit={submit}>
        <input name="itemId" type="hidden" value={game.id} />
        <GiftedPriceField currency={currency} />
        <ModalFooter>
          <Button
            onClick={() => setIsOpen(false)}
            type="button"
            variant="secondary"
          >
            {t("common.cancel")}
          </Button>
          <Button disabled={isPending} type="submit">
            {isPending ? (
              <AppSpinner className="size-4.5" label={t("common.loading")} />
            ) : (
              <ShoppingBag aria-hidden="true" />
            )}
            {t("wishlist.move")}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
