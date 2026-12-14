/** Angular `custom-image-uploader` rules and messages, as pure logic. */
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/jpg"] as const;
export const DEFAULT_MAX_FILES = 5;
export const DEFAULT_MAX_SIZE_MB = 5;

export const IMAGE_MESSAGES = {
  type: "Only *.png, *.jpg, *.jpeg files are allowed",
  size: (mb: number) => `Please Upload file less than ${mb}mb`,
  full: (max: number) => `Only ${max} images are allowed to upload`,
} as const;

export interface ImageValidation {
  accepted: File[];
  errors: string[];
}

/**
 * Splits a batch of chosen files into the ones to upload and the reasons for the rest.
 * Order matters (as in Angular): wrong type, then too big, then the limit trims what is left.
 */
export function validateImageFiles(
  files: readonly File[],
  options: { existing: number; maxFiles?: number; maxSizeMb?: number },
): ImageValidation {
  const { existing, maxFiles = DEFAULT_MAX_FILES, maxSizeMb = DEFAULT_MAX_SIZE_MB } = options;
  const errors: string[] = [];
  const valid: File[] = [];

  for (const file of files) {
    if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) errors.push(IMAGE_MESSAGES.type);
    else if (file.size / 1024 / 1024 > maxSizeMb) errors.push(IMAGE_MESSAGES.size(maxSizeMb));
    else valid.push(file);
  }

  const room = Math.max(0, maxFiles - existing);
  if (valid.length > room) errors.push(IMAGE_MESSAGES.full(maxFiles));
  return { accepted: valid.slice(0, room), errors: [...new Set(errors)] };
}
