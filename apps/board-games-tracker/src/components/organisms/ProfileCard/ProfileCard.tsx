"use client";

import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { CountUp } from "@/components/atoms/CountUp/CountUp";
import { SignOutButton } from "@/components/molecules/SignOutButton/SignOutButton";
import { ProfilePictureDialog } from "@/components/organisms/ProfilePictureDialog/ProfilePictureDialog";
import type { LibraryGame } from "@/core";
import { profileImageSchema } from "@/core";

/** Account identity and the collection it owns. */
type ProfileCardProps = {
  collection: LibraryGame[];
  email: string;
  image: string | null;
  name: string;
};

/**
 * Who is signed in: picture, name, a few counts, and the way out.
 */
export function ProfileCard({
  collection,
  email,
  image,
  name,
}: ProfileCardProps): ReactNode {
  const format = useFormatter();
  const t = useTranslations("profile");
  const counts = [
    {
      label: t("games"),
      value: collection.filter((game) => !game.isExpansion).length,
    },
    {
      label: t("favorites"),
      value: collection.filter((game) => game.favorite).length,
    },
    {
      label: t("gifts"),
      value: collection.filter((game) => game.gifted).length,
    },
  ];
  const covers = collection.flatMap(({ id, imageUrl, name: title }) =>
    imageUrl && profileImageSchema.safeParse(imageUrl).success
      ? [{ id, imageUrl, name: title }]
      : [],
  );

  return (
    <section className="bg-side text-side-foreground grid justify-items-center rounded-3xl px-5.5 pt-7 pb-5.5 text-center">
      <div className="relative">
        <Avatar className="size-33 text-[2.75rem]" image={image} name={name} />
        <ProfilePictureDialog covers={covers} image={image} name={name} />
      </div>
      <h2 className="mt-4 text-2xl leading-tight font-bold tracking-tight wrap-anywhere">
        {name}
      </h2>
      <p className="max-w-full truncate">{email}</p>
      <dl className="my-5.5 grid w-full grid-cols-3 gap-2">
        {counts.map((count) => (
          <div className="flex flex-col-reverse" key={count.label}>
            <dt className="text-[0.8125rem] leading-tight">{count.label}</dt>
            <dd className="text-2xl font-bold tracking-tight">
              <CountUp
                format={(value) => format.number(Math.round(value))}
                value={count.value}
              />
            </dd>
          </div>
        ))}
      </dl>
      <SignOutButton />
    </section>
  );
}
