import { z } from "zod";

import {
  bggImageUrlSchema,
  emptyAsNull,
  gameDescriptionSchema,
  gameWeightRange,
  maxNotesLength,
  maxRating,
  moneySpentSchema,
  playerCountSchema,
  playtimeMinutesSchema,
  refineGameRanges,
  taxonomyListSchema,
  yearPublishedSchema,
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

/** Validates editable metadata supplied while adding a game. */
export const gameDetailsSchema = z
  .object({
    ...purchaseFields,
    categories: taxonomyListSchema,
    description: gameDescriptionSchema,
    families: taxonomyListSchema,
    imageUrl: emptyAsNull(bggImageUrlSchema),
    maxPlayers: playerCountSchema,
    maxPlaytime: playtimeMinutesSchema,
    mechanics: taxonomyListSchema,
    minPlayers: playerCountSchema,
    minPlaytime: playtimeMinutesSchema,
    weight: emptyAsNull(
      z.coerce.number().min(gameWeightRange.min).max(gameWeightRange.max),
    ),
    yearPublished: emptyAsNull(z.coerce.number().pipe(yearPublishedSchema)),
  })
  .superRefine(refineGameRanges)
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
