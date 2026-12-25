import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/atoms/PageHeader/PageHeader";
import { AccountSettingsCard } from "@/components/organisms/AccountSettingsCard/AccountSettingsCard";
import { ProfileCard } from "@/components/organisms/ProfileCard/ProfileCard";
import { getCollection } from "@/server/collection/library";
import { isMailConfigured } from "@/server/mail/config";
import { requireUser } from "@/server/session";

/**
 * Profile page metadata.
 *
 * @returns Localized metadata for the page.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("navigation");
  return { title: t("profile") };
}

/**
 * The signed-in account: picture, sign-in details, and leaving.
 *
 * @returns The rendered profile page.
 */
export default async function ProfilePage(): Promise<ReactNode> {
  const { user } = await requireUser();
  const [collection, t] = await Promise.all([
    getCollection(user.id),
    getTranslations("navigation"),
  ]);

  return (
    <>
      <PageHeader title={t("profile")} />
      <div className="grid max-w-265 items-start gap-3 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <ProfileCard
          collection={collection}
          email={user.email}
          image={user.image ?? null}
          name={user.name}
        />
        <AccountSettingsCard
          email={user.email}
          mailEnabled={isMailConfigured()}
        />
      </div>
    </>
  );
}
