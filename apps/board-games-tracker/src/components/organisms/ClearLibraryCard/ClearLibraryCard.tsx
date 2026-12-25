"use client";

import { BookOpen, ShoppingBag, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type ReactNode, useActionState, useState } from "react";

import { AppSpinner } from "@/components/atoms/AppSpinner/AppSpinner";
import { Button } from "@/components/atoms/Button/Button";
import { LabeledField } from "@/components/molecules/LabeledField/LabeledField";
import { Modal, ModalFooter } from "@/components/molecules/Modal/Modal";
import { SettingRow } from "@/components/molecules/SettingRow/SettingRow";
import type { CollectionActionState } from "@/core";
import { clearCollectionConfirmation } from "@/core";
import { useActionFeedback } from "@/hooks/useActionFeedback";
import { clearLibraryAction } from "@/server/actions/collection";

const initialState: CollectionActionState = { success: false, message: "" };

/** Library section targeted by the destructive clear operation. */
type ClearLibraryCardProps = {
  library: "collection" | "wishlist";
};

/**
 * Destructive settings card for clearing one of the signed-in user's libraries.
 */
export function ClearLibraryCard({
  library,
}: ClearLibraryCardProps): ReactNode {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [state, action, clearing] = useActionState(
    clearLibraryAction,
    initialState,
  );
  const router = useRouter();
  const isWishlist = library === "wishlist";

  useActionFeedback(state, () => {
    router.refresh();
    setOpen(false);
    setConfirmation("");
  });

  return (
    <SettingRow
      description={t(isWishlist ? "clear.wishlistBody" : "clear.body")}
      icon={isWishlist ? ShoppingBag : BookOpen}
      title={t(isWishlist ? "navigation.wishlist" : "navigation.collection")}
    >
      <Modal
        description={t("clear.warning", {
          confirmation: clearCollectionConfirmation,
        })}
        onOpenChange={setOpen}
        open={open}
        title={t(isWishlist ? "clear.wishlistModalTitle" : "clear.modalTitle")}
        trigger={
          <Button type="button" variant="danger">
            <Trash2 aria-hidden="true" />
            {t(isWishlist ? "clear.wishlistTitle" : "clear.title")}
          </Button>
        }
      >
        <form action={action} className="space-y-4">
          <input name="library" type="hidden" value={library} />
          <LabeledField label={t("clear.confirmation")}>
            <input
              autoComplete="off"
              className="field-input"
              name="confirmation"
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder={clearCollectionConfirmation}
              required
              spellCheck={false}
              value={confirmation}
            />
          </LabeledField>
          <ModalFooter>
            <Button
              onClick={() => setOpen(false)}
              type="button"
              variant="secondary"
            >
              {t("common.cancel")}
            </Button>
            <Button
              disabled={
                clearing || confirmation !== clearCollectionConfirmation
              }
              type="submit"
              variant="danger"
            >
              {clearing ? (
                <AppSpinner className="size-4.5" label={t("common.loading")} />
              ) : (
                <Trash2 aria-hidden="true" />
              )}
              {clearing ? t("clear.deleting") : t("clear.deleteAll")}
            </Button>
          </ModalFooter>
        </form>
      </Modal>
    </SettingRow>
  );
}
