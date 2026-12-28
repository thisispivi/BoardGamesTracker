import messages from "@messages/en.json";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LocaleSelect } from "@/components/molecules/LocaleSelect/LocaleSelect";

const { toastError } = vi.hoisted(() => ({ toastError: vi.fn() }));
const refresh = vi.fn();
const setLocaleAction = vi.fn();

vi.mock("sonner", () => ({ toast: { error: toastError } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
}));

vi.mock("@/server/actions/preferences", () => ({
  setLocaleAction: (formData: FormData) => setLocaleAction(formData),
}));

/**
 * Renders the control inside the English message provider used by every suite.
 */
function renderControl(): void {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <LocaleSelect />
    </NextIntlClientProvider>,
  );
}

describe("LocaleSelect", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("marks the language in use", () => {
    renderControl();
    expect(screen.getByRole("radio", { name: "English" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Italiano" })).not.toBeChecked();
  });

  it("saves the language as soon as it is picked", async () => {
    const user = userEvent.setup();
    renderControl();

    await user.click(screen.getByRole("radio", { name: "Italiano" }));

    await waitFor(() => expect(setLocaleAction).toHaveBeenCalledTimes(1));
    expect(setLocaleAction.mock.calls[0]?.[0].get("locale")).toBe("it");
    expect(refresh).toHaveBeenCalled();
  });

  it("returns to the saved language when saving fails", async () => {
    setLocaleAction.mockRejectedValue(new Error("offline"));
    const user = userEvent.setup();
    renderControl();

    await user.click(screen.getByRole("radio", { name: "Italiano" }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(messages.settings.saveFailed),
    );
    expect(screen.getByRole("radio", { name: "English" })).toBeChecked();
    expect(refresh).not.toHaveBeenCalled();
  });
});
