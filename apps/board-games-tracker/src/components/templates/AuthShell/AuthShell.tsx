import type { ReactNode } from "react";

import { Logo } from "@/components/atoms/Logo/Logo";
import { LocaleSelect } from "@/components/molecules/LocaleSelect/LocaleSelect";
import { ThemeToggle } from "@/components/molecules/ThemeToggle/ThemeToggle";

/** Content of one signed-out page. */
type AuthShellProps = {
  children: ReactNode;
};

/**
 * Green table with one card on it, shared by every page reachable without a
 * session.
 *
 * Sign-in, account recovery, and the error screens all render here, so the
 * language switch and theme toggle stay identical wherever a signed-out
 * visitor lands.
 */
export function AuthShell({ children }: AuthShellProps): ReactNode {
  return (
    <main
      className="bg-side text-side-foreground flex min-h-dvh flex-col items-center gap-6 px-3 py-4 md:py-6"
      data-full-bleed
    >
      <div className="flex w-full items-center justify-end gap-2 md:px-3">
        <LocaleSelect className="w-60 min-w-0" tone="side" />
        <ThemeToggle />
      </div>
      <div className="my-auto grid w-full max-w-md justify-items-center gap-6 pb-10">
        <Logo />
        <section className="bg-card text-foreground animate-enter w-full rounded-3xl p-5.5 md:p-8">
          {children}
        </section>
      </div>
    </main>
  );
}
