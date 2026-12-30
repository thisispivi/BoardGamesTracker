"use server";

import "server-only";

import { and, eq, inArray, sql } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import {
  type BggCsvImport,
  type BggMetadata,
  booleanStringSchema,
  type CollectionActionState,
  editCollectionItemSchema,
  type GameSelection,
  itemIdSchema,
  libraryDestinationSchema,
  maxPortableItems,
  newEntryPurchaseSchema,
  purchaseCollectionItemSchema,
  type RemovedLibraryItem,
  removedLibraryItemSchema,
} from "@/core";
import { clearCollectionConfirmation } from "@/core";
import { writeAuditEvent } from "@/server/audit";
import { scrapeBggMetadata } from "@/server/bgg/scrape";
import { bggGameColumns } from "@/server/catalog/bggGameColumns";
import { ensureCatalogGames } from "@/server/catalog/ensureGames";
import {
  LibraryFullError,
  requireLibraryRoom,
} from "@/server/collection/capacity";
import { db } from "@/server/db";
import { collectionItems, gameImages, games } from "@/server/db/schema";
import { verifySelectionToken } from "@/server/discovery/selectionToken";
import { downloadBggImage } from "@/server/images/bggImage";
import { parseBggCollectionCsv } from "@/server/import/bggCsv";
import {
  revalidateAccountRoutes,
  revalidateLibraryRoutes,
} from "@/server/revalidate";
import { consumeRateLimit } from "@/server/security/rateLimit";
import { rateLimits } from "@/server/security/rateLimitPolicies";
import { requireUser } from "@/server/session";

/**
 * Inserts a missing catalog game while preserving existing shared records.
 *
 * Only the signed selection and BoardGameGeek metadata reach the shared
 * catalog; without metadata the row holds the selection and column defaults
 * until an administrator refreshes it.
 *
 * @param selection - The verified identity decoded from the selection token.
 * @param metadata - Validated BoardGameGeek metadata for the game.
 * @returns The stored game identifier and whether artwork was cached.
 */
async function upsertGame(
  selection: GameSelection,
  metadata?: BggMetadata,
): Promise<{ id: string; imageCached: boolean }> {
  const sourceUrl = metadata?.imageUrl ?? selection.imageUrl;
  const image = sourceUrl
    ? await downloadBggImage(sourceUrl).catch(() => null)
    : null;
  const values = {
    bggId: selection.bggId,
    name: selection.name,
    imageUrl: sourceUrl,
    thumbnailUrl: sourceUrl,
    imageChecksum: image?.checksum ?? null,
    ...(metadata && bggGameColumns(metadata)),
    yearPublished: metadata?.yearPublished ?? selection.yearPublished,
    isExpansion: metadata?.isExpansion ?? selection.isExpansion,
    updatedAt: new Date(),
  };
  const record = await db.transaction(async (transaction) => {
    if (image) {
      await transaction.insert(gameImages).values(image).onConflictDoNothing({
        target: gameImages.checksum,
      });
    }
    const [saved] = await transaction
      .insert(games)
      .values(values)
      .onConflictDoNothing({ target: games.bggId })
      .returning({ id: games.id });
    if (saved) return saved;
    const [existing] = await transaction
      .select({ id: games.id })
      .from(games)
      .where(eq(games.bggId, selection.bggId))
      .limit(1);
    return existing;
  });

  if (!record) {
    throw new Error("The game could not be saved.");
  }

  return { id: record.id, imageCached: Boolean(image) };
}

/**
 * Reads an uploaded CSV, turning an unparseable document into a null result.
 *
 * @param file - The uploaded collection export.
 * @returns The parsed import, or null when the document is not readable.
 */
async function readBggCollectionCsv(file: File): Promise<BggCsvImport | null> {
  try {
    return parseBggCollectionCsv(await file.text());
  } catch {
    return null;
  }
}

/**
 * Saves library changes, turning a full library into a null result.
 *
 * @param userId - Account whose library grows.
 * @param save - Insert that runs before the size is checked.
 * @returns What was saved, or null when nothing was because the library is full.
 */
async function saveWithinLimit<TResult>(
  userId: string,
  save: (
    transaction: Parameters<Parameters<typeof db.transaction>[0]>[0],
  ) => Promise<TResult>,
): Promise<TResult | null> {
  try {
    return await db.transaction(async (transaction) => {
      const saved = await save(transaction);
      await requireLibraryRoom(transaction, userId);
      return saved;
    });
  } catch (error) {
    if (error instanceof LibraryFullError) return null;
    throw error;
  }
}

/**
 * Imports owned games from a bounded official BoardGameGeek CSV export.
 *
 * The games catalog is shared by every account, so a game missing from it is
 * created only from BoardGameGeek's own metadata. Rows whose game is neither
 * in the catalog nor found on BoardGameGeek are skipped. Re-importing a game
 * keeps its stored rating and notes when the export leaves those cells blank,
 * and its played mark when BoardGameGeek has no logged plays.
 *
 * @param _previous - The previous server-action state.
 * @param formData - The submitted form data.
 * @returns The outcome of the validated import operation.
 */
export async function importBggCsvAction(
  _previous: CollectionActionState,
  formData: FormData,
): Promise<CollectionActionState> {
  const session = await requireUser();
  const t = await getTranslations();
  if (
    !consumeRateLimit(
      `collectionImport:${session.user.id}`,
      rateLimits.collectionImport,
    )
  ) {
    return {
      success: false,
      message: t("action.importRateLimited"),
    };
  }

  const file = formData.get("collection");
  if (
    !(file instanceof File) ||
    !file.name.toLowerCase().endsWith(".csv") ||
    file.size === 0 ||
    file.size > 5 * 1024 * 1024
  ) {
    return {
      success: false,
      message: t("action.chooseCsv"),
    };
  }

  const imported = await readBggCollectionCsv(file);
  if (!imported) {
    return {
      success: false,
      message: t("action.invalidCsv"),
    };
  }
  if (imported.games.length === 0) {
    return {
      success: false,
      message: t("action.noOwned"),
    };
  }

  const bggIds = imported.games.map((game) => game.bggId);
  const covers = await ensureCatalogGames(bggIds);
  const now = new Date();
  const importedCount = await saveWithinLimit(
    session.user.id,
    async (transaction) => {
      const savedGames = await transaction
        .select({ bggId: games.bggId, id: games.id })
        .from(games)
        .where(inArray(games.bggId, bggIds));
      const ids = new Map(savedGames.map((game) => [game.bggId, game.id]));
      const items = imported.games.flatMap((game) => {
        const gameId = ids.get(game.bggId);
        return gameId === undefined
          ? []
          : [
              {
                userId: session.user.id,
                gameId,
                hasPlayed: game.hasPlayed,
                owned: true,
                wishlist: false,
                personalRating: game.personalRating,
                notes: game.notes,
                updatedAt: now,
              },
            ];
      });
      if (items.length === 0) return 0;

      await transaction
        .insert(collectionItems)
        .values(items)
        .onConflictDoUpdate({
          target: [collectionItems.userId, collectionItems.gameId],
          set: {
            owned: true,
            wishlist: false,
            hasPlayed: sql`${collectionItems.hasPlayed} or excluded.has_played`,
            personalRating: sql`coalesce(excluded.personal_rating, ${collectionItems.personalRating})`,
            notes: sql`case when excluded.notes = '' then ${collectionItems.notes} else excluded.notes end`,
            updatedAt: now,
          },
        });
      return items.length;
    },
  );
  if (importedCount === null) {
    return {
      success: false,
      message: t("action.libraryFull", { count: maxPortableItems }),
    };
  }

  const notFound = imported.games.length - importedCount;
  await writeAuditEvent({
    actorId: session.user.id,
    action: "collection.csv_imported",
    targetType: "collection",
    metadata: {
      imported: importedCount,
      notFound,
      artwork: covers,
      skipped: imported.skipped,
      invalid: imported.invalid,
    },
  });
  revalidateLibraryRoutes();

  return {
    success: true,
    message: t("action.imported", {
      games: importedCount,
      artwork: covers,
      leftOut: imported.invalid + notFound,
    }),
  };
}

/**
 * Adds a discovered game to the collection or wishlist.
 *
 * A game already owned is left as it is, with its price and gifted flag; a
 * wished-for game moves into the collection.
 *
 * @param _previous - The previous server-action state.
 * @param formData - The submitted form data.
 * @returns The outcome of the authorized server action.
 */
export async function addGameAction(
  _previous: CollectionActionState,
  formData: FormData,
): Promise<CollectionActionState> {
  const session = await requireUser();
  const t = await getTranslations();
  if (!consumeRateLimit(`addGame:${session.user.id}`, rateLimits.addGame)) {
    return {
      success: false,
      message: t("action.addRateLimited"),
    };
  }

  const token = z.string().max(4_000).safeParse(formData.get("selectionToken"));
  const destination = libraryDestinationSchema.safeParse(
    formData.get("destination") ?? "collection",
  );
  const selection = token.success ? verifySelectionToken(token.data) : null;
  if (!selection || !destination.success) {
    return {
      success: false,
      message: t("action.chooseGame"),
    };
  }

  const details = newEntryPurchaseSchema.safeParse({
    moneySpent: formData.get("moneySpent"),
    gifted: formData.get("gifted"),
  });
  if (!details.success) {
    return {
      success: false,
      message: t("action.checkDetails"),
    };
  }

  const [existingOwned] = await db
    .select({ id: collectionItems.id })
    .from(collectionItems)
    .innerJoin(games, eq(collectionItems.gameId, games.id))
    .where(
      and(
        eq(collectionItems.userId, session.user.id),
        eq(games.bggId, selection.bggId),
        eq(collectionItems.owned, true),
      ),
    )
    .limit(1);
  if (existingOwned) {
    return { success: false, message: t("action.alreadyOwned") };
  }

  const [catalogGame] = await db
    .select({ id: games.id })
    .from(games)
    .where(eq(games.bggId, selection.bggId))
    .limit(1);
  const savedGame = catalogGame
    ? { ...catalogGame, imageCached: false }
    : await upsertGame(
        selection,
        (
          await scrapeBggMetadata([selection.bggId]).catch(
            () => new Map<number, BggMetadata>(),
          )
        ).get(selection.bggId),
      );
  const isWishlist = destination.data === "wishlist";
  const savedItems = await saveWithinLimit(session.user.id, (transaction) =>
    transaction
      .insert(collectionItems)
      .values({
        userId: session.user.id,
        gameId: savedGame.id,
        moneySpent: isWishlist ? 0 : details.data.moneySpent,
        gifted: isWishlist ? false : details.data.gifted,
        owned: !isWishlist,
        wishlist: isWishlist,
      })
      .onConflictDoUpdate({
        target: [collectionItems.userId, collectionItems.gameId],
        set: {
          moneySpent: isWishlist ? 0 : details.data.moneySpent,
          gifted: isWishlist ? false : details.data.gifted,
          owned: !isWishlist,
          wishlist: isWishlist,
          updatedAt: new Date(),
        },
        setWhere: eq(collectionItems.owned, false),
      })
      .returning({ id: collectionItems.id }),
  );
  if (!savedItems) {
    return {
      success: false,
      message: t("action.libraryFull", { count: maxPortableItems }),
    };
  }
  if (savedItems.length === 0) {
    return { success: false, message: t("action.alreadyOwned") };
  }
  await writeAuditEvent({
    actorId: session.user.id,
    action: isWishlist ? "wishlist.game_added" : "collection.game_added",
    targetType: "game",
    targetId: savedGame.id,
    metadata: {
      bggId: selection.bggId,
      imageCached: savedGame.imageCached,
    },
  });
  revalidateLibraryRoutes();
  return {
    success: true,
    message: t(isWishlist ? "action.wishlisted" : "action.added", {
      name: selection.name,
    }),
  };
}

/**
 * Updates user-owned collection details without mutating shared game data.
 *
 * @param _previous - The previous server-action state.
 * @param formData - The submitted form data.
 * @returns The outcome of the authorized server action.
 */
export async function updateCollectionItemAction(
  _previous: CollectionActionState,
  formData: FormData,
): Promise<CollectionActionState> {
  const session = await requireUser();
  const t = await getTranslations();
  const parsed = editCollectionItemSchema.safeParse({
    itemId: formData.get("itemId"),
    moneySpent: formData.get("moneySpent"),
    gifted: formData.get("gifted"),
    notes: formData.get("notes"),
    personalRating: formData.get("personalRating"),
  });
  if (!parsed.success) {
    return {
      success: false,
      message: t("action.checkDetails"),
    };
  }

  const [updated] = await db
    .update(collectionItems)
    .set({
      moneySpent: parsed.data.moneySpent,
      gifted: parsed.data.gifted,
      notes: parsed.data.notes,
      personalRating: parsed.data.personalRating,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(collectionItems.id, parsed.data.itemId),
        eq(collectionItems.userId, session.user.id),
      ),
    )
    .returning({ id: collectionItems.id });
  if (!updated) {
    return {
      success: false,
      message: t("action.itemMissing"),
    };
  }

  revalidateLibraryRoutes();
  return {
    success: true,
    message: t("action.gameUpdated"),
  };
}

/**
 * Removes one owned item after verifying it belongs to the current user.
 *
 * @param formData - The submitted form data.
 * @returns A promise that resolves when the operation completes.
 */
export async function removeGameAction(
  formData: FormData,
): Promise<RemovedLibraryItem | null> {
  const session = await requireUser();
  const itemId = itemIdSchema.parse(formData.get("itemId"));
  const [deleted] = await db
    .delete(collectionItems)
    .where(
      and(
        eq(collectionItems.id, itemId),
        eq(collectionItems.userId, session.user.id),
      ),
    )
    .returning();

  revalidateLibraryRoutes();
  return deleted ? removedLibraryItemSchema.parse(deleted) : null;
}

/**
 * Puts back an entry the account has just removed, exactly as it was.
 *
 * The entry comes back from the browser, so it is validated again and always
 * saved under the signed-in account and a new identifier: a caller choosing the
 * identifier could occupy one another account is about to restore. An entry
 * added again in the meantime is left alone.
 *
 * @param item - Entry returned by `removeGameAction`.
 * @returns A promise that resolves once the library routes are invalidated.
 */
export async function restoreGameAction(
  item: RemovedLibraryItem,
): Promise<void> {
  const session = await requireUser();
  const restored = removedLibraryItemSchema.parse(item);
  if (
    !consumeRateLimit(`restoreGame:${session.user.id}`, rateLimits.restoreGame)
  ) {
    throw new Error("Too many games were restored.");
  }
  const saved = await saveWithinLimit(session.user.id, (transaction) =>
    transaction
      .insert(collectionItems)
      .values({
        ...restored,
        id: crypto.randomUUID(),
        userId: session.user.id,
        wishlist: !restored.owned,
      })
      .onConflictDoNothing(),
  );
  if (!saved) throw new LibraryFullError();
  revalidateLibraryRoutes();
}

/**
 * Toggles a favorite after verifying collection ownership.
 *
 * @param formData - The submitted form data.
 * @returns A promise that resolves when the operation completes.
 */
export async function toggleFavoriteAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const itemId = itemIdSchema.parse(formData.get("itemId"));
  const favorite = booleanStringSchema.parse(formData.get("favorite"));
  await db
    .update(collectionItems)
    .set({ favorite, updatedAt: new Date() })
    .where(
      and(
        eq(collectionItems.id, itemId),
        eq(collectionItems.userId, session.user.id),
      ),
    );
  revalidateLibraryRoutes();
}

/**
 * Updates played status after verifying collection ownership.
 *
 * @param formData - Submitted item identity and next predicate value.
 * @returns A promise that resolves after affected library routes are invalidated.
 */
export async function togglePlayedAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const itemId = itemIdSchema.parse(formData.get("itemId"));
  const hasPlayed = booleanStringSchema.parse(formData.get("hasPlayed"));
  await db
    .update(collectionItems)
    .set({ hasPlayed, updatedAt: new Date() })
    .where(
      and(
        eq(collectionItems.id, itemId),
        eq(collectionItems.userId, session.user.id),
        eq(collectionItems.owned, true),
      ),
    );
  revalidateLibraryRoutes();
}

/**
 * Moves a wished-for game into the owned collection with its purchase price.
 *
 * @param _previous - The previous server-action state.
 * @param formData - The submitted form data.
 * @returns The outcome of the authorized server action.
 */
export async function moveWishlistToCollectionAction(
  _previous: CollectionActionState,
  formData: FormData,
): Promise<CollectionActionState> {
  const session = await requireUser();
  const t = await getTranslations();
  const parsed = purchaseCollectionItemSchema.safeParse({
    gifted: formData.get("gifted"),
    itemId: formData.get("itemId"),
    moneySpent: formData.get("moneySpent"),
  });
  if (!parsed.success) {
    return {
      success: false,
      message: t("action.checkDetails"),
    };
  }

  const [updated] = await db
    .update(collectionItems)
    .set({
      moneySpent: parsed.data.moneySpent,
      gifted: parsed.data.gifted,
      owned: true,
      wishlist: false,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(collectionItems.id, parsed.data.itemId),
        eq(collectionItems.userId, session.user.id),
        eq(collectionItems.wishlist, true),
      ),
    )
    .returning({ id: collectionItems.id });
  if (!updated) {
    return {
      success: false,
      message: t("action.itemMissing"),
    };
  }

  revalidateLibraryRoutes();
  return {
    success: true,
    message: t("action.movedToCollection"),
  };
}

/**
 * Permanently clears one library, leaving the other untouched.
 *
 * @param _previous - The previous server-action state.
 * @param formData - The submitted form data.
 * @returns The outcome of the authorized server action.
 */
export async function clearLibraryAction(
  _previous: CollectionActionState,
  formData: FormData,
): Promise<CollectionActionState> {
  const session = await requireUser();
  const t = await getTranslations();
  const library = libraryDestinationSchema.safeParse(
    formData.get("library") ?? "collection",
  );
  const confirmation = z
    .literal(clearCollectionConfirmation)
    .safeParse(formData.get("confirmation"));
  if (!confirmation.success || !library.success) {
    return {
      success: false,
      message: t("action.confirmClear", {
        confirmation: clearCollectionConfirmation,
      }),
    };
  }

  const isWishlist = library.data === "wishlist";
  const deleted = await db
    .delete(collectionItems)
    .where(
      and(
        eq(collectionItems.userId, session.user.id),
        isWishlist
          ? eq(collectionItems.wishlist, true)
          : eq(collectionItems.owned, true),
      ),
    )
    .returning({ id: collectionItems.id });
  if (deleted.length > 0) {
    await writeAuditEvent({
      actorId: session.user.id,
      action: isWishlist ? "wishlist.cleared" : "collection.cleared",
      targetType: library.data,
      metadata: { removed: deleted.length },
    });
  }
  revalidateAccountRoutes();
  return {
    success: true,
    message: t("action.cleared", { count: deleted.length }),
  };
}
