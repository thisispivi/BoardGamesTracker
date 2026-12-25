import { version } from "@package";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Tile } from "@/components/atoms/Tile/Tile";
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

/** Prefix of the logo and author picture in a statically deployed build. */
type AboutProjectProps = {
  assetBasePath?: string;
};

/**
 * The application with its version, its author, the project links, and the
 * third-party work it ships.
 */
export function AboutProject({
  assetBasePath = "",
}: AboutProjectProps): ReactNode {
  const t = useTranslations("links");
  return (
    <>
      <div className="bg-side text-side-foreground flex items-center gap-4.5 rounded-2xl p-5.5">
        <Image
          alt=""
          className="size-16 shrink-0 rounded-xl"
          height={64}
          src={`${assetBasePath}/logo.svg`}
          width={64}
        />
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xl leading-tight font-bold tracking-tight">
            Board Games Tracker
            <a
              className="rounded-md bg-white/13 px-2.25 py-0.5 text-[0.8125rem] font-semibold tracking-normal transition-colors hover:bg-white/24"
              href={releaseUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              v{version}
              <span className="sr-only"> {t("newTab")}</span>
            </a>
          </h2>
          <p className="mt-1.75 flex items-center gap-2.25">
            <Image
              alt=""
              className="size-8 shrink-0 rounded-full bg-white/13"
              height={64}
              src={`${assetBasePath}/author.png`}
              width={64}
            />
            {t("author")}
          </p>
        </div>
      </div>
      <Tile>
        <ProjectLinks />
        <h2 className="mt-5.5 text-lg font-bold tracking-tight">
          {t("credits")}
        </h2>
        <ul className="mt-2.5 grid gap-2 md:grid-cols-2">
          {credits.map((credit) => (
            <li key={credit.name}>
              <a
                className="group/credit bg-muted hover:bg-muted-strong flex h-full items-center justify-between gap-3 rounded-lg px-3.5 py-2.75 transition-colors"
                href={credit.href}
                rel="noopener noreferrer"
                target="_blank"
              >
                <span className="min-w-0">
                  <strong className="block font-bold">{credit.name}</strong>
                  <span className="text-muted-foreground block">
                    {t(credit.use)}
                  </span>
                </span>
                <span className="sr-only">{t("newTab")}</span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="text-primary size-4.75 shrink-0 transition-transform duration-280 group-hover/credit:translate-x-0.5 group-hover/credit:-translate-y-0.5"
                />
              </a>
            </li>
          ))}
        </ul>
      </Tile>
    </>
  );
}
