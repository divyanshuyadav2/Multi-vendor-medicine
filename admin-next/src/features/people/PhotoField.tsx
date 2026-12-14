"use client";

import { Controller, useFormContext, useWatch } from "react-hook-form";
import { AvatarPicker } from "@/shared/upload/AvatarPicker";
import { uploadImage, type StoredImage } from "@/shared/upload/uploadApi";

/**
 * The profile picture of a person: a round picture to click, with the adjuster before it is uploaded. The form must
 * have an `image` value (a `StoredImage` or null).
 */
export function PhotoField({ required = true }: { required?: boolean }) {
  const {
    control,
    formState: { errors },
  } = useFormContext<{ image: StoredImage | null }>();
  const hasPicture = useWatch({ control, name: "image" }) !== null;
  const error = errors.image?.message;
  return (
    <div className="flex flex-col items-center gap-1 py-2">
      <Controller
        control={control}
        name="image"
        render={({ field }) => (
          <AvatarPicker
            value={field.value?.url ?? null}
            invalid={Boolean(error)}
            upload={async (file) => field.onChange(await uploadImage(file))}
            onRemove={() => field.onChange(null)}
          />
        )}
      />
      {required && !error && !hasPicture && (
        <p className="text-xs text-muted">A profile picture is required.</p>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
