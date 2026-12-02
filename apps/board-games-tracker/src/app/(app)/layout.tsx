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
 * @param root0 - Properties that configure authenticated layout.
 * @param root0.children - Content rendered inside the component.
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
