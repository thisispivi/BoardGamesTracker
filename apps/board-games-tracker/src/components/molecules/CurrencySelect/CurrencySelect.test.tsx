import messages from "@messages/en.json";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import { CurrencySelect } from "@/components/molecules/CurrencySelect/CurrencySelect";

const { setCurrencyAction, toastError } = vi.hoisted(() => ({
  setCurrencyAction: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/server/actions/preferences", () => ({ setCurrencyAction }));
vi.mock("sonner", () => ({ toast: { error: toastError, success: vi.fn() } }));

describe("CurrencySelect", () => {
  it("returns to the saved currency when saving fails", async () => {
    setCurrencyAction.mockRejectedValue(new Error("offline"));
    const user = userEvent.setup();
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <CurrencySelect initialCurrency="EUR" />
      </NextIntlClientProvider>,
    );

    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: /USD/ }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(messages.settings.saveFailed),
    );
    expect(screen.getByRole("combobox")).toHaveTextContent("EUR");
  });
});
