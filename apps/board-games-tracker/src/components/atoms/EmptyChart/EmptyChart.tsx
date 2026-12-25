"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

/**
 * Localized empty state for chart panels without enough source data.
 *
 * @returns A localized empty state for charts without source data.
 */
export function EmptyChart(): ReactNode {
  const t = useTranslations();
  return (
    <div className="text-muted-foreground grid h-full min-h-32 place-items-center text-center">
      {t("stats.noData")}
    </div>
  );
}
