import { z } from "zod";

import {
  booleanStringSchema,
  gameDescriptionSchema,
  gameNameSchema,
  gameWeightRange,
  maxRating,
  passwordLengthRange,
  playerCountSchema,
  playtimeMinutesSchema,
  refineGameRanges,
  taxonomyListSchema,
  yearPublishedSchema,
} from "@/core/shared/shared.contract";

/** Validates a bounded account identifier. */
export const userIdSchema = z.string().min(1).max(128);

/** Validates a page number for a paginated administrator list view. */
export const adminPageSchema = z.number().int().positive().max(1_000_000);

/** Validates a bounded search term for a paginated administrator list view. */
export const adminSearchSchema = z.string().trim().max(200).catch("");

/** Validates an application role. */
export const roleSchema = z.enum(["user", "admin"]);

/** Validates the payload authenticated by a password-reset token. */
export const passwordResetTokenSchema = z.object({
  binding: z.string().min(1).max(64),
  expiresAt: z.number().int().positive(),
  issuerId: z.string().min(1).max(255),
  userId: z.string().min(1).max(255),
});

/** Validates a replacement password, matching the Better Auth policy. */
export const newPasswordSchema = z
  .string()
  .min(passwordLengthRange.min)
  .max(passwordLengthRange.max);

/** Validates administrator edits to shared board-game metadata. */
export const gameMetadataSchema = z
  .object({
    bggRating: z.coerce.number().min(0).max(maxRating).nullable(),
    categories: taxonomyListSchema.default(""),
    description: gameDescriptionSchema.default(""),
    families: taxonomyListSchema.default(""),
    gameId: z.uuid(),
    isExpansion: booleanStringSchema,
    maxPlayers: playerCountSchema,
    maxPlaytime: playtimeMinutesSchema,
    mechanics: taxonomyListSchema.default(""),
    minPlayers: playerCountSchema,
    minPlaytime: playtimeMinutesSchema,
    name: gameNameSchema,
    weight: z.coerce.number().min(0).max(gameWeightRange.max).nullable(),
    yearPublished: z.coerce.number().pipe(yearPublishedSchema).nullable(),
  })
  .superRefine(refineGameRanges);

/** Validates where a catalog refresh resumes: the last game processed, or null to start. */
export const catalogRefreshCursorSchema = z.uuid().nullable();
