import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/atoms/PageHeader/PageHeader";
import { SkeletonRegion } from "@/components/atoms/SkeletonRegion/SkeletonRegion";

/**
 * Outline of the settings while the saved preferences load.
 *
 * @returns The page outline.
 */
export default function Loading(): ReactNode {
  const t = useTranslations();
  return (
    <SkeletonRegion>
      <PageHeader title={t("settings.title")} />
      <div className="grid max-w-265 items-start gap-3 lg:grid-cols-[14.375rem_minmax(0,1fr)]">
        <div className="flex flex-wrap gap-1 lg:grid">
          {(["general", "sharing", "data", "clear", "about"] as const).map(
            (name) => (
              <p
                className="flex h-11 items-center gap-2 px-3 font-semibold lg:gap-3 lg:px-3.5 lg:text-[0.9375rem]"
                key={name}
              >
                <span className="bone size-4.75" />
                {t(`settings.tabs.${name}`)}
              </p>
            ),
          )}
        </div>
        <div className="grid min-w-0 gap-3">
          <div className="bg-card grid h-54.5 content-start gap-4 rounded-2xl p-5.5 lg:h-56.5">
            <div className="bone h-7 w-32" />
            <div className="bone h-32 rounded-lg" />
          </div>
          <div className="bg-card grid h-99 content-start gap-4 rounded-2xl p-5.5 md:h-60">
            <div className="bone h-11 rounded-lg" />
            <div className="bone h-11 rounded-lg" />
            <div className="bone h-11 rounded-lg" />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  );
}
