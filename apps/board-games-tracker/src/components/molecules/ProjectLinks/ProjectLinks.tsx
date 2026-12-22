import { CodeXml, Globe, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

/** The public demo of the application. */
const demoUrl = "https://demo.boardgames.pivi.dev/";

/** Canonical public location of this project's source code. */
const repositoryUrl = "https://github.com/thisispivi/BoardGamesTracker";

/** The maintainer's GitHub profile. */
const profileUrl = "https://github.com/thisispivi";

/** Canonical public location of the maintainer's own links page. */
const maintainerUrl = "https://linktree.pivi.dev/";

/** Shared presentation of one external-link pill. */
const linkClassName =
  "hover:bg-muted hover:border-accent/50 flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition";

/**
 * Draws the GitHub mark, which Lucide no longer ships as a brand icon.
 *
 * @returns A decorative GitHub logo sized like the surrounding icons.
 */
function GithubMark(): ReactNode {
  return (
    <svg
      aria-hidden="true"
      className="text-muted-foreground size-4 shrink-0"
      fill="currentColor"
      role="presentation"
      viewBox="0 0 16 16"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

/** Placement of the external project links. */
type ProjectLinksProps = {
  className?: string;
};

/**
 * Links out to the source code and to the maintainer's profile and page.
 *
 * Every destination is a third-party origin, so each opens in a new context
 * without passing the current document as a referrer.
 *
 * @returns The rendered external project links.
 */
export function ProjectLinks({ className }: ProjectLinksProps): ReactNode {
  const t = useTranslations("links");
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      <a
        className={linkClassName}
        href={demoUrl}
        rel="noopener noreferrer"
        target="_blank"
      >
        <Globe
          aria-hidden="true"
          className="text-muted-foreground size-4 shrink-0"
        />
        {t("demo")}
        <span className="sr-only">{t("newTab")}</span>
      </a>
      <a
        className={linkClassName}
        href={repositoryUrl}
        rel="noopener noreferrer"
        target="_blank"
      >
        <CodeXml
          aria-hidden="true"
          className="text-muted-foreground size-4 shrink-0"
        />
        {t("repository")}
        <span className="sr-only">{t("newTab")}</span>
      </a>
      <a
        className={linkClassName}
        href={profileUrl}
        rel="noopener noreferrer"
        target="_blank"
      >
        <GithubMark />
        {t("profile")}
        <span className="sr-only">{t("newTab")}</span>
      </a>
      <a
        className={linkClassName}
        href={maintainerUrl}
        rel="noopener noreferrer"
        target="_blank"
      >
        <UserRound
          aria-hidden="true"
          className="text-muted-foreground size-4 shrink-0"
        />
        {t("maintainer")}
        <span className="sr-only">{t("newTab")}</span>
      </a>
    </div>
  );
}
