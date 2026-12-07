import { type Currency, currencySchema } from "@/core";

/** Currencies exposed by the authoritative account settings contract. */
export const currencies = currencySchema.options;

const currencySymbols: Record<Currency, string> = {
  AUD: "A$",
  CAD: "CA$",
  CHF: "CHF",
  CNY: "¥",
  EUR: "€",
  GBP: "£",
  JPY: "¥",
  NOK: "kr",
  PLN: "zł",
  SEK: "kr",
  USD: "$",
};

/**
 * Narrows an arbitrary value to a currency the application supports.
 *
 * @param value - A currency code read from a form, cookie, or stored profile.
 * @returns Whether the value is one of the offered ISO 4217 codes.
 */
export function isCurrency(value: unknown): value is Currency {
  return currencies.some((currency) => currency === value);
}

/**
 * Returns the compact symbol shown beside a supported currency code.
 *
 * @param currency - ISO currency code used to format monetary values.
 * @returns The symbol for the currency; every supported currency has one.
 */
export function getCurrencySymbol(currency: Currency): string {
  return currencySymbols[currency];
}

/**
 * Builds the number-format options every money amount in the application uses.
 *
 * Server pages pass them to `getFormatter` and client components to
 * `useFormatter`, so an owner and a visitor to a shared library see the same
 * figure.
 *
 * @param currency - ISO 4217 code the amount is expressed in.
 * @param maximumFractionDigits - Cap on decimals; charts use 0 for round bounds.
 * @returns Options for `format.number`.
 */
export function moneyNumberFormat(
  currency: string,
  maximumFractionDigits = 2,
): { currency: string; maximumFractionDigits: number; style: "currency" } {
  return { style: "currency", currency, maximumFractionDigits };
}
