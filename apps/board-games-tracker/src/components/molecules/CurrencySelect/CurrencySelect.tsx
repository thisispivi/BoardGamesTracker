"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type ReactNode, useState, useTransition } from "react";
import { toast } from "sonner";

import { Select } from "@/components/atoms/Select/Select";
import { setCurrencyAction } from "@/server/actions/preferences";
import { currencies, getCurrencySymbol, isCurrency } from "@/utils/currency";

/** Properties that initialize the account currency selector. */
type CurrencySelectProps = {
  initialCurrency: string;
};

/**
 * Immediately saves a supported ISO currency preference.
 *
 * @param root0 - Props.
 * @param root0.initialCurrency - Currency stored for the current user.
 * @returns The rendered currency select.
 */
export function CurrencySelect({
  initialCurrency,
}: CurrencySelectProps): ReactNode {
  const [currency, setCurrency] = useState(initialCurrency);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const t = useTranslations();

  /**
   * Saves a currency and refreshes the page, or returns to the saved one.
   *
   * @param value - ISO currency code selected by the user.
   */
  function changeCurrency(value: string): void {
    if (!isCurrency(value)) return;
    setCurrency(value);
    const formData = new FormData();
    formData.set("currency", value);
    startTransition(async () => {
      try {
        await setCurrencyAction(formData);
        router.refresh();
        toast.success(t("currency.updated"));
      } catch {
        setCurrency(currency);
        toast.error(t("settings.saveFailed"));
      }
    });
  }

  return (
    <div aria-busy={pending} className="min-w-0">
      <Select
        ariaLabel={t("settings.currency")}
        onValueChange={changeCurrency}
        options={currencies.map((value) => ({
          value,
          label: (
            <span>
              <strong className="text-primary inline-block min-w-9 font-bold">
                {getCurrencySymbol(value)}
              </strong>
              {value}
            </span>
          ),
        }))}
        value={currency}
      />
    </div>
  );
}
