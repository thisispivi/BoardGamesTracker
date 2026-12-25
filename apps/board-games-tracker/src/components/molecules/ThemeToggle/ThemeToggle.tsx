"use client";

import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import type { ReactNode } from "react";

import { IconButton } from "@/components/atoms/IconButton/IconButton";

/**
 * Switches between the light and dark look where there is no settings page.
 */
export function ThemeToggle(): ReactNode {
  const { resolvedTheme, setTheme } = useTheme();
  const t = useTranslations("theme");

  return (
    <IconButton
      className="text-side-foreground hover:text-side-foreground size-11 hover:bg-white/12 md:size-11"
      label={t("toggle")}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Sun aria-hidden="true" className="hidden dark:block" />
      <Moon aria-hidden="true" className="dark:hidden" />
    </IconButton>
  );
}
