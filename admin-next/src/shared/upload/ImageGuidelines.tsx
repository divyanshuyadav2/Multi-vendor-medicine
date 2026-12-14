import { DEFAULT_MAX_SIZE_MB } from "./validateImages";

/**
 * The rules for a set of pictures, written above the uploader so nobody has to guess them (the old forms listed the
 * same four lines). `max` is the number of pictures the uploader accepts, so the text and the uploader agree.
 *
 *   <ImageGuidelines noun="Store" max={5} />
 */
export function ImageGuidelines({
  noun,
  max,
  maxMb = DEFAULT_MAX_SIZE_MB,
}: {
  /** What the pictures show: "Store", "Product". */
  noun: string;
  max: number;
  maxMb?: number;
}) {
  const lines = [
    "The first image will be the main image.",
    `Upload using *.png, *.jpg, *.jpeg files, max ${maxMb} MB per file.`,
    `Share up to ${max} ${noun} Images.`,
    "Reorder images using drag and drop.",
  ];
  return (
    <ul
      className="mb-3 list-disc space-y-1 pl-5 text-sm text-muted"
      aria-label={`${noun} image rules`}
    >
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}
