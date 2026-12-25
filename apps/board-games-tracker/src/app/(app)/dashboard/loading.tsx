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
        <div className="bone h-17.5 w-140 max-w-full rounded-lg md:h-12" />
        <div className="bone h-13.5 w-full rounded-lg md:w-44" />
      </div>
      <div className="bg-side rounded-3xl p-3 md:p-4">
        <div className="h-15.5 rounded-lg bg-white/10 md:h-11 lg:max-w-160" />
        <div className="grid grid-cols-4 gap-3.5 px-1 py-5 md:flex md:min-h-71.5 md:items-end md:justify-center md:gap-5 md:px-4 md:pt-7 md:pb-5.5">
          {Array.from({ length: homeShelfSize }, (_, index) => (
            <div
              className="bone aspect-5/6 bg-white/12 md:max-w-41 md:flex-[0_1_10.25rem]"
              key={index}
            />
          ))}
        </div>
        <div className="bg-card flex h-35 items-center rounded-2xl px-5 md:h-19">
          <div className="bone h-6 w-48" />
        </div>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-[1.25fr_1fr_1fr]">
        <div className="bg-card h-37 rounded-2xl p-5.5 md:col-span-2 xl:col-span-1 xl:h-43">
          <div className="bone h-8 w-48" />
        </div>
        {["games", "spent"].map((name) => (
          <div
            className="bg-card grid h-24.5 content-center rounded-2xl p-5.5 xl:h-43"
            key={name}
          >
            <div className="bone h-10 w-32" />
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}
