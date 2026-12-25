import { z } from "zod";

/** Largest profile picture accepted, in bytes. The browser shrinks photos before sending them. */
export const maxProfilePictureBytes = 1024 * 1024;

/**
 * Validates the address of a profile picture.
 *
 * Only addresses the application writes itself are accepted: the account's own
 * upload, or a game cover already stored on this instance. Anything else in the
 * account's image field is ignored instead of being loaded by the browser.
 */
export const profileImageSchema = z
  .string()
  .regex(/^\/api\/(?:game-images|profile-picture)\/[0-9a-f]{64}$/);

/** Validates the outcome of a profile picture upload. */
export const profilePictureResponseSchema = z.object({
  error: z.string().max(500).optional(),
});
