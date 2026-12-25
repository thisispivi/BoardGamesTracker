import "server-only";

import { eq } from "drizzle-orm";

import {
  type AppLocale,
  localeSchema,
  type ThemePreference,
  themePreferenceSchema,
} from "@/core";
import { db } from "@/server/db";
import { user } from "@/server/db/schema";

/** Account settings stored outside Better Auth's public session shape. */
export type UserPreferences = {
  currency: string;
  expansionsOpen: boolean;
  shareCollection: boolean;
  sharePrices: boolean;
  shareToken: string | null;
  shareWishlist: boolean;
};

/**
 * Reads settings that are not part of Better Auth's public session shape.
 *
 * @param userId - The authenticated user identifier.
 * @returns The user's display currency and library-sharing preferences.
 */
export async function getUserPreferences(
  userId: string,
): Promise<UserPreferences> {
  const [preferences] = await db
    .select({
      currency: user.currency,
      expansionsOpen: user.expansionsOpen,
      shareCollection: user.shareCollection,
      sharePrices: user.sharePrices,
      shareToken: user.shareToken,
      shareWishlist: user.shareWishlist,
    })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  return {
    currency: preferences?.currency ?? "EUR",
    expansionsOpen: preferences?.expansionsOpen ?? false,
    shareCollection: preferences?.shareCollection ?? false,
    sharePrices: preferences?.sharePrices ?? false,
    shareToken: preferences?.shareToken ?? null,
    shareWishlist: preferences?.shareWishlist ?? false,
  };
}

/** Language and appearance stored on an account, null until the owner picks one. */
type DisplayPreferences = {
  locale: AppLocale | null;
  theme: ThemePreference | null;
};

/**
 * Loads how an account wants to read messages that are rendered outside its browser.
 *
 * @param userId - The owning user's identifier.
 * @returns The stored language and appearance.
 */
export async function getDisplayPreferences(
  userId: string,
): Promise<DisplayPreferences> {
  const [stored] = await db
    .select({ locale: user.locale, theme: user.theme })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  return {
    locale: localeSchema.safeParse(stored?.locale).data ?? null,
    theme: themePreferenceSchema.safeParse(stored?.theme).data ?? null,
  };
}
