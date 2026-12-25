import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { LibraryPageSkeleton } from "@/components/organisms/LibraryPageSkeleton/LibraryPageSkeleton";

/**
 * Outline of the collection while its games load.
 *
 * @returns The page outline.
 */
export default function Loading(): ReactNode {
  const t = useTranslations();
  return <LibraryPageSkeleton title={t("collection.title")} />;
}
