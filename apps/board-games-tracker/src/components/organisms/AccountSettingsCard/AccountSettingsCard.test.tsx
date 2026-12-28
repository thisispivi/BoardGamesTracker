import messages from "@messages/en.json";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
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

  it("keeps the typed values when the server cannot be reached", async () => {
    changeEmail.mockRejectedValue(new Error("offline"));
    changePassword.mockRejectedValue(new Error("offline"));
    renderCard(true);
    const email = screen.getByRole("textbox", { name: "Email" });
    fireEvent.change(email, { target: { value: "new@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Save email" }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(messages.auth.unreachable),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Change password" }),
      ).toBeEnabled(),
    );
    submitPassword();
    await waitFor(() => expect(toastError).toHaveBeenCalledTimes(2));

    expect(email).toHaveValue("new@example.com");
    expect(screen.getByLabelText("Current password")).toHaveValue(
      "current-password-long",
    );
  });

  it("keeps the page when a deletion cannot reach the server", async () => {
    deleteUser.mockRejectedValue(new Error("offline"));
    renderCard(false);
    fireEvent.click(screen.getByRole("button", { name: "Delete account" }));
    const dialog = within(await screen.findByRole("alertdialog"));
    fireEvent.change(dialog.getByLabelText("Current password"), {
      target: { value: "current-password-long" },
    });
    fireEvent.click(dialog.getByRole("button", { name: "Delete account" }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(messages.auth.unreachable),
    );
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });
});
