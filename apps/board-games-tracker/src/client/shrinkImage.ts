"use client";

/** Side of the square picture sent to the server, in pixels. */
const pictureSide = 512;

/** Compression quality of the picture sent to the server. */
const pictureQuality = 0.86;

/**
 * Crops a photo to its middle square and makes it small enough to upload.
 *
 * Drawing the photo again also leaves its location and camera details behind.
 *
 * @param file - Photo chosen on the device.
 * @returns A square JPEG.
 */
export async function shrinkImage(file: File): Promise<Blob> {
  const photo = await createImageBitmap(file);
  try {
    const side = Math.min(photo.width, photo.height);
    const canvas = document.createElement("canvas");
    canvas.width = pictureSide;
    canvas.height = pictureSide;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The browser cannot draw the picture.");
    context.fillStyle = "white";
    context.fillRect(0, 0, pictureSide, pictureSide);
    context.drawImage(
      photo,
      (photo.width - side) / 2,
      (photo.height - side) / 2,
      side,
      side,
      0,
      0,
      pictureSide,
      pictureSide,
    );
    return await new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) =>
          blob
            ? resolve(blob)
            : reject(new Error("The browser cannot save the picture.")),
        "image/jpeg",
        pictureQuality,
      );
    });
  } finally {
    photo.close();
  }
}
