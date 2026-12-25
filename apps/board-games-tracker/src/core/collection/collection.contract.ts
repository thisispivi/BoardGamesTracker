import { z } from "zod";

import {
  emptyAsNull,
  maxNotesLength,
  maxRating,
  moneySpentSchema,
} from "@/core/shared/shared.contract";

/** Word the user types to confirm clearing a whole library. */
export const clearCollectionConfirmation = "DELETE";

/** Validates a collection-item identifier. */
export const itemIdSchema = z.uuid();

/**
 * Reads the gifted checkbox, which is absent from the form when unchecked.
 *
 * A missing or blank value therefore means not gifted, unlike the required
 * Boolean fields that reject anything but an explicit `true` or `false`.
 */
const giftedSchema = z
  .enum(["true", "false"])
  .nullish()
  .transform((value) => value === "true");

/** Purchase fields every owned entry carries, as a form submits them. */
const purchaseFields = {
  gifted: giftedSchema,
  moneySpent: z.coerce.number().pipe(moneySpentSchema),
};

/**
 * Records no price for a gift, whatever the form sent alongside the checkbox.
 *
 * @param item - Parsed fields carrying the gifted flag and the submitted price.
 * @returns The same fields with the price cleared when the entry is a gift.
 */
function clearGiftedSpend<
  TItem extends { gifted: boolean; moneySpent: number },
>(item: TItem): TItem {
  return { ...item, moneySpent: item.gifted ? 0 : item.moneySpent };
}

/**
 * Validates the purchase recorded while adding a game.
 *
 * The form carries no game metadata: the shared catalog is filled only from
 * the signed selection and BoardGameGeek.
 */
export const newEntryPurchaseSchema = z
  .object(purchaseFields)
  .transform(clearGiftedSpend);

/** Validates user-owned collection fields. */
export const editCollectionItemSchema = z
  .object({
    ...purchaseFields,
    itemId: itemIdSchema,
    notes: z.string().trim().max(maxNotesLength),
    personalRating: emptyAsNull(z.coerce.number().min(0).max(maxRating)),
  })
  .transform(clearGiftedSpend);

/** Validates the purchase recorded when a wished-for game joins the collection. */
export const purchaseCollectionItemSchema = z
  .object({ ...purchaseFields, itemId: itemIdSchema })
  .transform(clearGiftedSpend);

/** Validates the collection destination selected by the user. */
export const libraryDestinationSchema = z.enum(["collection", "wishlist"]);

/**
 * Validates an entry that was just removed, so that it can be put back.
 *
 * It holds only the account's own data about the game. The account itself is
 * never part of it and always comes from the session.
 */
export const removedLibraryItemSchema = z.object({
  createdAt: z.date(),
  favorite: z.boolean(),
  gameId: z.uuid(),
  gifted: z.boolean(),
  hasPlayed: z.boolean(),
  id: itemIdSchema,
  moneySpent: moneySpentSchema,
  notes: z.string().max(maxNotesLength),
  owned: z.boolean(),
  personalRating: z.number().min(0).max(maxRating).nullable(),
});

/** Entry returned by a removal and accepted back by its undo. */
export type RemovedLibraryItem = z.infer<typeof removedLibraryItemSchema>;
