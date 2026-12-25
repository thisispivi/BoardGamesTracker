"use server";

import "server-only";

import { itemIdSchema } from "@/core";
import {
  chooseCoverPicture,
  removeProfilePicture,
} from "@/server/profile/picture";
import { revalidateAllRoutes } from "@/server/revalidate";
import { requireUser } from "@/server/session";

/**
 * Shows the cover of one of the user's own games as their profile picture.
 *
 * @param formData - The submitted form data naming the collection entry.
 * @returns Whether the cover could be used.
 */
export async function chooseCoverPictureAction(
  formData: FormData,
): Promise<boolean> {
  const session = await requireUser();
  const itemId = itemIdSchema.parse(formData.get("itemId"));
  const isSaved = await chooseCoverPicture(session.user.id, itemId);
  if (isSaved) revalidateAllRoutes();
  return isSaved;
}

/**
 * Removes the profile picture, so the initials show again.
 *
 * @returns A promise that resolves once the picture is gone.
 */
export async function removeProfilePictureAction(): Promise<void> {
  const session = await requireUser();
  await removeProfilePicture(session.user.id);
  revalidateAllRoutes();
}
