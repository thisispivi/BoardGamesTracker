"use client";

import { ChartNoAxesColumn, Dices, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, useMemo } from "react";

import { buttonVariants } from "@/components/atoms/Button/Button";
import { PageHeader } from "@/components/atoms/PageHeader/PageHeader";
import { Segmented } from "@/components/atoms/Segmented/Segmented";
import { EmptyState } from "@/components/molecules/EmptyState/EmptyState";
import { GamesStats } from "@/components/organisms/GamesStats/GamesStats";
import { MoneyStats } from "@/components/organisms/MoneyStats/MoneyStats";
import { PlayersStats } from "@/components/organisms/PlayersStats/PlayersStats";
import type { LibraryGame } from "@/core";
import { useHashValue } from "@/hooks/useHashValue";
import { calculateCollectionStats } from "@/utils/collectionStats";

const statsViews = ["games", "money", "players"] as const;

/** Owned games and display currency used by the statistics page. */
type CollectionStatisticsProps = {
  collection: LibraryGame[];
  currency: string;
};

/**
 * Collection statistics in three views: games, money, and players.
 */
export function CollectionStatistics({
  collection,
  currency,
}: CollectionStatisticsProps): ReactNode {
  const t = useTranslations();
  const stats = useMemo(
    () => calculateCollectionStats(collection),
    [collection],
  );
  const [view, setView] = useHashValue(statsViews, "games");

  if (collection.length === 0) {
    return (
      <>
        <PageHeader title={t("stats.title")} />
        <EmptyState
          action={
            <Link className={buttonVariants()} href="/collection">
              {t("dashboard.openCollection")}
            </Link>
          }
          description={t("collection.emptyBody")}
          icon={ChartNoAxesColumn}
          title={t("collection.emptyTitle")}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader title={t("stats.title")}>
        <Segmented
          className="w-full md:w-105"
          label={t("stats.title")}
          onValueChange={setView}
          options={[
            {
              icon: <Dices aria-hidden="true" />,
              label: t("stats.views.games"),
              value: "games",
            },
            {
              icon: <Wallet aria-hidden="true" />,
              label: t("stats.views.money"),
              value: "money",
            },
            {
              icon: <Users aria-hidden="true" />,
              label: t("stats.views.players"),
              value: "players",
            },
          ]}
          value={view}
        />
      </PageHeader>
      <div className="animate-enter" key={view}>
        {view === "games" ? (
          <GamesStats collection={collection} stats={stats} />
        ) : view === "money" ? (
          <MoneyStats currency={currency} stats={stats} />
        ) : (
          <PlayersStats collection={collection} stats={stats} />
        )}
      </div>
    </>
  );
}
