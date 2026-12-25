import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/atoms/PageHeader/PageHeader";
import { SkeletonRegion } from "@/components/atoms/SkeletonRegion/SkeletonRegion";

/**
 * Outline of the administration page while accounts and activity load.
 *
 * @returns The page outline.
 */
export default function Loading(): ReactNode {
  const t = useTranslations();
  return (
    <SkeletonRegion>
      <PageHeader title={t("admin.title")}>
        <div className="bone h-11 w-full rounded-lg md:w-115" />
      </PageHeader>
      <div className="grid gap-3">
        <div className="grid gap-3 md:grid-cols-3">
          {(["users", "items", "service"] as const).map((name) => (
            <div className="bg-card h-25 rounded-2xl px-5.5 py-4.5" key={name}>
              <p className="font-semibold">{t(`admin.${name}`)}</p>
              <div className="bone mt-2 h-8 w-16" />
            </div>
          ))}
        </div>
        <div className="bg-card h-92 rounded-2xl p-4.5 md:h-64 md:px-6 md:py-5.5">
          <h2 className="text-lg font-bold tracking-tight">
            {t("admin.access")}
          </h2>
        </div>
      </div>
    </SkeletonRegion>
  );
}
