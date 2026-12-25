import "./globals.css";

import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { Providers } from "@/components/templates/Providers/Providers";
import { env } from "@/env";
import { cn } from "@/utils/cn";
import { isAppTheme } from "@/utils/theme";
import { appViewport } from "@/utils/viewport";

import { appFont } from "./font";

/**
 * Global metadata for search engines and browser integrations.
 *
 * @returns Localized metadata for the page.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
    title: {
      default: "Board Games Tracker",
      template: "%s · Board Games Tracker",
    },
    description: t("app.description"),
    applicationName: "Board Games Tracker",
    robots: { index: true, follow: true },
  };
}

/** Theme-aware browser viewport configuration. */
export const viewport: Viewport = appViewport;

/**
 * Root document shell with locale, theme, and toast providers.
 *
 * @returns The rendered root layout.
 */
export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>): Promise<ReactNode> {
  const cookieStore = await cookies();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const locale = await getLocale();
  const cookieTheme = cookieStore.get("theme")?.value;
  const theme = isAppTheme(cookieTheme) ? cookieTheme : undefined;

  return (
    <html
      className={cn(appFont.variable, theme === "dark" && "dark")}
      data-scroll-behavior="smooth"
      lang={locale}
      style={theme ? { colorScheme: theme } : undefined}
      suppressHydrationWarning
    >
      <body>
        <NextIntlClientProvider>
          <Providers nonce={nonce}>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
