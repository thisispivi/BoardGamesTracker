import english from "@messages/en.json";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { DemoShowcase } from "@/components/templates/DemoShowcase/DemoShowcase";
import { type DemoView, demoViews } from "@/core";
import { createDemoLibrary } from "@/utils/demoLibrary";

/** Excludes paths outside the finite, server-free showcase. */
export const dynamicParams = false;

/**
 * Enumerates every page emitted by the static demo build.
 *
 * @returns The complete set of publicly browsable example pages.
 */
export function generateStaticParams(): { view: string }[] {
  return demoViews.map((view) => ({ view }));
}

/** English page titles matching the product's per-page metadata. */
const demoTitles: Record<DemoView, string> = {
  collection: english.collection.metaTitle,
  dashboard: english.navigation.dashboard,
  play: english.play.metaTitle,
  settings: english.settings.title,
  stats: english.stats.metaTitle,
  wishlist: english.wishlist.metaTitle,
};

/**
 * Titles each exported page like its product counterpart.
 *
 * @param root0 - The build-time route parameters.
 * @param root0.params - The requested showcase page name.
 * @returns The page title, or no metadata for an unknown name.
 */
export async function generateMetadata({
  params,
}: DemoPageProps): Promise<Metadata> {
  const { view } = await params;
  const selected = demoViews.find((candidate) => candidate === view);
  return selected ? { title: demoTitles[selected] } : {};
}

/** Build-time route parameters naming the showcase page. */
type DemoPageProps = {
  params: Promise<{ view: string }>;
};

/**
 * Renders one of the fictional account's statically exported product pages.
 *
 * @param root0 - The build-time route parameters.
 * @param root0.params - The requested showcase page name.
 * @returns The selected page, or the static not-found response for an unknown name.
 */
export default async function DemoPage({
  params,
}: DemoPageProps): Promise<ReactNode> {
  const { view } = await params;
  const selected = demoViews.find((candidate) => candidate === view);
  if (!selected) notFound();
  const basePath = process.env.NEXT_PUBLIC_DEMO_BASE_PATH ?? "";
  return (
    <DemoShowcase
      basePath={basePath}
      library={createDemoLibrary(basePath)}
      view={selected}
    />
  );
}
