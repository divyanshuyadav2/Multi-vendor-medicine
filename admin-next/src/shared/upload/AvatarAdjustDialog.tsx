"use client";

import { Minus, Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Modal } from "@/shared/ui/Modal";
import {
  MAX_ZOOM,
  MIN_ZOOM,
  START,
  VIEW,
  baseScale,
  clampPlacement,
  cropAvatar,
  zoomTo,
  type Placement,
} from "./avatarCrop";

const STAGE = VIEW + 40; // the dark frame around the round window
const ZOOM_STEP = 0.25;

/**
 * Adjust a profile picture before it is uploaded: drag it to move, scroll, the buttons or the slider to zoom, and
 * "Reset" to start over. The round window is what will be kept. (Angular `app-image-cropper`, as a circle.)
 */
export function AvatarAdjustDialog({
  file,
  onCancel,
  onConfirm,
}: {
  /** The picked picture. The dialog is open while this is set. */
  file: File | null;
  onCancel: () => void;
  onConfirm: (adjusted: File) => void | Promise<void>;
}) {
  const src = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => (src ? URL.revokeObjectURL(src) : undefined), [src]);

  return (
    <Modal
      open={file !== null}
      onOpenChange={(open) => !open && onCancel()}
      title="Adjust Profile Image"
      size="md"
    >
      {file && src && (
        <Adjuster key={src} file={file} src={src} onCancel={onCancel} onConfirm={onConfirm} />
      )}
    </Modal>
  );
}

function Adjuster({
  file,
  src,
  onCancel,
  onConfirm,
}: {
  file: File;
  src: string;
  onCancel: () => void;
  onConfirm: (adjusted: File) => void | Promise<void>;
}) {
  const imageRef = useRef<HTMLImageElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [place, setPlace] = useState<Placement>(START);
  const [busy, setBusy] = useState(false);

  // Scrolling over the picture zooms it, and must not scroll the page too (so the listener cannot be passive).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !size) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setPlace((p) => zoomTo(p, p.zoom - Math.sign(e.deltaY) * ZOOM_STEP, size.w, size.h));
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [size]);

  const scale = size ? baseScale(size.w, size.h) * place.zoom : 1;
  const zoomBy = (delta: number) =>
    size && setPlace((p) => zoomTo(p, p.zoom + delta, size.w, size.h));

  async function confirm() {
    if (!imageRef.current || !size) return;
    setBusy(true);
    try {
      await onConfirm(await cropAvatar(imageRef.current, place, file.name, file.type));
    } catch (error) {
      notify.toast.error(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div
        ref={stageRef}
        role="group"
        aria-label="Drag the picture to move it, scroll to zoom"
        tabIndex={0}
        onKeyDown={(e) => {
          const step = 10;
          const moves: Record<string, [number, number]> = {
            ArrowLeft: [-step, 0],
            ArrowRight: [step, 0],
            ArrowUp: [0, -step],
            ArrowDown: [0, step],
          };
          const move = moves[e.key];
          if (move && size) {
            e.preventDefault();
            setPlace((p) =>
              clampPlacement({ ...p, x: p.x + move[0], y: p.y + move[1] }, size.w, size.h),
            );
          }
        }}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current || !size) return;
          const dx = e.clientX - drag.current.x;
          const dy = e.clientY - drag.current.y;
          drag.current = { x: e.clientX, y: e.clientY };
          setPlace((p) => clampPlacement({ ...p, x: p.x + dx, y: p.y + dy }, size.w, size.h));
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        style={{ width: STAGE, height: STAGE }}
        className="relative mx-auto max-w-full cursor-grab touch-none select-none overflow-hidden rounded-lg bg-surface-muted active:cursor-grabbing"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- local object URL, needs the real <img> for cropping */}
        <img
          ref={imageRef}
          src={src}
          alt="Picture to adjust"
          draggable={false}
          onLoad={(e) => {
            const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
            setSize({ w, h });
          }}
          style={
            size
              ? {
                  width: size.w * scale,
                  height: size.h * scale,
                  transform: `translate(-50%, -50%) translate(${place.x}px, ${place.y}px)`,
                }
              : { visibility: "hidden" }
          }
          className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
        />
        {/* the round window: everything outside it is dimmed */}
        <div
          aria-hidden
          style={{ width: VIEW, height: VIEW }}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary shadow-[0_0_0_999px_rgba(0,0,0,0.5)]"
        />
      </div>

      <p className="text-center text-sm text-muted">Drag to move • Scroll or use buttons to zoom</p>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          aria-label="Zoom out"
          onClick={() => zoomBy(-ZOOM_STEP)}
          disabled={!size || place.zoom <= MIN_ZOOM}
        >
          <Minus className="size-4" aria-hidden />
        </Button>
        <input
          type="range"
          aria-label="Zoom"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.05}
          value={place.zoom}
          disabled={!size}
          onChange={(e) =>
            size && setPlace((p) => zoomTo(p, Number(e.target.value), size.w, size.h))
          }
          className="min-w-0 flex-1 accent-primary"
        />
        <Button
          variant="outline"
          size="sm"
          aria-label="Zoom in"
          onClick={() => zoomBy(ZOOM_STEP)}
          disabled={!size || place.zoom >= MAX_ZOOM}
        >
          <Plus className="size-4" aria-hidden />
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setPlace(START)} disabled={!size}>
          Reset
        </Button>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button variant="primary" onClick={confirm} disabled={!size || busy}>
          {busy ? "Uploading…" : "Upload Image"}
        </Button>
      </div>
    </div>
  );
}
