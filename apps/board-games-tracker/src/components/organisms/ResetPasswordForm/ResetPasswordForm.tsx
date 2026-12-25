"use client";

import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, useActionState } from "react";

import { AppSpinner } from "@/components/atoms/AppSpinner/AppSpinner";
import { Button, buttonVariants } from "@/components/atoms/Button/Button";
import { LabeledField } from "@/components/molecules/LabeledField/LabeledField";
import type { CollectionActionState } from "@/core";
import { passwordLengthRange } from "@/core";
import { resetPasswordAction } from "@/server/actions/passwordReset";
import { cn } from "@/utils/cn";

const initialState: CollectionActionState = { success: false, message: "" };

/** Verified reset token submitted with the new password. */
type ResetPasswordFormProps = {
  token: string;
};

/**
 * New-password form for an administrator-issued reset link.
 *
 * @param root0 - Props.
 * @param root0.token - Password-reset token read from the route.
 * @returns The rendered reset password form.
 */
export function ResetPasswordForm({
  token,
}: ResetPasswordFormProps): ReactNode {
  const t = useTranslations();
  const [state, action, saving] = useActionState(
    resetPasswordAction,
    initialState,
  );

  if (state.success) {
    return (
      <div className="mt-6">
        <p className="font-semibold" role="status">
          {state.message}
        </p>
        <Link className={cn(buttonVariants(), "mt-5 w-full")} href="/login">
          {t("reset.backToLogin")}
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="mt-6 grid gap-4">
      <input name="token" type="hidden" value={token} />
      <LabeledField label={t("reset.newPassword")}>
        <input
          autoComplete="new-password"
          className="field-input"
          maxLength={passwordLengthRange.max}
          minLength={passwordLengthRange.min}
          name="password"
          required
          type="password"
        />
      </LabeledField>
      <p className="text-muted-foreground">{t("auth.passwordHelp")}</p>
      {state.message ? (
        <p className="text-danger font-semibold" role="alert">
          {state.message}
        </p>
      ) : null}
      <Button className="w-full" disabled={saving} type="submit">
        {saving ? (
          <AppSpinner className="size-4.5" label={t("common.loading")} />
        ) : (
          <KeyRound aria-hidden="true" />
        )}
        {saving ? null : t("reset.submit")}
      </Button>
    </form>
  );
}
