"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

import { Logo } from "@/components/atoms/Logo/Logo";
import { AppNavigation } from "@/components/organisms/AppNavigation/AppNavigation";
import type { LibraryCounts, ShellAccount } from "@/core";

/** Shared look of the two square menu buttons. */
const menuButtonClass =
  "grid size-11.5 place-items-center rounded-lg transition-colors hover:bg-white/8 [&_svg]:size-5.75";

/** Account and library sizes shown in the phone menu. */
type MobileMenuProps = {
  account: ShellAccount;
  assetBasePath: string;
  counts: LibraryCounts;
};

/**
 * Menu button of the phone top bar and the full-screen menu it opens.
 */
export function MobileMenu({
  account,
  assetBasePath,
  counts,
}: MobileMenuProps): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const t = useTranslations("nav");
  return (
    <Dialog.Root onOpenChange={setIsOpen} open={isOpen}>
      <Dialog.Trigger asChild>
        <button
          aria-label={t("open")}
          className={menuButtonClass}
          type="button"
        >
          <Menu aria-hidden="true" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay fixed inset-0 z-60" />
        <Dialog.Content
          aria-describedby={undefined}
          className="menu-content bg-side text-side-foreground fixed inset-0 z-61 flex flex-col overflow-y-auto px-3.5 pt-2 pb-5 [--nav-gap:0.375rem] focus:outline-none"
        >
          <Dialog.Title className="sr-only">{t("primary")}</Dialog.Title>
          <div className="mb-5 flex items-center justify-between">
            <Logo assetBasePath={assetBasePath} />
            <Dialog.Close asChild>
              <button
                aria-label={t("close")}
                className={menuButtonClass}
                type="button"
              >
                <X aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>
          <AppNavigation
            account={account}
            counts={counts}
            onNavigate={() => setIsOpen(false)}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
