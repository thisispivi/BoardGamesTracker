"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

/** Element that holds the page content. */
type SkipLinkProps = {
  targetId: string;
};

/**
 * Link that appears on the first Tab and moves focus past the navigation.
 *
 * It moves focus itself instead of following the fragment, because pages with
 * tabs keep the open tab there.
 */
export function SkipLink({ targetId }: SkipLinkProps): ReactNode {
  const t = useTranslations("nav");

  return (
    <a
      className="bg-foreground text-background sr-only z-50 rounded-lg px-4 py-2.5 font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-4 focus:py-2.5"
      href={`#${targetId}`}
      onClick={(event) => {
        event.preventDefault();
        document.getElementById(targetId)?.focus();
      }}
    >
      {t("skip")}
    </a>
  );
}
