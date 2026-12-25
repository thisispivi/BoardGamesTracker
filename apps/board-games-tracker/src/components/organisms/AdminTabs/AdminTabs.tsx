"use client";

import { Activity, Dices, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/atoms/PageHeader/PageHeader";
import { Segmented } from "@/components/atoms/Segmented/Segmented";
import { useHashValue } from "@/hooks/useHashValue";

const adminViews = ["users", "games", "activity"] as const;

/** Content of each administration view. */
type AdminTabsProps = {
  panels: Record<(typeof adminViews)[number], ReactNode>;
};

/**
 * Administration page in three views: accounts, the shared catalog, and activity.
 */
export function AdminTabs({ panels }: AdminTabsProps): ReactNode {
  const t = useTranslations("admin");
  const [view, setView] = useHashValue(adminViews, "users");

  return (
    <>
      <PageHeader title={t("title")}>
        <Segmented
          className="w-full md:w-115"
          label={t("title")}
          onValueChange={setView}
          options={[
            {
              icon: <Users aria-hidden="true" />,
              label: t("tabs.users"),
              value: "users",
            },
            {
              icon: <Dices aria-hidden="true" />,
              label: t("tabs.games"),
              value: "games",
            },
            {
              icon: <Activity aria-hidden="true" />,
              label: t("tabs.activity"),
              value: "activity",
            },
          ]}
          value={view}
        />
      </PageHeader>
      <div className="animate-enter grid gap-3" key={view}>
        {panels[view]}
      </div>
    </>
  );
}
