import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider, useTranslations } from "next-intl";
import { describe, expect, it } from "vitest";

import english from "./en.json";
import italian from "./it.json";

/**
 * Renders representative plural and duration messages for catalog tests.
 *
 * @param root0 - Values interpolated into the test messages.
 * @param root0.count - Quantity used by the pluralized collection message.
 * @param root0.minutes - Duration converted into hours and remaining minutes.
 * @returns The representative translated messages.
 */
function MessageProbe({ count, minutes }: { count: number; minutes: number }) {
  const t = useTranslations();
  return (
    <>
      <p>{t("collection.expansionCount", { count })}</p>
      <p>
        {t("common.duration", {
          hours: Math.floor(minutes / 60),
          minutes: minutes % 60,
        })}
      </p>
    </>
  );
}

describe("next-intl message rendering", () => {
  it("renders English ICU plurals and durations", () => {
    render(
      <NextIntlClientProvider locale="en" messages={english}>
        <MessageProbe count={2} minutes={90} />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText("2 expansions")).toBeInTheDocument();
    expect(screen.getByText("1h 30m")).toBeInTheDocument();
  });

  it("renders Italian ICU plurals and durations", () => {
    render(
      <NextIntlClientProvider locale="it" messages={italian}>
        <MessageProbe count={1} minutes={45} />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText("1 espansione")).toBeInTheDocument();
    expect(screen.getByText("45 min")).toBeInTheDocument();
  });
});
