import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/atoms/PageHeader/PageHeader";
import { SkeletonRegion } from "@/components/atoms/SkeletonRegion/SkeletonRegion";

/**
 * Outline of the profile while the account loads.
 *
 * @returns The page outline.
 */
export default function Loading(): ReactNode {
  const t = useTranslations();
  return (
    <SkeletonRegion>
      <PageHeader title={t("navigation.profile")} />
      <div className="grid max-w-265 items-start gap-3 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="bg-side grid h-97 content-start justify-items-center gap-4 rounded-3xl pt-7">
          <div className="bone size-33 rounded-full bg-white/15" />
          <div className="bone h-7 w-40 bg-white/15" />
          <div className="bone h-4 w-52 bg-white/10" />
        </div>
        <div className="grid min-w-0 gap-3">
          <div className="bg-card grid h-50 content-start gap-4 rounded-2xl p-5.5 md:h-46">
            <div className="bone h-6 w-24" />
            <div className="bone h-11 rounded-lg" />
          </div>
          <div className="bg-card grid h-82 content-start gap-4 rounded-2xl p-5.5 md:h-62">
            <div className="bone h-6 w-32" />
            <div className="bone h-11 rounded-lg" />
          </div>
          <div className="bg-card grid h-46 content-start gap-4 rounded-2xl p-5.5 md:h-28">
            <div className="bone h-6 w-40" />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  );
}
