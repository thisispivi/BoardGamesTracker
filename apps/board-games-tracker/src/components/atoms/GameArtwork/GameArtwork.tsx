import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

/** Game identity, artwork, and presentation of one box cover. */
type GameArtworkProps = {
  className?: string;
  decorative?: boolean;
  eager?: boolean;
  imageClassName?: string;
  imageUrl: string | null;
  name: string;
  sizes?: string;
};

/**
 * Responsive game-box artwork that falls back to the title on a solid tile.
 *
 * A decorative cover sits beside its own title or inside a labelled control, so
 * it is hidden from assistive technology instead of repeating the name.
 */
export function GameArtwork({
  className,
  decorative = false,
  eager = false,
  imageClassName,
  imageUrl,
  name,
  sizes = "(max-width: 768px) 30vw, 200px",
}: GameArtworkProps): ReactNode {
  const t = useTranslations();
  return (
    <span
      aria-hidden={decorative ? "true" : undefined}
      className={cn(
        "bg-muted @container relative block aspect-square overflow-hidden rounded-lg",
        className,
      )}
    >
      {imageUrl ? (
        <Image
          alt={decorative ? "" : t("game.artworkAlt", { name })}
          className={cn("object-cover", imageClassName)}
          fill
          loading={eager ? "eager" : "lazy"}
          sizes={sizes}
          src={imageUrl}
        />
      ) : (
        <span className="bg-primary text-primary-foreground absolute inset-0 grid place-items-center p-1.5 text-center">
          <span className="line-clamp-4 text-[clamp(0.5rem,12cqw,1.125rem)] leading-tight font-bold wrap-anywhere">
            {name}
          </span>
        </span>
      )}
    </span>
  );
}
