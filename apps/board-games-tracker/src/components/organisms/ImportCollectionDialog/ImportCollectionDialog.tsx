"use client";

import { FileUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

import { AppSpinner } from "@/components/atoms/AppSpinner/AppSpinner";
import { Button } from "@/components/atoms/Button/Button";
import { LabeledField } from "@/components/molecules/LabeledField/LabeledField";
import { Modal, ModalFooter } from "@/components/molecules/Modal/Modal";
import { useActionFeedback } from "@/hooks/useActionFeedback";
import { useFormAction } from "@/hooks/useFormAction";
import { importBggCsvAction } from "@/server/actions/collection";

/**
 * Dialog for securely importing an official BoardGameGeek CSV export.
 *
 * @returns The rendered import collection dialog.
 */
export function ImportCollectionDialog(): ReactNode {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const [state, submit, importing] = useFormAction(importBggCsvAction);
  const router = useRouter();

  useActionFeedback(state, () => {
    router.refresh();
    setOpen(false);
  });

  return (
    <Modal
      description={t("import.body")}
      onOpenChange={setOpen}
      open={open}
      title={t("import.title")}
      trigger={
        <Button type="button" variant="secondary">
          <FileUp aria-hidden="true" />
          {t("import.button")}
        </Button>
      }
    >
      <form className="space-y-4" onSubmit={submit}>
        <LabeledField label={t("import.file")}>
          <input
            accept=".csv,text/csv"
            className="bg-muted file:bg-primary file:text-primary-foreground block w-full min-w-0 rounded-lg p-2 file:mr-3 file:rounded-md file:border-0 file:px-4 file:py-2 file:font-semibold"
            name="collection"
            required
            type="file"
          />
        </LabeledField>
        <p className="text-muted-foreground text-[0.8125rem]">
          {t("import.limit")}
        </p>
        <ModalFooter>
          <Button disabled={importing} type="submit">
            {importing ? (
              <AppSpinner className="size-4.5" label={t("common.loading")} />
            ) : (
              <FileUp aria-hidden="true" />
            )}
            {importing ? t("import.pending") : t("import.submit")}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
