"use client";

import { useState } from "react";
import { ImageCropDialog } from "@/shared/upload/ImageCropDialog";
import { ImageUploader } from "@/shared/upload/ImageUploader";
import { Button } from "@/shared/ui/Button";
import { Stepper } from "@/shared/ui/Stepper";

/** Stands in for the backend: "uploads" after a short delay and returns a local URL. */
const fakeUpload = async (file: File) => {
  await new Promise((r) => setTimeout(r, 400));
  return URL.createObjectURL(file);
};

export function UploadDemo() {
  const [images, setImages] = useState<string[]>([]);
  const [picked, setPicked] = useState<File | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const steps = ["Store details", "Staff", "Bank"];

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="font-medium text-heading">Image uploader (max 5, PNG or JPG, under 5 MB)</p>
        <ImageUploader value={images} onChange={setImages} upload={fakeUpload} />
      </div>

      <div className="space-y-2">
        <p className="font-medium text-heading">Image cropper (square)</p>
        <div className="flex items-center gap-4">
          <label className="cursor-pointer rounded-md border border-input px-3 py-2 hover:bg-surface-muted">
            Choose a picture
            <input
              type="file"
              accept="image/png,image/jpeg"
              aria-label="Picture to crop"
              className="sr-only"
              onChange={(e) => {
                setPicked(e.target.files?.[0] ?? null);
                e.target.value = "";
              }}
            />
          </label>
          {avatar && (
            // eslint-disable-next-line @next/next/no-img-element -- local preview
            <img src={avatar} alt="Cropped result" className="size-20 rounded-full object-cover" />
          )}
        </div>
        <ImageCropDialog
          file={picked}
          aspect={1}
          onCancel={() => setPicked(null)}
          onConfirm={(file) => {
            setAvatar(URL.createObjectURL(file));
            setPicked(null);
          }}
        />
      </div>

      <div className="space-y-3">
        <p className="font-medium text-heading">Stepper</p>
        <Stepper
          steps={steps}
          current={step}
          errorSteps={step === 2 ? [0] : []}
          onStepClick={setStep}
        />
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={step === 0}
            onClick={() => setStep(step - 1)}
          >
            Back
          </Button>
          <Button size="sm" disabled={step === steps.length - 1} onClick={() => setStep(step + 1)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
