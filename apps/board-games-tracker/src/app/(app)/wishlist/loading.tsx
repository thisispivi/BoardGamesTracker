import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { LibraryPageSkeleton } from "@/components/organisms/LibraryPageSkeleton/LibraryPageSkeleton";

/**
 * Outline of the wishlist while its games load.
 *
 * @returns The page outline.
 */
export default function Loading(): ReactNode {
  const t = useTranslations();
  return <LibraryPageSkeleton title={t("wishlist.title")} />;
}
