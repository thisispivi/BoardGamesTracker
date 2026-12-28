import messages from "@messages/en.json";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MailResetPasswordForm } from "@/components/organisms/MailResetPasswordForm/MailResetPasswordForm";

const { resetPassword } = vi.hoisted(() => ({ resetPassword: vi.fn() }));

vi.mock("@/client/authClient", () => ({ authClient: { resetPassword } }));

afterEach(() => {
  cleanup();
});

describe("MailResetPasswordForm", () => {
  it.each([
    [{ code: "INVALID_TOKEN", status: 400 }, messages.reset.expired],
    [{ status: 429 }, messages.auth.tooManyRequests],
    [{ status: 500 }, messages.settings.passwordFailed],
  ])("gives the reason a reset was refused: %o", async (error, reason) => {
    resetPassword.mockResolvedValue({ data: null, error });
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <MailResetPasswordForm token="token" />
      </NextIntlClientProvider>,
    );

    for (const label of [
      messages.reset.newPassword,
      messages.reset.confirmPassword,
    ]) {
      fireEvent.change(screen.getByLabelText(label), {
        target: { value: "another-password-long" },
      });
    }
    fireEvent.click(
      screen.getByRole("button", { name: messages.reset.submit }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(reason);
  });
});
