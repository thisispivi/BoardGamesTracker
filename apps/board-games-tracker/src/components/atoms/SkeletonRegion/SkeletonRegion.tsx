import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

/** Page outline shown while the real content loads. */
type SkeletonRegionProps = {
  children: ReactNode;
};

/**
 * Announces that a page is loading beside the outline that stands in for it.
 *
 * Only `bone` elements pulse. Titles and tiles stay steady, so nothing changes
 * around them when the content arrives.
 *
 * The outline is decorative, so assistive technology only hears the message.
 */
export function SkeletonRegion({ children }: SkeletonRegionProps): ReactNode {
  const t = useTranslations("common");
  return (
    <div aria-busy="true" role="status">
      <span className="sr-only">{t("loading")}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}
