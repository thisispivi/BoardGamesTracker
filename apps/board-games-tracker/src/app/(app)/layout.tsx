import type { ReactNode } from "react";

import { LocaleSelect } from "@/components/molecules/LocaleSelect/LocaleSelect";
import { SignOutButton } from "@/components/molecules/SignOutButton/SignOutButton";
import { AppShell } from "@/components/templates/AppShell/AppShell";
import { requireUser } from "@/server/session";

/** Authenticated pages rendered inside the product shell. */
type AuthenticatedLayoutProps = {
  children: React.ReactNode;
};

/**
 * Authenticated product shell with server-validated authorization.
 *
 * @returns The rendered authenticated layout.
 */
export default async function AuthenticatedLayout({
  children,
}: AuthenticatedLayoutProps): Promise<ReactNode> {
  const session = await requireUser();

  return (
    <AppShell
      accountAction={<SignOutButton />}
      localeSelect={<LocaleSelect />}
      user={session.user}
    >
      {children}
    </AppShell>
  );
}
