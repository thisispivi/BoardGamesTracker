"use client";

import {
  BookOpen,
  ChartNoAxesCombined,
  Dices,
  House,
  type LucideIcon,
  Settings,
  Shield,
  ShoppingBag,
} from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { AppSpinner } from "@/components/atoms/AppSpinner/AppSpinner";
import { Avatar } from "@/components/atoms/Avatar/Avatar";
import type { LibraryCounts, ShellAccount } from "@/core";
import { cn } from "@/utils/cn";

/** One destination of the menu and the count shown beside it. */
type NavigationLink = {
  count?: number;
  href: string;
  icon: LucideIcon;
  label: string;
};

/** Account, library sizes, and layout of the menu. */
type AppNavigationProps = {
  account: ShellAccount;
  collapsible?: boolean;
  counts: LibraryCounts;
  onNavigate?: () => void;
};

/**
 * Menu shared by the sidebar and the full-screen phone menu.
 *
 * A collapsible menu shows only its icons on medium screens, where each label
 * appears beside the icon on hover and focus. The highlight is one element that
 * slides to the current page.
 */
export function AppNavigation({
  account,
  collapsible = false,
  counts,
  onNavigate,
}: AppNavigationProps): ReactNode {
  const pathname = usePathname();
  const t = useTranslations();
  const links: NavigationLink[] = [
    { href: "/dashboard", icon: House, label: t("navigation.dashboard") },
    {
      count: counts.collection,
      href: "/collection",
      icon: BookOpen,
      label: t("navigation.collection"),
    },
    {
      count: counts.wishlist,
      href: "/wishlist",
      icon: ShoppingBag,
      label: t("navigation.wishlist"),
    },
    { href: "/play", icon: Dices, label: t("navigation.play") },
    {
      href: "/stats",
      icon: ChartNoAxesCombined,
      label: t("navigation.stats"),
    },
    { href: "/settings", icon: Settings, label: t("navigation.settings") },
    ...(account.isAdmin
      ? [{ href: "/admin", icon: Shield, label: t("navigation.admin") }]
      : []),
  ];
  const activeIndex = links.findIndex(
    (link) => pathname === link.href || pathname.startsWith(`${link.href}/`),
  );
  const labelClass = collapsible
    ? "md:max-lg:bg-popover md:max-lg:text-foreground md:max-lg:shadow-float md:max-lg:pointer-events-none md:max-lg:absolute md:max-lg:left-[calc(100%+0.5rem)] md:max-lg:rounded-lg md:max-lg:px-3 md:max-lg:py-2 md:max-lg:text-sm md:max-lg:font-medium md:max-lg:whitespace-nowrap md:max-lg:opacity-0 md:max-lg:transition-opacity md:max-lg:group-hover:opacity-100 md:max-lg:group-focus-visible:opacity-100"
    : undefined;

  return (
    <>
      <nav aria-label={t("nav.primary")}>
        <ul className="relative isolate grid gap-1.5 md:gap-1">
          <li
            aria-hidden="true"
            className={cn(
              "bg-side-active absolute inset-x-0 top-0 -z-10 h-13.5 rounded-lg transition duration-280 md:h-10.5",
              activeIndex === -1 && "opacity-0",
            )}
            role="presentation"
            style={{
              transform: `translateY(calc(${Math.max(activeIndex, 0)} * (100% + var(--nav-gap))))`,
            }}
          />
          {links.map((link, index) => {
            const isActive = index === activeIndex;
            return (
              <li key={link.href}>
                <Link
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group relative flex h-13.5 items-center gap-3 rounded-lg px-3.5 text-lg font-semibold transition-colors duration-280 md:h-10.5 md:px-3 md:text-[0.9375rem]",
                    collapsible && "md:max-lg:justify-center md:max-lg:px-0",
                    isActive
                      ? "text-side-active-foreground [&>svg]:animate-hop"
                      : "hover:bg-white/8",
                  )}
                  href={link.href}
                  {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
                >
                  <link.icon
                    aria-hidden="true"
                    className="size-5 shrink-0 md:size-4.75"
                  />
                  <span className={labelClass}>{link.label}</span>
                  <NavigationStatus
                    collapsible={collapsible}
                    count={link.count}
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <Link
        className={cn(
          "group relative mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 text-[1.0625rem] font-semibold transition-colors md:px-2.5 md:py-2 md:text-[0.9375rem]",
          pathname === "/profile" ? "bg-white/14" : "hover:bg-white/8",
          collapsible && "md:max-lg:justify-center md:max-lg:px-0",
        )}
        href={account.href}
        {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
      >
        <Avatar image={account.image} name={account.name} />
        <span className={cn("min-w-0 leading-snug", labelClass)}>
          <span className="block truncate">{account.name}</span>
          <span className="block truncate text-[0.8125rem] font-medium opacity-90">
            {account.caption}
          </span>
        </span>
      </Link>
    </>
  );
}

/** Count and layout of one navigation link's trailing slot. */
type NavigationStatusProps = {
  collapsible: boolean;
  count: number | undefined;
};

/**
 * Trailing slot of a link, where the spinner takes the place of the count.
 *
 * @param root0 - Props.
 * @param root0.collapsible - Whether the navigation shrinks to icons on tablets.
 * @param root0.count - Number of games behind the link, when it has one.
 * @returns The count, or the spinner while the page loads.
 */
function NavigationStatus({
  collapsible,
  count,
}: NavigationStatusProps): ReactNode {
  const { pending } = useLinkStatus();
  const t = useTranslations();
  return (
    <span
      className={cn(
        "ml-auto grid items-center justify-items-end text-[0.8125rem] *:col-start-1 *:row-start-1",
        collapsible && "md:max-lg:absolute md:max-lg:right-1",
      )}
    >
      {count === undefined ? null : (
        <span
          className={cn(
            "transition-opacity",
            pending ? "opacity-0 delay-100" : "opacity-80",
            collapsible && "md:max-lg:hidden",
          )}
        >
          {count}
        </span>
      )}
      <AppSpinner
        className={cn("nav-pending-spinner size-4", pending && "is-pending")}
        label={t("common.loading")}
      />
    </span>
  );
}
