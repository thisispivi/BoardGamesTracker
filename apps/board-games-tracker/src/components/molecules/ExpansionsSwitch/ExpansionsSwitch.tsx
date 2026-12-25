"use client";

import { Puzzle } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useState, useTransition } from "react";
import { toast } from "sonner";

import { Switch } from "@/components/atoms/Switch/Switch";
import { setExpansionsOpenAction } from "@/server/actions/preferences";

/** Saved choice of the account. */
type ExpansionsSwitchProps = {
  initialOpen: boolean;
};

/**
 * Decides whether expansion lists start open on the collection.
 */
export function ExpansionsSwitch({
  initialOpen,
}: ExpansionsSwitchProps): ReactNode {
  const t = useTranslations("settings");
  const [isOpen, setIsOpen] = useState(initialOpen);
  const [pending, startTransition] = useTransition();

  /**
   * Shows the new position at once and puts it back when saving fails.
   *
   * @param next - Position picked by the user.
   */
  function save(next: boolean): void {
    setIsOpen(next);
    startTransition(async () => {
      try {
        await setExpansionsOpenAction(next);
      } catch {
        setIsOpen(!next);
        toast.error(t("saveFailed"));
      }
    });
  }

  return (
    <Switch
      checked={isOpen}
      description={t("expansionsOpenBody")}
      disabled={pending}
      icon={Puzzle}
      label={t("expansionsOpen")}
      onCheckedChange={save}
    />
  );
}
