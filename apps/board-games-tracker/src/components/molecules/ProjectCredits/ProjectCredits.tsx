import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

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
 * Names the author of the project and the third-party work it ships.
 *
 * @returns The author line and the credit list.
 */
export function ProjectCredits(): ReactNode {
  const t = useTranslations("links");
  return (
    <div className="text-muted-foreground grid gap-3 text-sm">
      <p>{t("author")}</p>
      <details>
        <summary className="cursor-pointer font-bold">{t("credits")}</summary>
        <ul className="mt-2 grid gap-1">
          {credits.map((credit) => (
            <li key={credit.name}>
              <a
                className="text-foreground underline underline-offset-2"
                href={credit.href}
                rel="noopener noreferrer"
                target="_blank"
              >
                {credit.name}
                <span className="sr-only"> {t("newTab")}</span>
              </a>
              {" · "}
              {t(credit.use)}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
