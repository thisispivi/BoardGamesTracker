import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/atoms/PageHeader/PageHeader";
import { GamePicker } from "@/components/organisms/GamePicker/GamePicker";
import { getCollection } from "@/server/collection/library";
import { requireUser } from "@/server/session";

/**
 * Game picker page metadata.
 *
 * @returns Localized metadata for the page.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("play.metaTitle") };
}

/**
 * Filtered, animated game-night randomizer.
 *
 * @returns The rendered play page.
 */
export default async function PlayPage(): Promise<ReactNode> {
  const session = await requireUser();
  const [collection, t] = await Promise.all([
    getCollection(session.user.id),
    getTranslations(),
  ]);

  return (
    <>
      <PageHeader
        description={t("play.description")}
        eyebrow={t("play.eyebrow")}
        title={t("play.title")}
      />
      <GamePicker games={collection} />
    </>
  );
}
