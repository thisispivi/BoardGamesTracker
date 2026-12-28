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

import { AuthForm } from "@/components/organisms/AuthForm/AuthForm";

const {
  requestPasswordReset,
  sendVerificationEmail,
  signInEmail,
  toastError,
  toastSuccess,
} = vi.hoisted(() => ({
  requestPasswordReset: vi.fn(),
  sendVerificationEmail: vi.fn(),
  signInEmail: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock("@/client/authClient", () => ({
  authClient: {
    requestPasswordReset,
    sendVerificationEmail,
    signIn: { email: signInEmail },
    signUp: { email: vi.fn() },
  },
}));
vi.mock("sonner", () => ({
  toast: { error: toastError, success: toastSuccess },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

/**
 * Renders the sign-in form with mail delivery configured.
 */
function renderSignIn(): void {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <AuthForm
        allowSignUp={false}
        bootstrapRequired={false}
        initialMode="login"
        mailEnabled
      />
    </NextIntlClientProvider>,
  );
}

/**
 * Fills in and submits the sign-in form.
 */
function submitSignIn(): void {
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "alex@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "correct horse battery staple" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

const refused = { data: null, error: { status: 429 } };

describe("AuthForm", () => {
  it("never shows a refused reset request as sent", async () => {
    requestPasswordReset.mockResolvedValue(refused);
    renderSignIn();

    fireEvent.click(
      screen.getByRole("button", { name: "Forgot your password?" }),
    );
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "alex@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      messages.auth.tooManyRequests,
    );
    expect(
      screen.queryByRole("heading", { name: "Check your inbox" }),
    ).not.toBeInTheDocument();
  });

  it("never shows a refused verification email as sent", async () => {
    signInEmail.mockResolvedValue({
      data: null,
      error: { code: "EMAIL_NOT_VERIFIED", status: 403 },
    });
    sendVerificationEmail.mockResolvedValue(refused);
    renderSignIn();
    submitSignIn();

    fireEvent.click(
      await screen.findByRole("button", {
        name: messages.auth.resendVerification,
      }),
    );

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(messages.auth.tooManyRequests),
    );
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it("asks to wait when sign-in is refused for too many requests", async () => {
    signInEmail.mockResolvedValue(refused);
    renderSignIn();
    submitSignIn();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      messages.auth.tooManyRequests,
    );
  });

  it("offers an enumeration-safe SMTP password-recovery flow", async () => {
    requestPasswordReset.mockResolvedValue({ data: { status: true } });
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AuthForm
          allowSignUp={false}
          bootstrapRequired={false}
          initialMode="login"
          mailEnabled
        />
      </NextIntlClientProvider>,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Forgot your password?" }),
    );
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "alex@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    await waitFor(() =>
      expect(requestPasswordReset).toHaveBeenCalledWith({
        email: "alex@example.com",
        redirectTo: "/reset-password",
      }),
    );
    expect(
      await screen.findByRole("heading", { name: "Check your inbox" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/If an account exists/)).toBeInTheDocument();
  });

  it("reports an unreachable server and re-enables the form", async () => {
    signInEmail.mockRejectedValue(new Error("network down"));
    renderSignIn();

    submitSignIn();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The server could not be reached. Check your connection and try again.",
    );
    expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
  });

  it("keeps a failed sign-in linked to its fields until the next try", async () => {
    signInEmail.mockResolvedValueOnce({
      data: null,
      error: { code: "INVALID_EMAIL_OR_PASSWORD", status: 401 },
    });
    renderSignIn();
    submitSignIn();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(messages.auth.invalidCredentials);
    for (const label of ["Email", "Password"]) {
      expect(screen.getByLabelText(label)).toBeInvalid();
      expect(screen.getByLabelText(label)).toHaveAccessibleDescription(
        messages.auth.invalidCredentials,
      );
    }

    signInEmail.mockReturnValueOnce(new Promise(() => undefined));
    submitSignIn();
    await waitFor(() =>
      expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
    );
  });
});
