"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { authClient } from "@/client/authClient";
import { Button } from "@/components/atoms/Button/Button";

/**
 * Revokes the current session from the account area.
 *
 * @returns The rendered sign out button.
 */
export function SignOutButton(): ReactNode {
  const router = useRouter();
  const t = useTranslations();

  /**
   * Revokes the browser session and returns to the public entry page.
   *
   * @returns A promise that resolves after navigation is refreshed.
   */
  async function signOut(): Promise<void> {
    try {
      await authClient.signOut();
    } catch {
      toast.error(t("auth.signOutFailed"));
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <Button
      className="w-full"
      onClick={() => void signOut()}
      type="button"
      variant="side"
    >
      <LogOut aria-hidden="true" />
      {t("navigation.logout")}
    </Button>
  );
}
