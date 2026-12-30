"use server";

import "server-only";

import { and, eq, ne, or, sql } from "drizzle-orm";
import { cookies, headers } from "next/headers";

import {
  currencySchema,
  expansionsOpenSchema,
  sharingSchema,
  themePreferenceSchema,
} from "@/core";
import { env } from "@/env";
import { isLocale } from "@/i18n/config";
import { writeAuditEvent } from "@/server/audit";
import { db } from "@/server/db";
import { user } from "@/server/db/schema";
import {
  revalidateAccountRoutes,
  revalidateAllRoutes,
  revalidateSettingsRoutes,
} from "@/server/revalidate";
import { rateLimitNetwork, resolveClientIp } from "@/server/security/clientIp";
import { consumeRateLimit } from "@/server/security/rateLimit";
import { rateLimits } from "@/server/security/rateLimitPolicies";
import { getSession, requireUser } from "@/server/session";
import { createShareToken } from "@/server/sharing/sharing";
import { oneYearSeconds } from "@/utils/duration";

/**
 * Persists a validated display locale in a same-site cookie.
 *
 * The action needs no session, so it is limited per client address: each call
 * invalidates the whole layout tree.
 *
 * @param formData - The submitted form data.
 * @returns A promise that resolves when the operation completes.
 */
export async function setLocaleAction(formData: FormData): Promise<void> {
  const locale = String(formData.get("locale") ?? "");
  if (!isLocale(locale)) {
    return;
  }
  const clientIp = resolveClientIp((await headers()).get("x-forwarded-for"));
  if (
    !consumeRateLimit(
      `locale:${clientIp ? rateLimitNetwork(clientIp) : "unknown"}`,
      rateLimits.localeChange,
    )
  ) {
    return;
  }

  (await cookies()).set("locale", locale, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: oneYearSeconds,
  });
  const session = await getSession();
  if (session) {
    await db
      .update(user)
      .set({ locale, updatedAt: new Date() })
      .where(eq(user.id, session.user.id));
  }
  revalidateAllRoutes();
}

/**
 * Stores the appearance the signed-in user picked, which emails follow too.
 *
 * @param formData - The submitted `theme`.
 * @returns A promise that resolves once the choice is stored, or at once for an unknown one.
 */
export async function setThemeAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const theme = themePreferenceSchema.safeParse(formData.get("theme"));
  if (!theme.success) return;

  await db
    .update(user)
    .set({ theme: theme.data, updatedAt: new Date() })
    .where(eq(user.id, session.user.id));
}

/**
 * Stores whether expansion lists start open on the signed-in user's collection.
 *
 * @param isOpen - Untrusted choice sent by the settings page.
 * @returns A promise that resolves once the choice is stored.
 */
export async function setExpansionsOpenAction(isOpen: unknown): Promise<void> {
  const session = await requireUser();
  const parsed = expansionsOpenSchema.safeParse(isOpen);
  if (!parsed.success) return;

  await db
    .update(user)
    .set({ expansionsOpen: parsed.data, updatedAt: new Date() })
    .where(eq(user.id, session.user.id));
  revalidateAccountRoutes();
}

/**
 * Persists the signed-in user's ISO 4217 display currency.
 *
 * Every library page formats prices in this currency, so all of them are
 * revalidated along with the settings page.
 *
 * @param formData - The submitted form data.
 * @returns A promise that resolves when the operation completes.
 */
export async function setCurrencyAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const parsed = currencySchema.safeParse(formData.get("currency"));
  if (!parsed.success) {
    return;
  }

  await db
    .update(user)
    .set({ currency: parsed.data, updatedAt: new Date() })
    .where(eq(user.id, session.user.id));
  revalidateAccountRoutes();
}

/**
 * Spends one sharing change, or fails the action once too many were made.
 *
 * @param userId - Account changing what it shares.
 */
function requireSharingAllowance(userId: string): void {
  if (!consumeRateLimit(`sharingChange:${userId}`, rateLimits.sharingChange)) {
    throw new Error("Too many sharing changes.");
  }
}

/**
 * Persists which libraries the signed-in user shares, and whether prices show.
 *
 * Unchecked checkboxes are absent from the payload, so every flag is read as an
 * explicit boolean. Enabling sharing mints a token when the account has none;
 * turning everything off clears it, which permanently breaks any old link.
 *
 * @param formData - The submitted form data.
 * @returns A promise that resolves when the operation completes.
 */
export async function setSharingAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const parsed = sharingSchema.safeParse({
    shareCollection: formData.get("shareCollection") === "on",
    sharePrices: formData.get("sharePrices") === "on",
    shareWishlist: formData.get("shareWishlist") === "on",
  });
  if (!parsed.success) {
    return;
  }
  requireSharingAllowance(session.user.id);

  const sharesAnything =
    parsed.data.shareCollection || parsed.data.shareWishlist;
  const [changed] = await db
    .update(user)
    .set({
      ...parsed.data,
      shareToken: sharesAnything
        ? sql`coalesce(${user.shareToken}, ${createShareToken()})`
        : null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(user.id, session.user.id),
        or(
          ne(user.shareCollection, parsed.data.shareCollection),
          ne(user.sharePrices, parsed.data.sharePrices),
          ne(user.shareWishlist, parsed.data.shareWishlist),
        ),
      ),
    )
    .returning({ id: user.id });
  if (changed) {
    await writeAuditEvent({
      actorId: session.user.id,
      action: "settings.sharing_updated",
      targetType: "user",
      targetId: session.user.id,
      metadata: parsed.data,
    });
  }
  revalidateSettingsRoutes();
}

/**
 * Returns the current sharing token, creating one for an already shared library.
 *
 * An account that already holds a token is answered by a read, so repeatedly
 * copying a link does not rewrite the row. Creation stays a single conditional
 * statement, so two concurrent callers cannot mint two tokens.
 *
 * @returns The active sharing token, or null when sharing is disabled.
 */
export async function getShareTokenAction(): Promise<string | null> {
  const session = await requireUser();
  const [current] = await db
    .select({
      shareCollection: user.shareCollection,
      shareToken: user.shareToken,
      shareWishlist: user.shareWishlist,
    })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);
  if (!current || (!current.shareCollection && !current.shareWishlist)) {
    return null;
  }
  if (current.shareToken) return current.shareToken;

  const token = createShareToken();
  const [updated] = await db
    .update(user)
    .set({
      shareToken: sql`coalesce(${user.shareToken}, ${token})`,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(user.id, session.user.id),
        or(eq(user.shareCollection, true), eq(user.shareWishlist, true)),
      ),
    )
    .returning({ shareToken: user.shareToken });
  if (!updated) return null;
  if (updated.shareToken !== token) return updated.shareToken;
  await writeAuditEvent({
    actorId: session.user.id,
    action: "settings.share_token_created",
    targetType: "user",
    targetId: session.user.id,
  });
  revalidateSettingsRoutes();
  return token;
}

/**
 * Replaces the share token, revoking every link handed out so far.
 *
 * An account that shares nothing holds no token, so rotation only applies to
 * an account that is actually sharing a library.
 *
 * @returns The new token, or null when the account is not sharing anything.
 */
export async function regenerateShareTokenAction(): Promise<string | null> {
  const session = await requireUser();
  requireSharingAllowance(session.user.id);
  const [updated] = await db
    .update(user)
    .set({ shareToken: createShareToken(), updatedAt: new Date() })
    .where(
      and(
        eq(user.id, session.user.id),
        or(eq(user.shareCollection, true), eq(user.shareWishlist, true)),
      ),
    )
    .returning({ shareToken: user.shareToken });
  if (!updated) {
    return null;
  }

  await writeAuditEvent({
    actorId: session.user.id,
    action: "settings.share_token_rotated",
    targetType: "user",
    targetId: session.user.id,
  });
  revalidateSettingsRoutes();
  return updated.shareToken;
}
