/**
 * The maths of the profile picture adjuster: a round window (`VIEW` pixels wide) over a picture that can be moved and
 * zoomed. Kept apart from the dialog so it can be tested without a browser.
 */

/** Width of the round window, in screen pixels. */
export const VIEW = 280;
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;
/** The saved picture is at most this many pixels wide (a profile picture does not need more). */
export const MAX_OUTPUT = 512;

/** How the picture sits: its zoom (1 just fills the window) and how far its centre is from the window's centre. */
export interface Placement {
  zoom: number;
  x: number;
  y: number;
}

export const START: Placement = { zoom: MIN_ZOOM, x: 0, y: 0 };

/** Screen pixels per picture pixel when the picture just fills the window. */
export const baseScale = (width: number, height: number) => VIEW / Math.min(width, height);

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v)) + 0; // + 0: no -0

/** Keeps the zoom in range and the picture covering the whole window (no empty corners). */
export function clampPlacement(p: Placement, width: number, height: number): Placement {
  const zoom = clamp(p.zoom, MIN_ZOOM, MAX_ZOOM);
  const scale = baseScale(width, height) * zoom;
  const spreadX = Math.max(0, (width * scale - VIEW) / 2);
  const spreadY = Math.max(0, (height * scale - VIEW) / 2);
  return { zoom, x: clamp(p.x, -spreadX, spreadX), y: clamp(p.y, -spreadY, spreadY) };
}

/** A new zoom that keeps the same spot of the picture in the middle of the window. */
export function zoomTo(p: Placement, zoom: number, width: number, height: number): Placement {
  const next = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
  const ratio = next / p.zoom;
  return clampPlacement({ zoom: next, x: p.x * ratio, y: p.y * ratio }, width, height);
}

/** The square of the picture (in its own pixels) that is inside the window. */
export function sourceSquare(p: Placement, width: number, height: number) {
  const scale = baseScale(width, height) * p.zoom;
  const size = VIEW / scale;
  const centreX = width / 2 - p.x / scale;
  const centreY = height / 2 - p.y / scale;
  return { sx: centreX - size / 2, sy: centreY - size / 2, size };
}

/** The saved picture's width: what the window shows, but at most `MAX_OUTPUT`. */
export const outputSize = (square: { size: number }) =>
  Math.max(64, Math.min(MAX_OUTPUT, Math.round(square.size)));

/** Cuts the window's square out of the picture and returns it as a File with the original name and type. */
export function cropAvatar(
  image: HTMLImageElement,
  placement: Placement,
  name: string,
  type: string,
): Promise<File> {
  const square = sourceSquare(placement, image.naturalWidth, image.naturalHeight);
  const out = outputSize(square);
  const canvas = document.createElement("canvas");
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("Failed to process image"));
  ctx.drawImage(image, square.sx, square.sy, square.size, square.size, 0, 0, out, out);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(new File([blob], name, { type }))
          : reject(new Error("Failed to process image")),
      type,
      0.92,
    ),
  );
}
