import type { PixelCrop } from "react-image-crop";

/**
 * Cuts the chosen area out of an image and returns it as a File with the original name and type.
 * `crop` is in the displayed image's pixels, so it is scaled up to the image's real size.
 * (Angular converted the crop to base64 and then back to a File.)
 */
export function cropToFile(
  image: HTMLImageElement,
  crop: PixelCrop,
  name: string,
  type: string,
): Promise<File> {
  const scaleX = image.naturalWidth / image.width;
  const scaleY = image.naturalHeight / image.height;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(crop.width * scaleX);
  canvas.height = Math.round(crop.height * scaleY);
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("Failed to process image"));

  ctx.drawImage(
    image,
    crop.x * scaleX,
    crop.y * scaleY,
    canvas.width,
    canvas.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(new File([blob], name, { type }))
          : reject(new Error("Failed to process image")),
      type,
    ),
  );
}
