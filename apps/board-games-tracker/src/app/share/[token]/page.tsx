import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { Logo } from "@/components/atoms/Logo/Logo";
import { CollectionBrowser } from "@/components/organisms/CollectionBrowser/CollectionBrowser";
import type { LibraryGame } from "@/core";
import { getSharedLibrary } from "@/server/sharing/sharing";
import { moneyNumberFormat } from "@/utils/currency";

/** Properties supplied to the tokenized public-library route. */
type SharedLibraryPageProps = {
  params: Promise<{ token: string }>;
};

/**
 * Shared-library page metadata.
 *
 * @returns Localized metadata for the page.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("sharing.metaTitle"),
    robots: { index: false, follow: false },
  };
}

/** One shared list of games, and how to show what they cost. */
type SharedSectionProps = {
  currency: string;
  games: LibraryGame[];
  sharePrices: boolean;
  title: string;
};

/**
 * One read-only list with its search and filters.
 *
 * Expansions and spending are only named when the owner shared any; the number
 * of games already stands beside the title.
 *
 * @param root0 - Component properties.
 * @param root0.currency - Three-letter code used for prices.
 * @param root0.games - Shared library entries.
 * @param root0.sharePrices - Whether the owner chose to show prices.
 * @param root0.title - Heading of the list.
 * @returns The rendered section.
 */
async function SharedSection({
  currency,
  games,
  sharePrices,
  title,
}: SharedSectionProps): Promise<ReactNode> {
  const [format, t] = await Promise.all([
    getFormatter(),
    getTranslations("sharing"),
  ]);
  const expansions = games.filter((game) => game.isExpansion).length;
  const totals = [
    ...(expansions > 0
      ? [{ label: t("expansions"), value: format.number(expansions) }]
      : []),
    ...(sharePrices
      ? [
          {
            label: t("moneySpent"),
            value: format.number(
              games.reduce((total, game) => total + game.moneySpent, 0),
              moneyNumberFormat(currency),
            ),
          },
        ]
      : []),
  ];

  return (
    <section className="mt-10 first-of-type:mt-0">
      {totals.length > 0 ? (
        <dl className="mb-5 flex flex-wrap gap-x-10 gap-y-3 px-1">
          {totals.map((total) => (
            <div className="flex flex-col-reverse" key={total.label}>
              <dt className="text-muted-foreground">{total.label}</dt>
              <dd className="text-primary text-2xl font-bold tracking-tight">
                {total.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      <CollectionBrowser
        currency={currency}
        headingLevel="h2"
        source={{ games, kind: "shared" }}
        title={title}
      />
    </section>
  );
}

/**
 * Public, link-only view of a library someone chose to share.
 *
 * @param root0 - Props.
 * @param root0.params - Dynamic route parameters supplied by Next.js.
 * @returns The rendered shared library page.
 */
export default async function SharedLibraryPage({
  params,
}: SharedLibraryPageProps): Promise<ReactNode> {
  const [{ token }, t] = await Promise.all([params, getTranslations()]);
  const shared = await getSharedLibrary(token);
  if (!shared) {
    notFound();
  }

  return (
    <main className="settle mx-auto w-full max-w-370 px-3 pb-14 md:px-5">
      <header className="bg-side text-side-foreground my-3 grid gap-5 rounded-3xl p-5.5 md:my-5">
        <Logo className="justify-self-start" />
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight wrap-anywhere md:text-[2.375rem]">
          {t("sharing.ownerTitle", { name: shared.name })}
        </h1>
      </header>
      {shared.collection ? (
        <SharedSection
          currency={shared.currency}
          games={shared.collection}
          sharePrices={shared.sharePrices}
          title={t("navigation.collection")}
        />
      ) : null}
      {shared.wishlist ? (
        <SharedSection
          currency={shared.currency}
          games={shared.wishlist}
          sharePrices={shared.sharePrices}
          title={t("navigation.wishlist")}
        />
      ) : null}
    </main>
  );
}
