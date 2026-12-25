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
        <div className="bg-side grid h-99 content-start justify-items-center gap-4 rounded-3xl pt-7">
          <div className="size-33 rounded-full bg-white/15" />
          <div className="h-7 w-40 rounded-lg bg-white/15" />
          <div className="h-4 w-52 rounded-md bg-white/10" />
        </div>
        <div className="grid min-w-0 gap-3">
          <div className="bg-card h-36 rounded-2xl" />
          <div className="bg-card h-56 rounded-2xl" />
          <div className="bg-card h-26 rounded-2xl" />
        </div>
      </div>
    </SkeletonRegion>
  );
}
