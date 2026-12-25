"use client";

/** Side of the square picture sent to the server, in pixels. */
const pictureSide = 512;

/** Compression quality of the picture sent to the server. */
const pictureQuality = 0.86;

/** Square part of a photo, in the photo's own pixels. */
type PhotoSquare = {
  height: number;
  width: number;
  x: number;
  y: number;
};

/**
 * Cuts one square out of a photo and makes it small enough to upload.
 *
 * Drawing the photo again also leaves its location and camera details behind.
 *
 * @param file - Photo chosen on the device.
 * @param area - Part of the photo to keep.
 * @returns A square JPEG.
 */
export async function shrinkImage(
  file: File,
  area: PhotoSquare,
): Promise<Blob> {
  const photo = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = pictureSide;
    canvas.height = pictureSide;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The browser cannot draw the picture.");
    context.fillStyle = "white";
    context.fillRect(0, 0, pictureSide, pictureSide);
    context.drawImage(
      photo,
      area.x,
      area.y,
      area.width,
      area.height,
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
