import { Dices } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/atoms/Button/Button";
import { HomeShelf } from "@/components/organisms/HomeShelf/HomeShelf";
import { ShelfPulse } from "@/components/organisms/ShelfPulse/ShelfPulse";
import type { HomeSummary } from "@/core";
import { cn } from "@/utils/cn";

/** Name in the greeting, library snapshot, and the ways to start a shelf. */
type HomeOverviewProps = {
  currency: string;
  emptyActions?: ReactNode;
  firstName: string;
  readOnly?: boolean;
  summary: HomeSummary;
};

/**
 * Home page: tonight's question, the shelf of games, and a few totals.
 *
 * An empty library shows how to add the first games instead.
 */
export function HomeOverview({
  currency,
  emptyActions,
  firstName,
  readOnly = false,
  summary,
}: HomeOverviewProps): ReactNode {
  const t = useTranslations("dashboard");
  const hasCollection = summary.baseGames + summary.expansions > 0;

  if (!hasCollection && summary.wishlistGames === 0) {
    return (
      <section className="bg-side text-side-foreground animate-enter grid min-h-[min(36rem,80dvh)] content-center justify-items-center gap-4 rounded-3xl px-6 py-14 text-center">
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-balance md:text-[2.375rem]">
          {t("emptyTitle", { name: firstName })}
        </h1>
        <p className="max-w-[46ch] text-base">{t("emptyBody")}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {emptyActions}
        </div>
      </section>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3.5 md:mb-5">
        <h1 className="text-primary text-[1.75rem] leading-tight font-bold tracking-tight text-balance md:text-[2.375rem]">
          {t("title", { name: firstName })}
        </h1>
        {hasCollection ? (
          <Link
            className={cn(buttonVariants({ size: "lg" }), "max-md:w-full")}
            href="/play"
          >
            <Dices aria-hidden="true" />
            {t("pickGame")}
          </Link>
        ) : null}
      </div>
      <HomeShelf currency={currency} readOnly={readOnly} summary={summary} />
      {hasCollection ? (
        <ShelfPulse currency={currency} summary={summary} />
      ) : null}
    </>
  );
}
