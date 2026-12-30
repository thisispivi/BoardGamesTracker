import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { Logo } from "@/components/atoms/Logo/Logo";
import { SkipLink } from "@/components/atoms/SkipLink/SkipLink";
import { AppNavigation } from "@/components/organisms/AppNavigation/AppNavigation";
import { MobileMenu } from "@/components/organisms/MobileMenu/MobileMenu";
import type { LibraryCounts, ShellAccount } from "@/core";

/** Account, library sizes, and page rendered by the application shell. */
type AppShellProps = {
  account: ShellAccount;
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
  children,
  counts,
}: AppShellProps): ReactNode {
  const t = useTranslations("navigation");
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[4.75rem_minmax(0,1fr)] lg:grid-cols-[13.75rem_minmax(0,1fr)]">
      <SkipLink targetId="content" />
      <aside className="bg-side text-side-foreground sticky top-0 z-30 hidden h-dvh flex-col px-3.5 pt-5.5 pb-4 [--nav-gap:0.25rem] md:flex">
        <Logo className="mb-6 px-1 lg:hidden" compact />
        <Logo className="mb-6 px-2 max-lg:hidden" />
        <AppNavigation account={account} collapsible counts={counts} />
      </aside>
      <header className="bg-side text-side-foreground sticky top-0 z-30 flex h-15.5 items-center gap-1 pr-2.5 pl-3.5 md:hidden">
        <Logo className="mr-auto" />
        <Link
          className="grid size-11 place-items-center rounded-lg"
          href={account.href}
        >
          <Avatar
            className="size-8.5"
            image={account.image}
            name={account.name}
          />
          <span className="sr-only">
            {t("openProfile", { name: account.name })}
          </span>
        </Link>
        <MobileMenu account={account} counts={counts} />
      </header>
      <main
        className="isolate w-full max-w-370 min-w-0 px-3 pt-4.5 pb-11 outline-none md:px-5 md:pt-5.5 md:pb-14 lg:px-7 lg:pt-6.5 lg:pb-16"
        id="content"
        tabIndex={-1}
      >
        {children}
      </main>
    </div>
  );
}
