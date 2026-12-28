import { describe, expect, it } from "vitest";

import {
  currencies,
  getCurrencySymbol,
  isCurrency,
  moneyNumberFormat,
} from "@/utils/currency";

describe("supported currencies", () => {
  it.each(currencies)("accepts %s and has a symbol for it", (currency) => {
    expect(isCurrency(currency)).toBe(true);
    expect(getCurrencySymbol(currency)).not.toBe("");
  });

  it.each(["XXX", "eur", "", null])("refuses %s", (value) => {
    expect(isCurrency(value)).toBe(false);
  });
});

describe("moneyNumberFormat", () => {
  it("keeps up to two decimals even for currencies without minor units", () => {
    const format = new Intl.NumberFormat("en", moneyNumberFormat("JPY"));

    expect(format.format(1234.5)).toBe("¥1,234.5");
  });

  it("rounds to whole units when asked for no decimals", () => {
    const format = new Intl.NumberFormat("en", moneyNumberFormat("EUR", 0));

    expect(format.format(49.99)).toBe("€50");
  });
});
