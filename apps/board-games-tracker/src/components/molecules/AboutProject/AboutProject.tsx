import { version } from "@package";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { ProjectLinks } from "@/components/molecules/ProjectLinks/ProjectLinks";

/** The release of the running version. */
const releaseUrl = `https://github.com/thisispivi/BoardGamesTracker/releases/tag/v${version}`;

/** Third-party work the application ships, matching the README credits. */
const credits = [
  { name: "Lucide", href: "https://lucide.dev/license", use: "icons" },
  {
    name: "circle-flags",
    href: "https://github.com/HatScripts/circle-flags",
    use: "flags",
  },
  { name: "BoardGameGeek", href: "https://boardgamegeek.com/", use: "bgg" },
] as const;

/**
 * The About card's body: the application with its version, its author, the
 * project links and the third-party work it ships.
 *
 * @returns The hero, the links and the credit list.
 */
export function AboutProject(): ReactNode {
  const t = useTranslations();
  return (
    <div className="grid gap-5 text-sm">
      <div className="from-accent/20 to-muted flex flex-wrap items-center gap-4 rounded-xl bg-linear-to-br to-70% p-4">
        <Image
          alt=""
          aria-hidden="true"
          className="size-12 shrink-0"
          height={64}
          src="/logo.svg"
          width={64}
        />
        <div className="grid min-w-0 flex-1 basis-44 gap-2">
          <p className="font-display flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-bold">
            Board Games Tracker
            <a
              className="bg-card text-muted-foreground rounded-full px-2 py-0.5 text-xs font-medium"
              href={releaseUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              v{version}
              <span className="sr-only"> {t("links.newTab")}</span>
            </a>
          </p>
          <p className="text-muted-foreground flex items-center gap-2">
            <Image
              alt=""
              className="bg-card size-8 shrink-0 rounded-full border"
              height={64}
              src="/author.png"
              width={64}
            />
            {t("links.author")}
          </p>
        </div>
      </div>
      <ProjectLinks />
      <div className="grid gap-2">
        <h3 className="font-bold">{t("links.credits")}</h3>
        <ul className="grid gap-2 sm:grid-cols-2">
          {credits.map((credit) => (
            <li key={credit.name}>
              <a
                className="bg-muted hover:bg-muted/70 flex h-full items-center gap-3 rounded-lg px-3 py-2.5 transition"
                href={credit.href}
                rel="noopener noreferrer"
                target="_blank"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{credit.name}</span>
                  <span className="text-muted-foreground block">
                    {t(`links.${credit.use}`)}
                  </span>
                </span>
                <span className="sr-only">{t("links.newTab")}</span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="text-muted-foreground size-4 shrink-0"
                />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
