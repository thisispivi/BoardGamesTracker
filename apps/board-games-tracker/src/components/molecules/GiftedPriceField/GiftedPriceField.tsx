"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

import { Switch } from "@/components/atoms/Switch/Switch";
import { LabeledField } from "@/components/molecules/LabeledField/LabeledField";
import { maxMoneySpent } from "@/core";

/** Currency, starting values, and an optional field shown beside the price. */
type GiftedPriceFieldProps = {
  companionField?: ReactNode;
  currency: string;
  defaultGifted?: boolean;
  defaultValue?: number;
};

/**
 * Coupled gifted and price controls that always submit a consistent value pair.
 */
export function GiftedPriceField({
  companionField,
  currency,
  defaultGifted = false,
  defaultValue = 0,
}: GiftedPriceFieldProps): ReactNode {
  const [isGifted, setIsGifted] = useState(defaultGifted);
  const [price, setPrice] = useState(String(defaultValue));
  const t = useTranslations();

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 items-end gap-3">
        <LabeledField label={t("edit.money", { currency })}>
          <input
            className="field-input disabled:opacity-55"
            disabled={isGifted}
            max={maxMoneySpent}
            min={0}
            name="moneySpent"
            onChange={(event) => setPrice(event.target.value)}
            required
            step="0.01"
            type="number"
            value={isGifted ? "0" : price}
          />
        </LabeledField>
        {companionField}
      </div>
      {isGifted ? <input name="moneySpent" type="hidden" value="0" /> : null}
      <Switch
        checked={isGifted}
        description={t("game.giftedHelp")}
        label={t("game.giftedLong")}
        name="gifted"
        onCheckedChange={setIsGifted}
      />
    </div>
  );
}
