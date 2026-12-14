"use client";

import { Camera, User } from "lucide-react";
import { useRef, useState } from "react";
import { notify } from "@/shared/notify/notifier";
import { Spinner } from "@/shared/ui/Loader";
import { cn } from "@/shared/utils/cn";
import { AvatarAdjustDialog } from "./AvatarAdjustDialog";
import { validateImageFiles } from "./validateImages";

/**
 * A round profile picture you click to change: a person icon while there is none. Choosing a file opens the adjuster
 * (move, zoom), and the adjusted picture is what `upload` receives. Replaces the dashed drop zone and the
 * "Add Profile Picture" button.
 */
export function AvatarPicker({
  value,
  upload,
  onRemove,
  disabled,
  invalid,
}: {
  /** The address of the current picture, or null. */
  value: string | null;
  /** Stores the adjusted picture. Throw to refuse it (the message is shown). */
  upload: (file: File) => Promise<void>;
  onRemove: () => void;
  disabled?: boolean;
  invalid?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  // the address that failed to load, so a new picture gets a fresh try
  const [broken, setBroken] = useState<string | null>(null);

  function onChosen(files: FileList | null) {
    const file = files?.[0];
    if (input.current) input.current.value = ""; // so choosing the same file again still counts
    if (!file) return;
    const { accepted, errors } = validateImageFiles([file], { existing: 0, maxFiles: 1 });
    errors.forEach((message) => notify.toast.error(message));
    if (accepted[0]) setPicked(accepted[0]);
  }

  async function onAdjusted(file: File) {
    setUploading(true);
    try {
      await upload(file);
      setPicked(null);
    } finally {
      setUploading(false);
    }
  }

  const showPicture = value && broken !== value;
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        disabled={disabled || uploading}
        onClick={() => input.current?.click()}
        aria-label={value ? "Change profile picture" : "Add profile picture"}
        title={value ? "Change profile picture" : "Add profile picture"}
        className={cn(
          "group relative size-28 rounded-full bg-surface-muted shadow-sm outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60",
          invalid && "ring-2 ring-danger",
        )}
      >
        {showPicture ? (
          // eslint-disable-next-line @next/next/no-img-element -- stored address, no fixed size
          <img
            src={value}
            alt="Profile"
            className="size-full rounded-full object-cover"
            onError={() => setBroken(value)}
          />
        ) : (
          <span className="flex size-full items-center justify-center rounded-full text-muted">
            <User className="size-14" aria-hidden />
          </span>
        )}
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          {uploading ? <Spinner className="text-white" /> : <Camera className="size-6" />}
        </span>
        <span
          aria-hidden
          className="absolute bottom-0 right-0 flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow"
        >
          <Camera className="size-4" />
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg"
        hidden
        aria-label="Choose a profile picture"
        onChange={(e) => onChosen(e.target.files)}
      />
      {value && !disabled && (
        <button
          type="button"
          onClick={onRemove}
          disabled={uploading}
          className="text-sm text-muted underline hover:text-danger"
        >
          Remove picture
        </button>
      )}
      <AvatarAdjustDialog
        file={picked}
        onCancel={() => !uploading && setPicked(null)}
        onConfirm={onAdjusted}
      />
    </div>
  );
}
