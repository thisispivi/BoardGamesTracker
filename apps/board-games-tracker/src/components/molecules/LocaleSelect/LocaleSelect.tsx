"use client";

import { useRouter } from "next/navigation";
import { type Locale, useLocale } from "next-intl";
import { type ReactNode, useState, useTransition } from "react";

import { LocalePicker } from "@/components/molecules/LocalePicker/LocalePicker";
import { setLocaleAction } from "@/server/actions/preferences";

/** Placement and surface of the language control. */
type LocaleSelectProps = {
  className?: string;
  tone?: "card" | "side";
};

/**
 * Saves the language as soon as it is picked and shows the page in it.
 */
export function LocaleSelect({
  className,
  tone = "card",
}: LocaleSelectProps): ReactNode {
  const [locale, setLocale] = useState(useLocale());
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  /**
   * Persists a supported locale and refreshes translated server content.
   *
   * @param value - Application locale selected by the user.
   */
  function changeLocale(value: Locale): void {
    setLocale(value);
    const formData = new FormData();
    formData.set("locale", value);
    startTransition(async () => {
      await setLocaleAction(formData);
      router.refresh();
    });
  }

  return (
    <div aria-busy={pending} className={className}>
      <LocalePicker locale={locale} onValueChange={changeLocale} tone={tone} />
    </div>
  );
}
