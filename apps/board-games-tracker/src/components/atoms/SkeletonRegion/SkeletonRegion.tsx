import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

/** Page outline shown while the real content loads. */
type SkeletonRegionProps = {
  children: ReactNode;
};

/**
 * Announces that a page is loading and pulses the outline that stands in for it.
 *
 * The outline is decorative, so assistive technology only hears the message.
 */
export function SkeletonRegion({ children }: SkeletonRegionProps): ReactNode {
  const t = useTranslations("common");
  return (
    <div aria-busy="true" role="status">
      <span className="sr-only">{t("loading")}</span>
      <div aria-hidden="true" className="animate-pulse">
        {children}
      </div>
    </div>
  );
}
