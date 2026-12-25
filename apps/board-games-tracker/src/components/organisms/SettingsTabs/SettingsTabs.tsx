"use client";

import {
  ArrowLeftRight,
  Info,
  Share2,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/atoms/PageHeader/PageHeader";
import { useHashValue } from "@/hooks/useHashValue";
import { cn } from "@/utils/cn";

const tabs = [
  { icon: SlidersHorizontal, name: "general" },
  { icon: Share2, name: "sharing" },
  { icon: ArrowLeftRight, name: "data" },
  { icon: Trash2, name: "clear" },
  { icon: Info, name: "about" },
] as const;

/** Name of one settings tab. */
type SettingsTab = (typeof tabs)[number]["name"];

/** Content of each tab; a tab without content is not offered. */
type SettingsTabsProps = {
  notice?: ReactNode;
  panels: Partial<Record<SettingsTab, ReactNode>>;
};

/**
 * Settings page: one list of topics and only the chosen one beside it.
 */
export function SettingsTabs({ notice, panels }: SettingsTabsProps): ReactNode {
  const t = useTranslations("settings");
  const offered = tabs.filter(({ name }) => panels[name] !== undefined);
  const [active, setActive] = useHashValue(
    offered.map(({ name }) => name),
    "general",
  );

  return (
    <>
      <PageHeader title={t("title")} />
      {notice}
      <div className="grid max-w-265 items-start gap-3 lg:grid-cols-[14.375rem_minmax(0,1fr)]">
        <nav
          aria-label={t("title")}
          className="flex flex-wrap gap-1 lg:sticky lg:top-5 lg:grid"
        >
          {offered.map(({ icon: Icon, name }) => (
            <button
              aria-current={name === active ? "true" : undefined}
              className={cn(
                "flex h-11 items-center gap-2 rounded-lg px-3 text-left font-semibold transition-colors lg:gap-3 lg:px-3.5 lg:text-[0.9375rem] [&_svg]:size-4.75",
                name === active
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted [&_svg]:text-primary",
              )}
              key={name}
              onClick={() => setActive(name)}
              type="button"
            >
              <Icon aria-hidden="true" />
              {t(`tabs.${name}`)}
            </button>
          ))}
        </nav>
        <div className="animate-enter grid min-w-0 gap-3" key={active}>
          {panels[active]}
        </div>
      </div>
    </>
  );
}
