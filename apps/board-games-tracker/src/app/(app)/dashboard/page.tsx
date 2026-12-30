import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { AddGameDialog } from "@/components/organisms/AddGameDialog/AddGameDialog";
import { HomeOverview } from "@/components/organisms/HomeOverview/HomeOverview";
import { ImportCollectionDialog } from "@/components/organisms/ImportCollectionDialog/ImportCollectionDialog";
import { getHomeSummary } from "@/server/home/summary";
import { getUserPreferences } from "@/server/preferences/preferences";
import { requireUser } from "@/server/session";

/**
 * Home page metadata.
 *
 * @returns Localized metadata for the page.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("navigation.dashboard") };
}

/**
 * Signed-in home built around choosing tonight's game.
 *
 * @returns The rendered home page.
 */
export default async function DashboardPage(): Promise<ReactNode> {
  const session = await requireUser();
  const [summary, preferences] = await Promise.all([
    getHomeSummary(session.user.id),
    getUserPreferences(session.user.id),
  ]);
  const firstName =
    session.user.name.trim().split(/\s+/)[0] ?? session.user.name;

  return (
    <HomeOverview
      currency={preferences.currency}
      emptyActions={
        <>
          <AddGameDialog currency={preferences.currency} variant="surface" />
          <ImportCollectionDialog />
        </>
      }
      firstName={firstName}
      summary={summary}
    />
  );
}
