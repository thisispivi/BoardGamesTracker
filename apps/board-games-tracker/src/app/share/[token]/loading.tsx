import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { LibraryPageSkeleton } from "@/components/organisms/LibraryPageSkeleton/LibraryPageSkeleton";

/**
 * Outline of a shared library while its games load.
 *
 * @returns The page outline.
 */
export default function Loading(): ReactNode {
  const t = useTranslations();
  return (
    <main className="mx-auto w-full max-w-370 px-3 pb-14 md:px-5">
      <div className="bg-side my-3 h-36 animate-pulse rounded-3xl md:my-5 md:h-40" />
      <LibraryPageSkeleton title={t("navigation.collection")} />
    </main>
  );
}
