import type { ReactNode } from "react";

import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { Logo } from "@/components/atoms/Logo/Logo";
import { ThemeToggle } from "@/components/molecules/ThemeToggle/ThemeToggle";
import { AppNavigation } from "@/components/organisms/AppNavigation/AppNavigation";

/** Signed-in user, account controls, and route content rendered by the application shell. */
type AppShellProps = {
  accountAction: ReactNode;
  assetBasePath?: string;
  children: React.ReactNode;
  hasSettings?: boolean;
  localeSelect: ReactNode;
  user: {
    name: string;
    email: string;
    image?: string | null | undefined;
    role?: string | null | undefined;
  };
};

/**
 * Responsive navigation shell shared by signed-in screens and the static demo.
 *
 * It imports no server-only module, so the static demo renders the same
 * sidebar, sticky mobile header, and navigation drawer as the product.
 *
 * @param root0 - Properties that configure app shell.
 * @param root0.accountAction - Control shown under the user card, such as sign-out.
 * @param root0.assetBasePath - Static deployment prefix for the logo asset.
 * @param root0.children - Content rendered inside the component.
 * @param root0.hasSettings - Whether the settings page exists, which the static demo omits.
 * @param root0.localeSelect - Language control, persisted by the server or locally in the demo.
 * @param root0.user - User displayed by the application shell.
 * @returns The rendered app shell.
 */
export function AppShell({
  accountAction,
  assetBasePath = "",
  children,
  hasSettings = true,
  localeSelect,
  user,
}: AppShellProps): ReactNode {
  return (
    <div className="bg-background min-h-screen w-full max-w-full overflow-x-clip lg:grid lg:grid-cols-[270px_minmax(0,1fr)]">
      <aside className="bg-card sticky top-0 hidden h-screen flex-col border-r px-5 py-6 lg:flex">
        <Logo assetBasePath={assetBasePath} className="px-2" />
        <AppNavigation
          hasSettings={hasSettings}
          isAdmin={user.role === "admin"}
        />
        <div className="mt-auto space-y-4">
          <div className="flex items-center gap-2">
            {localeSelect}
            <ThemeToggle />
          </div>
          <div className="flex items-center gap-3 border-t pt-5">
            <Avatar name={user.name} />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{user.name}</p>
              <p className="text-muted-foreground truncate text-xs">
                {user.email}
              </p>
            </div>
          </div>
          {accountAction}
        </div>
      </aside>
      <header className="bg-background/90 sticky top-0 z-20 flex h-18 items-center justify-between border-b px-4 backdrop-blur lg:hidden">
        <Logo
          assetBasePath={assetBasePath}
          className="min-[360px]:hidden"
          compact
        />
        <Logo
          assetBasePath={assetBasePath}
          className="hidden min-[360px]:inline-flex"
        />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <AppNavigation
            accountAction={accountAction}
            assetBasePath={assetBasePath}
            hasSettings={hasSettings}
            isAdmin={user.role === "admin"}
            localeSelect={localeSelect}
            mobile
            user={user}
          />
        </div>
      </header>
      <div className="isolate max-w-full min-w-0 overflow-x-clip">
        <main className="w-full min-w-0 px-5 py-6 sm:px-8 sm:py-8 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
