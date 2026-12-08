"use client";

import { KeyRound, ShieldCheck, Trash2, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  type ReactNode,
  type SubmitEvent,
  useState,
  useTransition,
} from "react";
import { toast } from "sonner";

import { authClient } from "@/client/authClient";
import { Button } from "@/components/atoms/Button/Button";
import { ConfirmDialog } from "@/components/molecules/ConfirmDialog/ConfirmDialog";
import { passwordLengthRange } from "@/core";
import { cn } from "@/utils/cn";

/** Account preferences displayed and edited by the settings card. */
type AccountSettingsCardProps = {
  className?: string;
  email: string;
  mailEnabled: boolean;
};

/**
 * Lets an account owner update credentials or permanently delete the account.
 *
 * @param root0 - Props.
 * @param root0.className - Classes merged with the card, typically its grid placement.
 * @param root0.email - The account's current email address.
 * @param root0.mailEnabled - Whether sensitive account actions require email confirmation.
 * @returns The rendered account settings controls.
 */
export function AccountSettingsCard({
  className,
  email,
  mailEnabled,
}: AccountSettingsCardProps): ReactNode {
  const [emailValue, setEmailValue] = useState(email);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const t = useTranslations();

  /**
   * Submits an authenticated email-address change.
   *
   * @param event - The intercepted email form submission.
   */
  function changeEmail(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!mailEnabled) return;
    startTransition(async () => {
      const { error } = await authClient.changeEmail({
        newEmail: emailValue,
        callbackURL: "/settings",
      });
      if (error) {
        toast.error(t("settings.emailFailed"));
        return;
      }
      setEmailValue(email);
      toast.success(t("settings.emailConfirmationSent"));
    });
  }

  /**
   * Submits a password update after verifying the current password.
   *
   * @param event - The intercepted password form submission.
   */
  function changePassword(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const currentPassword = String(formData.get("currentPassword") ?? "");
    const newPassword = String(formData.get("newPassword") ?? "");
    startTransition(async () => {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });
      if (error) {
        toast.error(
          t(
            error.code === "PASSWORD_COMPROMISED"
              ? "auth.passwordCompromised"
              : "settings.passwordFailed",
          ),
        );
        return;
      }
      form.reset();
      toast.success(t("settings.passwordUpdated"));
    });
  }

  /**
   * Deletes the signed-in account after Better Auth verifies its password.
   *
   * @param formData - The confirmed account-deletion payload.
   * @returns A promise that resolves after the account deletion request finishes.
   */
  async function deleteAccount(formData: FormData): Promise<void> {
    const password = String(formData.get("password") ?? "");
    const { error } = await authClient.deleteUser({
      password,
      ...(mailEnabled ? { callbackURL: "/login" } : {}),
    });
    if (error) {
      toast.error(t("settings.deleteFailed"));
      return;
    }
    if (mailEnabled) {
      toast.success(t("settings.deleteConfirmationSent"));
      return;
    }
    router.push("/login");
    router.refresh();
  }

  return (
    <section
      aria-busy={isPending}
      className={cn(
        "bg-card shadow-soft rounded-xl border p-5 sm:p-8",
        className,
      )}
    >
      <div className="flex items-center gap-4">
        <span className="bg-primary/10 text-primary grid size-12 shrink-0 place-items-center rounded-lg">
          <ShieldCheck className="size-5" />
        </span>
        <div>
          <h2 className="font-display text-xl font-bold">
            {t("settings.credentials")}
          </h2>
          <p className="text-muted-foreground mt-1 text-sm leading-5">
            {t("settings.credentialsBody")}
          </p>
        </div>
      </div>
      <div className="mt-7 grid gap-4">
        <form className="rounded-lg border p-4 sm:p-5" onSubmit={changeEmail}>
          <h3 className="flex items-center gap-2 font-bold">
            {t("settings.email")}
          </h3>
          <p className="text-muted-foreground mt-1 text-sm leading-6">
            {mailEnabled
              ? t("settings.emailBody")
              : t("settings.emailNeedsMail")}
          </p>
          <label className="mt-4 block text-sm font-bold">
            <span className="mb-2 block">{t("settings.email")}</span>
            <input
              autoComplete="email"
              className="field-input"
              onChange={(event) => setEmailValue(event.target.value)}
              readOnly={!mailEnabled}
              required
              type="email"
              value={emailValue}
            />
          </label>
          {mailEnabled ? (
            <Button
              className="mt-4 w-full sm:w-fit"
              disabled={isPending || emailValue === email}
              size="sm"
              type="submit"
              variant="secondary"
            >
              {t("settings.saveEmail")}
            </Button>
          ) : null}
        </form>
        <form
          className="rounded-lg border p-4 sm:p-5"
          onSubmit={changePassword}
        >
          <h3 className="flex items-center gap-2 font-bold">
            <KeyRound className="size-4" />
            {t("settings.password")}
          </h3>
          <p className="text-muted-foreground mt-1 text-sm leading-6">
            {t("settings.passwordBody")}
          </p>
          <div className="mt-4 grid gap-4">
            <label className="block text-sm font-bold">
              <span className="mb-2 block">
                {t("settings.currentPassword")}
              </span>
              <input
                autoComplete="current-password"
                className="field-input"
                name="currentPassword"
                required
                type="password"
              />
            </label>
            <label className="block text-sm font-bold">
              <span className="mb-2 block">{t("settings.newPassword")}</span>
              <input
                autoComplete="new-password"
                className="field-input"
                maxLength={passwordLengthRange.max}
                minLength={passwordLengthRange.min}
                name="newPassword"
                required
                type="password"
              />
            </label>
          </div>
          <Button
            className="mt-4 w-full sm:w-fit"
            disabled={isPending}
            size="sm"
            type="submit"
            variant="secondary"
          >
            {t("settings.savePassword")}
          </Button>
        </form>
      </div>
      <div className="border-danger/30 mt-6 flex flex-col justify-between gap-4 rounded-lg border p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-start gap-3">
          <span className="bg-danger/10 text-danger grid size-10 shrink-0 place-items-center rounded-lg">
            <TriangleAlert className="size-4" />
          </span>
          <div>
            <h3 className="font-bold">{t("settings.deleteAccount")}</h3>
            <p className="text-muted-foreground mt-1 text-sm leading-6">
              {t("settings.deleteAccountSummary")}
            </p>
          </div>
        </div>
        <ConfirmDialog
          action={deleteAccount}
          cancelLabel={t("common.cancel")}
          confirmLabel={t("settings.deleteAccount")}
          description={t("settings.deleteAccountBody")}
          fields={{}}
          passwordLabel={t("settings.currentPassword")}
          passwordPlaceholder={t("settings.currentPassword")}
          title={t("settings.deleteAccountTitle")}
          trigger={
            <Button
              className="w-full shrink-0 sm:w-fit"
              size="sm"
              type="button"
              variant="danger"
            >
              <Trash2 className="size-4" />
              {t("settings.deleteAccount")}
            </Button>
          }
        />
      </div>
    </section>
  );
}
