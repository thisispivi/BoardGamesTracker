import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { AppShell } from "@/components/templates/AppShell/AppShell";
import { getLibraryCounts } from "@/server/collection/library";
import { requireUser } from "@/server/session";

/** Authenticated pages rendered inside the product shell. */
type AuthenticatedLayoutProps = {
  children: ReactNode;
};

/**
 * Authenticated product shell with server-validated authorization.
 */
export default async function AuthenticatedLayout({
  children,
}: AuthenticatedLayoutProps): Promise<ReactNode> {
  const { user } = await requireUser();
  const [counts, t] = await Promise.all([
    getLibraryCounts(user.id),
    getTranslations("navigation"),
  ]);

  return (
    <AppShell
      account={{
        caption: t("profile"),
        href: "/profile",
        image: user.image,
        isAdmin: user.role === "admin",
        name: user.name,
      }}
      counts={counts}
    >
      {children}
    </AppShell>
  );
}
