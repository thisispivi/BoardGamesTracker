import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/atoms/Button/Button";
import { cn } from "@/utils/cn";

/** Recovery form to render, or nothing when the recovery link is no longer valid. */
type PasswordResetPanelProps = {
  children: ReactNode;
};

/**
 * Introduces either password-recovery form, or explains that the link has expired.
 */
export async function PasswordResetPanel({
  children,
}: PasswordResetPanelProps): Promise<ReactNode> {
  const t = await getTranslations("reset");

  return (
    <>
      <h1 className="text-primary text-[1.625rem] leading-tight font-bold tracking-tight">
        {t("title")}
      </h1>
      <p className="text-muted-foreground mt-2">
        {children ? t("body") : t("expired")}
      </p>
      {children ? (
        children
      ) : (
        <Link className={cn(buttonVariants(), "mt-6 w-full")} href="/login">
          {t("backToLogin")}
        </Link>
      )}
    </>
  );
}
