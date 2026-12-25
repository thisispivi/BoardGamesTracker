"use client";

import { ThemeProvider } from "next-themes";
import { useTheme } from "next-themes";
import { type ReactNode, useEffect } from "react";
import { Toaster } from "sonner";

import { persistThemeCookie } from "@/client/theme";
import { isAppTheme } from "@/utils/theme";

/** Script nonce and application content supplied to client providers. */
type ProvidersProps = {
  children: React.ReactNode;
  nonce: string | undefined;
};

/**
 * Client-side application providers.
 *
 * @param root0 - Props.
 * @param root0.children - Content rendered inside the component.
 * @param root0.nonce - The request nonce that authorizes the theme script.
 * @returns The rendered providers.
 */
export function Providers({ children, nonce }: ProvidersProps): ReactNode {
  return (
    <ThemeProvider
      {...(nonce ? { nonce } : {})}
      attribute="class"
      defaultTheme="system"
      disableTransitionOnChange
      enableSystem
    >
      <ThemeCookieSync />
      {children}
      <Toaster
        icons={{ error: null, success: null, warning: null }}
        position="bottom-center"
        toastOptions={{
          classNames: {
            actionButton:
              "bg-background/18 hover:bg-background/30 ml-auto h-9 shrink-0 rounded-md px-3.5 font-bold transition-colors",
            error: "bg-danger! text-card!",
            toast:
              "bg-foreground text-background flex min-h-13 w-full items-center gap-3.5 rounded-xl py-2 pr-2 pl-4.5 font-semibold",
          },
          unstyled: true,
        }}
      />
    </ThemeProvider>
  );
}

/**
 * Copies the theme in use into the cookie the server renders the page from.
 *
 * @returns No visible output; the component only synchronizes theme state.
 */
function ThemeCookieSync(): ReactNode {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (isAppTheme(resolvedTheme)) persistThemeCookie(resolvedTheme);
  }, [resolvedTheme]);

  return null;
}
