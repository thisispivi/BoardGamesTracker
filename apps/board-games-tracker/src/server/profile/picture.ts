import "server-only";

import { createHash } from "node:crypto";

import { and, eq, isNotNull } from "drizzle-orm";

import { writeAuditEvent } from "@/server/audit";
import { db } from "@/server/db";
import {
  collectionItems,
  games,
  profilePictures,
  user,
} from "@/server/db/schema";
import { detectMimeType } from "@/server/images/bggImage";

/**
 * Stores an uploaded picture and shows it on the account.
 *
 * The type comes from the bytes themselves, never from what the upload claims,
 * so only a JPEG, PNG, or WebP image is ever served back.
 *
 * @param userId - Account the picture belongs to.
 * @param data - Uploaded bytes, already within the size limit.
 * @returns Whether the bytes were a supported image and were saved.
 */
export async function saveProfilePicture(
  userId: string,
  data: Buffer,
): Promise<boolean> {
  const mimeType = detectMimeType(data);
  if (!mimeType) return false;

  const picture = {
    checksum: createHash("sha256").update(data).digest("hex"),
    data,
    mimeType,
    size: data.byteLength,
    updatedAt: new Date(),
  };
  await db.transaction(async (transaction) => {
    await transaction
      .insert(profilePictures)
      .values({ ...picture, userId })
      .onConflictDoUpdate({ set: picture, target: profilePictures.userId });
    await transaction
      .update(user)
      .set({
        image: `/api/profile-picture/${picture.checksum}`,
        updatedAt: new Date(),
      })
      .where(eq(user.id, userId));
  });
  await writeAuditEvent({
    actorId: userId,
    action: "profile.picture_uploaded",
    targetId: userId,
    targetType: "user",
  });
  return true;
}

/**
 * Shows the cover of an owned game as the account's picture.
 *
 * An earlier upload is deleted, because nothing shows it any more.
 *
 * @param userId - Account the picture belongs to.
 * @param itemId - Collection entry whose stored cover is used.
 * @returns Whether the account owns that game and its cover is stored here.
 */
export async function chooseCoverPicture(
  userId: string,
  itemId: string,
): Promise<boolean> {
  const [cover] = await db
    .select({ checksum: games.imageChecksum })
    .from(collectionItems)
    .innerJoin(games, eq(collectionItems.gameId, games.id))
    .where(
      and(
        eq(collectionItems.id, itemId),
        eq(collectionItems.userId, userId),
        isNotNull(games.imageChecksum),
      ),
    )
    .limit(1);
  if (!cover?.checksum) return false;

  await replaceUpload(userId, `/api/game-images/${cover.checksum}`);
  await writeAuditEvent({
    actorId: userId,
    action: "profile.picture_cover_chosen",
    targetId: userId,
    targetType: "user",
  });
  return true;
}

/**
 * Goes back to the initials, deleting an uploaded picture for good.
 *
 * @param userId - Account whose picture is removed.
 */
export async function removeProfilePicture(userId: string): Promise<void> {
  await replaceUpload(userId, null);
  await writeAuditEvent({
    actorId: userId,
    action: "profile.picture_removed",
    targetId: userId,
    targetType: "user",
  });
}

/**
 * Deletes the uploaded picture and points the account at another one.
 *
 * @param userId - Account being changed.
 * @param image - Address of the new picture, or null for the initials.
 */
async function replaceUpload(
  userId: string,
  image: string | null,
): Promise<void> {
  await db.transaction(async (transaction) => {
    await transaction
      .delete(profilePictures)
      .where(eq(profilePictures.userId, userId));
    await transaction
      .update(user)
      .set({ image, updatedAt: new Date() })
      .where(eq(user.id, userId));
  });
}
