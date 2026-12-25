"use client";

import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, type SubmitEvent, useState } from "react";

import { authClient } from "@/client/authClient";
import { AppSpinner } from "@/components/atoms/AppSpinner/AppSpinner";
import { Button, buttonVariants } from "@/components/atoms/Button/Button";
import { LabeledField } from "@/components/molecules/LabeledField/LabeledField";
import { passwordLengthRange } from "@/core";
import { cn } from "@/utils/cn";

/** Tokenized properties for the SMTP password-reset form. */
type MailResetPasswordFormProps = {
  token: string;
};

/**
 * Completes a Better Auth password-reset request from an emailed link.
 *
 * @param root0 - Form properties.
 * @param root0.token - Single-use token supplied by Better Auth.
 * @returns The rendered new-password form or success state.
 */
export function MailResetPasswordForm({
  token,
}: MailResetPasswordFormProps): ReactNode {
  const t = useTranslations();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);

  /**
   * Submits matching new-password fields with the single-use reset token.
   *
   * @param event - Password form submission whose navigation is intercepted.
   * @returns A promise that resolves after the reset request finishes.
   */
  async function handleSubmit(
    event: SubmitEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("newPassword") ?? "");
    const confirmation = String(form.get("confirmation") ?? "");
    if (newPassword !== confirmation) {
      setError(t("reset.mismatch"));
      return;
    }

    setPending(true);
    let outcome;
    try {
      outcome = await authClient.resetPassword({ newPassword, token });
    } catch {
      setError(t("auth.unreachable"));
      return;
    } finally {
      setPending(false);
    }
    if (outcome.error) {
      setError(
        t(
          outcome.error.code === "PASSWORD_COMPROMISED"
            ? "auth.passwordCompromised"
            : "reset.expired",
        ),
      );
      return;
    }
    setSuccess(true);
  }

  if (success) {
    return (
      <div className="mt-6">
        <p className="font-semibold" role="status">
          {t("reset.done")}
        </p>
        <Link className={cn(buttonVariants(), "mt-5 w-full")} href="/login">
          {t("reset.backToLogin")}
        </Link>
      </div>
    );
  }

  return (
    <form
      className="mt-6 grid gap-4"
      onSubmit={(event) => void handleSubmit(event)}
    >
      <LabeledField label={t("reset.newPassword")}>
        <input
          autoComplete="new-password"
          className="field-input"
          maxLength={passwordLengthRange.max}
          minLength={passwordLengthRange.min}
          name="newPassword"
          required
          type="password"
        />
      </LabeledField>
      <LabeledField label={t("reset.confirmPassword")}>
        <input
          autoComplete="new-password"
          className="field-input"
          maxLength={passwordLengthRange.max}
          minLength={passwordLengthRange.min}
          name="confirmation"
          required
          type="password"
        />
      </LabeledField>
      <p className="text-muted-foreground">{t("auth.passwordHelp")}</p>
      {error ? (
        <p className="text-danger font-semibold" role="alert">
          {error}
        </p>
      ) : null}
      <Button className="w-full" disabled={pending} type="submit">
        {pending ? (
          <AppSpinner className="size-4.5" label={t("common.loading")} />
        ) : (
          <KeyRound aria-hidden="true" />
        )}
        {pending ? null : t("reset.submit")}
      </Button>
    </form>
  );
}
