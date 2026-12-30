"use client";

import { LogOut, Trash2, UserRoundX } from "lucide-react";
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
import { Tile } from "@/components/atoms/Tile/Tile";
import { ConfirmDialog } from "@/components/molecules/ConfirmDialog/ConfirmDialog";
import { LabeledField } from "@/components/molecules/LabeledField/LabeledField";
import { SettingRow } from "@/components/molecules/SettingRow/SettingRow";
import { passwordLengthRange } from "@/core";
import { authErrorKey } from "@/utils/authErrorKey";

/** Sign-in address and whether the server can send email. */
type AccountSettingsCardProps = {
  email: string;
  mailEnabled: boolean;
};

/**
 * Lets an account owner update credentials or permanently delete the account.
 */
export function AccountSettingsCard({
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
      try {
        const { error } = await authClient.changeEmail({
          newEmail: emailValue,
          callbackURL: "/profile",
        });
        if (error) {
          toast.error(t(authErrorKey(error, "settings.emailFailed")));
          return;
        }
        setEmailValue(email);
        toast.success(t("settings.emailConfirmationSent"));
      } catch {
        toast.error(t("auth.unreachable"));
      }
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
      try {
        const { error } = await authClient.changePassword({
          currentPassword,
          newPassword,
          revokeOtherSessions: true,
        });
        if (error) {
          toast.error(t(authErrorKey(error, "settings.passwordFailed")));
          return;
        }
        form.reset();
        toast.success(t("settings.passwordUpdated"));
      } catch {
        toast.error(t("auth.unreachable"));
      }
    });
  }

  function signOutOtherDevices(): void {
    startTransition(async () => {
      try {
        const { error } = await authClient.revokeOtherSessions();
        if (error) {
          toast.error(t("settings.otherDevicesFailed"));
          return;
        }
        toast.success(t("settings.otherDevicesDone"));
      } catch {
        toast.error(t("auth.unreachable"));
      }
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
    try {
      const { error } = await authClient.deleteUser({
        password,
        ...(mailEnabled ? { callbackURL: "/login" } : {}),
      });
      if (error) {
        toast.error(t(authErrorKey(error, "settings.deleteFailed")));
        return;
      }
      if (mailEnabled) {
        toast.success(t("settings.deleteConfirmationSent"));
        return;
      }
      router.push("/login");
      router.refresh();
    } catch {
      toast.error(t("auth.unreachable"));
    }
  }

  return (
    <div aria-busy={isPending} className="grid min-w-0 gap-3">
      <Tile
        description={t(
          mailEnabled ? "settings.emailBody" : "settings.emailNeedsMail",
        )}
        title={t("settings.email")}
      >
        <form
          className="flex flex-col gap-2.5 md:flex-row"
          onSubmit={changeEmail}
        >
          <input
            aria-label={t("settings.email")}
            autoComplete="email"
            className="field-input min-w-0 md:flex-1"
            onChange={(event) => setEmailValue(event.target.value)}
            readOnly={!mailEnabled}
            required
            type="email"
            value={emailValue}
          />
          {mailEnabled ? (
            <Button
              disabled={emailValue === email}
              pending={isPending}
              type="submit"
              variant="secondary"
            >
              {t("settings.saveEmail")}
            </Button>
          ) : null}
        </form>
      </Tile>

      <Tile
        description={t("settings.passwordBody")}
        title={t("settings.password")}
      >
        <form onSubmit={changePassword}>
          <div className="mb-3.5 grid gap-3 md:grid-cols-2">
            <LabeledField label={t("settings.currentPassword")}>
              <input
                autoComplete="current-password"
                className="field-input"
                name="currentPassword"
                required
                type="password"
              />
            </LabeledField>
            <LabeledField label={t("settings.newPassword")}>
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
          </div>
          <Button
            className="max-md:w-full"
            pending={isPending}
            type="submit"
            variant="secondary"
          >
            {t("settings.savePassword")}
          </Button>
        </form>
      </Tile>

      <Tile>
        <SettingRow
          description={t("settings.otherDevicesBody")}
          icon={LogOut}
          title={t("settings.otherDevices")}
        >
          <Button
            onClick={signOutOtherDevices}
            pending={isPending}
            type="button"
            variant="secondary"
          >
            {t("settings.otherDevicesAction")}
          </Button>
        </SettingRow>
      </Tile>

      <Tile>
        <SettingRow
          description={t("settings.deleteAccountSummary")}
          icon={UserRoundX}
          title={t("settings.deleteAccount")}
        >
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
              <Button type="button" variant="danger">
                <Trash2 aria-hidden="true" />
                {t("settings.deleteAccount")}
              </Button>
            }
          />
        </SettingRow>
      </Tile>
    </div>
  );
}
