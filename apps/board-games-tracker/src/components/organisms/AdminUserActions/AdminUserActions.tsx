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
import {
  createPasswordResetLinkAction,
  deleteUserAction,
  toggleUserBanAction,
  updateUserRoleAction,
} from "@/server/actions/admin";

/** Administrative user record accepted by account-management controls. */
type ManagedUser = { id: string; name: string; role: string; banned: boolean };

/** Current administrator context and target user for management actions. */
type AdminUserActionsProps = {
  user: ManagedUser;
  isSelf: boolean;
};

/**
 * Guarded administrator controls for one user record.
 *
 * @param root0 - Props.
 * @param root0.user - Authenticated user displayed by the application shell.
 * @param root0.isSelf - Whether the managed account belongs to the current administrator.
 * @returns The rendered admin user actions.
 */
export function AdminUserActions({
  user,
  isSelf,
}: AdminUserActionsProps): ReactNode {
  const t = useTranslations();
  const [copied, setCopied] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [issuing, startIssuing] = useTransition();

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
        disabled={issuing}
        hint={t("admin.resetPasswordHint")}
        label={t("admin.resetPassword")}
        onClick={copyResetLink}
      >
        {issuing ? (
          <AppSpinner className="size-4.5" label={t("common.loading")} />
        ) : copied ? (
          <Check aria-hidden="true" />
        ) : (
          <KeyRound aria-hidden="true" />
        )}
      </IconButton>
      <form action={updateUserRoleAction}>
        <input name="userId" type="hidden" value={user.id} />
        <input
          name="role"
          type="hidden"
          value={user.role === "admin" ? "user" : "admin"}
        />
        <IconButton label={roleLabel} type="submit">
          <Shield aria-hidden="true" />
        </IconButton>
      </form>
      <form action={toggleUserBanAction}>
        <input name="userId" type="hidden" value={user.id} />
        <input name="banned" type="hidden" value={String(!user.banned)} />
        <IconButton label={banLabel} type="submit">
          {user.banned ? (
            <UserRoundCheck aria-hidden="true" />
          ) : (
            <UserRoundX aria-hidden="true" />
          )}
        </IconButton>
      </form>
      <IconButton
        hint={t("admin.deleteHint")}
        label={t("admin.delete")}
        onClick={() => setIsDeleting(true)}
        tone="danger"
      >
        <Trash2 aria-hidden="true" />
      </IconButton>
      <ConfirmDialog
        action={deleteUserAction}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("admin.delete")}
        description={t("admin.deleteBody")}
        fields={{ userId: user.id }}
        onOpenChange={setIsDeleting}
        open={isDeleting}
        title={t("admin.deleteTitle", { name: user.name })}
      />
    </div>
  );
}
