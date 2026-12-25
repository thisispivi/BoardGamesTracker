import { UserRound } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";

import { profileImageSchema } from "@/core";
import { cn } from "@/utils/cn";
import { getInitials } from "@/utils/initials";

/** Name and optional picture of the account, with sizing classes. */
type AvatarProps = {
  className?: string;
  image?: string | null | undefined;
  name: string;
};

/**
 * Round account badge showing the chosen picture, or the name's initials.
 *
 * The badge is decorative because the name is always rendered beside it or in
 * the control around it. An image address the application did not write itself
 * is ignored, and a name with no letters falls back to a person icon.
 */
export function Avatar({ className, image, name }: AvatarProps): ReactNode {
  const picture = profileImageSchema.safeParse(image);
  const initials = getInitials(name);

  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-accent text-accent-foreground relative grid size-9.5 shrink-0 place-items-center overflow-hidden rounded-full text-sm font-bold",
        className,
      )}
    >
      {picture.success ? (
        <Image
          alt=""
          className="object-cover"
          fill
          sizes="132px"
          src={picture.data}
          unoptimized
        />
      ) : (
        initials || <UserRound className="size-1/2" />
      )}
    </span>
  );
}
