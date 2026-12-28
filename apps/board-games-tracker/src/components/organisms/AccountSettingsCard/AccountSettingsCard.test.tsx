import messages from "@messages/en.json";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AccountSettingsCard } from "@/components/organisms/AccountSettingsCard/AccountSettingsCard";

const { changeEmail, changePassword, deleteUser, toastError } = vi.hoisted(
  () => ({
    changeEmail: vi.fn(),
    changePassword: vi.fn(),
    deleteUser: vi.fn(),
    toastError: vi.fn(),
  }),
);

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/client/authClient", () => ({
  authClient: {
    changeEmail,
    changePassword,
    deleteUser,
  },
}));
vi.mock("sonner", () => ({ toast: { error: toastError, success: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

/**
 * Renders the account card for an address on a server with or without mail.
 *
 * @param mailEnabled - Whether the server can send verification email.
 */
function renderCard(mailEnabled: boolean): void {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <AccountSettingsCard
        email="owner@example.com"
        mailEnabled={mailEnabled}
      />
    </NextIntlClientProvider>,
  );
}

/**
 * Fills in and submits the password form.
 */
function submitPassword(): void {
  fireEvent.change(screen.getByLabelText("Current password"), {
    target: { value: "current-password-long" },
  });
  fireEvent.change(screen.getByLabelText(messages.settings.newPassword), {
    target: { value: "another-password-long" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Change password" }));
}

describe("AccountSettingsCard", () => {
  it("offers an email change when the address can be verified", () => {
    renderCard(true);

    expect(screen.getByRole("textbox", { name: "Email" })).not.toHaveAttribute(
      "readonly",
    );
    expect(
      screen.getByRole("button", { name: "Save email" }),
    ).toBeInTheDocument();
  });

  it("locks the address when no verification email can be sent", () => {
    renderCard(false);

    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute(
      "readonly",
    );
    expect(
      screen.queryByRole("button", { name: "Save email" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(messages.settings.emailNeedsMail),
    ).toBeInTheDocument();
  });

  it.each([
    [{ status: 429 }, messages.auth.tooManyRequests],
    [
      { code: "INVALID_PASSWORD", status: 400 },
      messages.settings.wrongPassword,
    ],
    [{ status: 500 }, messages.settings.passwordFailed],
  ])("gives the reason a password change failed: %o", async (error, reason) => {
    changePassword.mockResolvedValue({ data: null, error });
    renderCard(true);
    submitPassword();

    await waitFor(() => expect(toastError).toHaveBeenCalledWith(reason));
  });
});
