import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/atoms/PageHeader/PageHeader";
import { SkeletonRegion } from "@/components/atoms/SkeletonRegion/SkeletonRegion";
import { cn } from "@/utils/cn";

/** Filters beside the picker and the height of each control. */
const filters = [
  { height: "h-20.25", name: "players" },
  { height: "h-24.25", name: "playtime" },
  { height: "h-16.25", name: "complexity" },
  { height: "h-11", name: "played" },
  { height: "h-11", name: "favorites" },
  { height: "h-23.75", name: "taxonomy" },
] as const;

/**
 * Outline of the game picker while the collection loads.
 *
 * @returns The page outline.
 */
export default function Loading(): ReactNode {
  const t = useTranslations();
  return (
    <SkeletonRegion>
      <PageHeader title={t("play.title")}>
        <div className="bg-card h-11 rounded-lg max-md:w-full md:w-26 lg:hidden" />
      </PageHeader>
      <div className="grid items-start gap-3 lg:grid-cols-[20.625rem_minmax(0,1fr)] xl:grid-cols-[25rem_minmax(0,1fr)]">
        <div className="bg-card grid gap-5.5 rounded-2xl p-4.5 max-lg:hidden">
          <h2 className="-mb-2.5 flex h-9 items-center text-lg font-bold tracking-tight">
            {t("libraryFilters.filters")}
          </h2>
          {filters.map(({ height, name }) => (
            <div key={name}>
              <p className="mb-1.5 flex min-h-8 items-center font-bold">
                {t(`libraryFilters.names.${name}`)}
              </p>
              <div className={cn("bone rounded-lg", height)} />
            </div>
          ))}
        </div>
        <div className="bg-side flex min-h-130 flex-col items-center justify-between overflow-hidden rounded-3xl p-4.5 lg:min-h-[clamp(37.5rem,calc(100dvh-7rem),53rem)]">
          <div className="bone h-12 w-52 rounded-lg bg-white/12" />
          <div className="flex gap-8.5">
            {Array.from({ length: 5 }, (_, index) => (
              <div
                className="bone h-45 w-37 shrink-0 rounded-xl bg-white/12"
                key={index}
              />
            ))}
          </div>
          <div className="bone mb-3 h-14.5 w-44 rounded-lg bg-white/20" />
        </div>
      </div>
    </SkeletonRegion>
  );
}
