"use client";

import type { Locale } from "next-intl";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Flag } from "@/components/atoms/Flag/Flag";
import { Select } from "@/components/atoms/Select/Select";
import { localeSchema } from "@/core";
import { localeLabels } from "@/i18n/config";

/** Current language and the caller's preference update handler. */
type LocalePickerProps = {
  locale: Locale;
  onValueChange: (value: string) => void;
};

/**
 * Renders the same flagged language dropdown for account and demo preferences.
 *
 * @param root0 - Current language and preference callback.
 * @param root0.locale - Selected supported language.
 * @param root0.onValueChange - Handler that persists or locally applies the selection.
 * @returns The shared accessible language dropdown.
 */
export function LocalePicker({
  locale,
  onValueChange,
}: LocalePickerProps): ReactNode {
  const t = useTranslations();
  return (
    <Select
      ariaLabel={t("locale.language")}
      onValueChange={onValueChange}
      options={localeSchema.options.map((option) => ({
        value: option,
        label: (
          <span className="flex items-center gap-2.5">
            <Flag className="size-5" country={localeLabels[option].country} />
            <span>{localeLabels[option].label}</span>
          </span>
        ),
      }))}
      value={locale}
    />
  );
}
