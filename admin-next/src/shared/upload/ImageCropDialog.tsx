"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ReactCrop, { centerCrop, makeAspectCrop, type Crop, type PixelCrop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Modal } from "@/shared/ui/Modal";
import { cropToFile } from "./cropToFile";

/** Port of `app-image-cropper`: choose the visible area of a picked image, then confirm to get the cropped File. */
export function ImageCropDialog({
  file,
  aspect,
  onCancel,
  onConfirm,
}: {
  /** The picked image. The dialog is open while this is set. */
  file: File | null;
  /** Fixed shape, e.g. 1 for square. Free-form when omitted. */
  aspect?: number;
  onCancel: () => void;
  onConfirm: (cropped: File) => void;
}) {
  const [crop, setCrop] = useState<Crop>();
  const [done, setDone] = useState<PixelCrop>();
  const imageRef = useRef<HTMLImageElement>(null);

  // Derived from the file (no state to sync). The effect only frees the temporary URL.
  const src = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => (src ? URL.revokeObjectURL(src) : undefined), [src]);

  function onImageLoad(img: HTMLImageElement) {
    const { width, height } = img;
    setCrop(
      aspect
        ? centerCrop(makeAspectCrop({ unit: "%", width: 90 }, aspect, width, height), width, height)
        : { unit: "%", x: 5, y: 5, width: 90, height: 90 },
    );
  }

  async function confirm() {
    if (!file || !imageRef.current || !done?.width) return;
    try {
      onConfirm(await cropToFile(imageRef.current, done, file.name, file.type));
    } catch (error) {
      notify.toast.error(error);
    }
  }

  return (
    <Modal
      open={file !== null}
      onOpenChange={(open) => !open && onCancel()}
      title="Crop image"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={confirm} disabled={!done?.width}>
            Crop and use
          </Button>
        </>
      }
    >
      {src && (
        <div className="flex justify-center">
          <ReactCrop
            crop={crop}
            onChange={(c) => setCrop(c)}
            onComplete={(c) => setDone(c)}
            aspect={aspect}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- local object URL, needs the real <img> for cropping */}
            <img
              ref={imageRef}
              src={src}
              alt="Image to crop"
              className="max-h-[60vh]"
              onLoad={(e) => onImageLoad(e.currentTarget)}
            />
          </ReactCrop>
        </div>
      )}
    </Modal>
  );
}
