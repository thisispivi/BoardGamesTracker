import Link from "next/link";
import type { ReactNode } from "react";

import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { Logo } from "@/components/atoms/Logo/Logo";
import { AppNavigation } from "@/components/organisms/AppNavigation/AppNavigation";
import { MobileMenu } from "@/components/organisms/MobileMenu/MobileMenu";
import type { LibraryCounts, ShellAccount } from "@/core";

/** Account, library sizes, and page rendered by the application shell. */
type AppShellProps = {
  account: ShellAccount;
  assetBasePath?: string;
  children: ReactNode;
  counts: LibraryCounts;
};

/**
 * Responsive navigation shell shared by signed-in screens and the static demo.
 *
 * It imports no server-only module, so the static demo renders the same sidebar,
 * phone top bar, and menu as the product.
 */
export function AppShell({
  account,
  assetBasePath = "",
  children,
  counts,
}: AppShellProps): ReactNode {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[4.75rem_minmax(0,1fr)] lg:grid-cols-[13.75rem_minmax(0,1fr)]">
      <aside className="bg-side text-side-foreground sticky top-0 z-30 hidden h-dvh flex-col px-3.5 pt-5.5 pb-4 [--nav-gap:0.25rem] md:flex">
        <Logo
          assetBasePath={assetBasePath}
          className="mb-6 px-1 lg:hidden"
          compact
        />
        <Logo
          assetBasePath={assetBasePath}
          className="mb-6 px-2 max-lg:hidden"
        />
        <AppNavigation account={account} collapsible counts={counts} />
      </aside>
      <header className="bg-side text-side-foreground sticky top-0 z-30 flex h-15.5 items-center gap-1 pr-2.5 pl-3.5 md:hidden">
        <Logo assetBasePath={assetBasePath} className="mr-auto" />
        <Link
          aria-label={account.name}
          className="grid size-11 place-items-center rounded-lg"
          href={account.href}
        >
          <Avatar
            className="size-8.5"
            image={account.image}
            name={account.name}
          />
        </Link>
        <MobileMenu
          account={account}
          assetBasePath={assetBasePath}
          counts={counts}
        />
      </header>
      <main className="isolate w-full max-w-370 min-w-0 px-3 pt-4.5 pb-11 md:px-5 md:pt-5.5 md:pb-14 lg:px-7 lg:pt-6.5 lg:pb-16">
        {children}
      </main>
    </div>
  );
}
