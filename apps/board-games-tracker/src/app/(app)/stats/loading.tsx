import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/atoms/PageHeader/PageHeader";
import { SkeletonRegion } from "@/components/atoms/SkeletonRegion/SkeletonRegion";

/**
 * Outline of the statistics while the collection loads.
 *
 * @returns The page outline.
 */
export default function Loading(): ReactNode {
  const t = useTranslations();
  return (
    <SkeletonRegion>
      <PageHeader title={t("stats.title")}>
        <div className="bone h-11 w-full rounded-lg md:w-105" />
      </PageHeader>
      <div className="mb-5.5 grid grid-cols-2 gap-x-3 gap-y-4 xl:grid-cols-4">
        {(
          ["totalItems", "baseGames", "expansions", "playedGames"] as const
        ).map((name) => (
          <div key={name}>
            <div className="bone h-7.75 w-20 rounded-lg md:h-10.25" />
            <p className="text-muted-foreground mt-1 text-[0.9375rem] leading-tight">
              {t(`stats.${name}`)}
            </p>
          </div>
        ))}
      </div>
      <div className="grid gap-3 xl:grid-cols-3">
        <div className="bg-card h-103 rounded-2xl p-4 md:h-130 md:p-4.5 xl:col-span-3">
          <h2 className="text-lg leading-tight font-bold tracking-tight">
            {t("stats.complexityChart")}
          </h2>
        </div>
        <div className="bg-card h-114 rounded-2xl p-4 md:h-106 md:p-4.5 xl:col-span-2">
          <h2 className="text-lg leading-tight font-bold tracking-tight">
            {t("stats.taxonomyChart")}
          </h2>
        </div>
        <div className="bg-card h-80 rounded-2xl p-4 md:h-106 md:p-4.5">
          <h2 className="text-lg leading-tight font-bold tracking-tight">
            {t("stats.decadesChart")}
          </h2>
        </div>
      </div>
    </SkeletonRegion>
  );
}
