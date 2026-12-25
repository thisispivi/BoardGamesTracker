import type { ReactNode } from "react";

import { SkeletonRegion } from "@/components/atoms/SkeletonRegion/SkeletonRegion";
import { homeShelfSize } from "@/utils/homeSummary";

/**
 * Outline of the home page while the library snapshot loads.
 *
 * @returns The page outline.
 */
export default function Loading(): ReactNode {
  return (
    <SkeletonRegion>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3.5 md:mb-5">
        <div className="bg-muted-strong h-9 w-120 max-w-full rounded-lg md:h-12" />
        <div className="bg-muted-strong h-12.5 w-full rounded-lg md:w-44" />
      </div>
      <div className="bg-side rounded-3xl p-3 md:p-4">
        <div className="h-15.5 rounded-lg bg-white/10 md:h-11 lg:max-w-160" />
        <div className="grid grid-cols-4 gap-3.5 px-1 py-5 md:flex md:min-h-70 md:items-end md:justify-center md:gap-5 md:px-4 md:pt-7 md:pb-5.5">
          {Array.from({ length: homeShelfSize }, (_, index) => (
            <div
              className="aspect-5/6 rounded-md bg-white/12 md:max-w-41 md:flex-[0_1_10.25rem]"
              key={index}
            />
          ))}
        </div>
        <div className="h-32 rounded-2xl bg-white/20 md:h-19" />
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-[1.25fr_1fr_1fr]">
        <div className="bg-card h-40 rounded-2xl md:col-span-2 xl:col-span-1" />
        <div className="bg-card h-27 rounded-2xl xl:h-40" />
        <div className="bg-card h-27 rounded-2xl xl:h-40" />
      </div>
    </SkeletonRegion>
  );
}
