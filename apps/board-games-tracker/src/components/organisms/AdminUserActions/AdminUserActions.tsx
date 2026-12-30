"use client";

import {
  Check,
  KeyRound,
  Shield,
  Trash2,
  UserRoundCheck,
  UserRoundX,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useState, useTransition } from "react";
import { toast } from "sonner";

import { AppSpinner } from "@/components/atoms/AppSpinner/AppSpinner";
import { IconButton } from "@/components/atoms/IconButton/IconButton";
import { ConfirmDialog } from "@/components/molecules/ConfirmDialog/ConfirmDialog";
import type { AdminUser } from "@/core";
import {
  createPasswordResetLinkAction,
  deleteUserAction,
  toggleUserBanAction,
  updateUserRoleAction,
} from "@/server/actions/admin";

/** Current administrator context and target user for management actions. */
type AdminUserActionsProps = {
  user: AdminUser;
  isSelf: boolean;
  onChanged: () => void;
};

/**
 * Guarded administrator controls for one user record.
 *
 * @param root0 - Props.
 * @param root0.user - Authenticated user displayed by the application shell.
 * @param root0.isSelf - Whether the managed account belongs to the current administrator.
 * @param root0.onChanged - Callback run after the account changed.
 * @returns The rendered admin user actions.
 */
export function AdminUserActions({
  user,
  isSelf,
  onChanged,
}: AdminUserActionsProps): ReactNode {
  const t = useTranslations();
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState<
    "ban" | "delete" | "role" | null
  >(null);
  const [issuing, startIssuing] = useTransition();
  const [changing, startChanging] = useTransition();

  /**
   * Runs one account change and reloads the list, or reports the failure.
   *
   * @param action - Server action that changes the account.
   * @param fields - Fields the action needs besides the account itself.
   */
  function changeUser(
    action: (formData: FormData) => Promise<void>,
    fields: Record<string, string>,
  ): void {
    const formData = new FormData();
    formData.set("userId", user.id);
    for (const [name, value] of Object.entries(fields)) {
      formData.set(name, value);
    }
    startChanging(async () => {
      try {
        await action(formData);
        onChanged();
      } catch {
        toast.error(t("admin.changeFailed"));
      }
    });
  }

  /**
   * Issues a reset link and puts it straight on the clipboard.
   *
   * The link is a credential, so it is never rendered: it goes to the clipboard
   * and nowhere else, which also keeps it off any shoulder-surfer's screen.
   */
  function copyResetLink(): void {
    const formData = new FormData();
    formData.set("userId", user.id);
    startIssuing(async () => {
      try {
        const link = await createPasswordResetLinkAction(formData);
        await navigator.clipboard.writeText(link);
        setCopied(true);
        toast.success(t("admin.resetCopied"));
        window.setTimeout(() => setCopied(false), 2_000);
      } catch {
        toast.error(t("admin.resetFailed"));
      }
    });
  }

  if (isSelf) {
    return <span className="text-muted-foreground">{t("admin.current")}</span>;
  }

  const roleLabel =
    user.role === "admin" ? t("admin.removeRole") : t("admin.makeAdmin");
  const banLabel = user.banned ? t("admin.restore") : t("admin.ban");

  return (
    <div className="-ml-2.5 flex lg:ml-0">
      <IconButton
        hint={t("admin.resetPasswordHint")}
        label={t("admin.resetPassword")}
        onClick={copyResetLink}
        pending={issuing}
      >
        {issuing ? (
          <AppSpinner className="size-4.5" label={t("common.loading")} />
        ) : copied ? (
          <Check aria-hidden="true" />
        ) : (
          <KeyRound aria-hidden="true" />
        )}
      </IconButton>
      <IconButton
        label={roleLabel}
        onClick={() => setConfirming("role")}
        pending={changing}
      >
        <Shield aria-hidden="true" />
      </IconButton>
      <IconButton
        label={banLabel}
        onClick={() => {
          if (user.banned) changeUser(toggleUserBanAction, { banned: "false" });
          else setConfirming("ban");
        }}
        pending={changing}
      >
        {user.banned ? (
          <UserRoundCheck aria-hidden="true" />
        ) : (
          <UserRoundX aria-hidden="true" />
        )}
      </IconButton>
      <IconButton
        hint={t("admin.deleteHint")}
        label={t("admin.delete")}
        onClick={() => setConfirming("delete")}
        tone="danger"
      >
        <Trash2 aria-hidden="true" />
      </IconButton>
      <ConfirmDialog
        action={async () => {
          setConfirming(null);
          changeUser(updateUserRoleAction, {
            role: user.role === "admin" ? "user" : "admin",
          });
        }}
        cancelLabel={t("common.cancel")}
        confirmLabel={roleLabel}
        description={t(
          user.role === "admin"
            ? "admin.removeRoleBody"
            : "admin.makeAdminBody",
        )}
        fields={{}}
        onOpenChange={() => setConfirming(null)}
        open={confirming === "role"}
        title={t("admin.roleTitle", { name: user.name })}
      />
      <ConfirmDialog
        action={async () => {
          setConfirming(null);
          changeUser(toggleUserBanAction, { banned: "true" });
        }}
        cancelLabel={t("common.cancel")}
        confirmLabel={banLabel}
        description={t("admin.banBody")}
        fields={{}}
        onOpenChange={() => setConfirming(null)}
        open={confirming === "ban"}
        title={t("admin.banTitle", { name: user.name })}
      />
      <ConfirmDialog
        action={async () => {
          setConfirming(null);
          changeUser(deleteUserAction, {});
        }}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("admin.delete")}
        description={t("admin.deleteBody")}
        fields={{}}
        onOpenChange={() => setConfirming(null)}
        open={confirming === "delete"}
        title={t("admin.deleteTitle", { name: user.name })}
      />
    </div>
  );
}
