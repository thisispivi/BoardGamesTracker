"use client";

import type { Locale } from "next-intl";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Flag } from "@/components/atoms/Flag/Flag";
import { Segmented } from "@/components/atoms/Segmented/Segmented";
import { localeSchema } from "@/core";
import { localeLabels } from "@/i18n/config";

/** Current language and the caller's preference update handler. */
type LocalePickerProps = {
  locale: Locale;
  onValueChange: (value: Locale) => void;
  tone?: "card" | "side";
};

/**
 * Picks the language, with the same control for accounts and the demo.
 */
export function LocalePicker({
  locale,
  onValueChange,
  tone = "card",
}: LocalePickerProps): ReactNode {
  const t = useTranslations("locale");
  return (
    <Segmented
      label={t("language")}
      onValueChange={onValueChange}
      options={localeSchema.options.map((option) => ({
        icon: (
          <Flag className="size-5" country={localeLabels[option].country} />
        ),
        label: localeLabels[option].label,
        value: option,
      }))}
      tone={tone}
      value={locale}
    />
  );
}
