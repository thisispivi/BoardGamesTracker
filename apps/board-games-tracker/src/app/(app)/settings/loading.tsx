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
                className="flex h-11 items-center px-3 font-semibold lg:px-3.5 lg:text-[0.9375rem]"
                key={name}
              >
                {t(`settings.tabs.${name}`)}
              </p>
            ),
          )}
        </div>
        <div className="grid min-w-0 gap-3">
          <div className="bg-card h-55 rounded-2xl" />
          <div className="bg-card h-60 rounded-2xl" />
        </div>
      </div>
    </SkeletonRegion>
  );
}
