"use client";

import jsQR from "jsqr";
import { useCallback, useEffect, useState } from "react";

/** The six digit pickup code in what a QR code holds: the plain code, or JSON / text with the code inside. */
export const pickupCodeIn = (text: string): string => text.trim().match(/\d{6}/)?.[0] ?? "";

/**
 * Reads QR codes with the camera (Angular used `jsQR` with a hand made loop). `attachVideo` goes on a <video>, as its `ref`; once
 * `scanning` is on, `onCode` is called with the first six digit code found and the camera stops.
 */
export function useQrScanner(onCode: (code: string) => void) {
  // A callback ref: the effect below starts the camera once the <video> exists.
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");

  const stop = useCallback(() => setScanning(false), []);
  const toggle = useCallback(() => {
    setError("");
    setScanning((on) => !on);
  }, []);

  useEffect(() => {
    if (!scanning || !video) return;
    let frame = 0;
    let stream: MediaStream | undefined;
    let cancelled = false;
    const canvas = document.createElement("canvas");

    const look = () => {
      if (cancelled) return;
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context?.drawImage(video, 0, 0, canvas.width, canvas.height);
        const image = context?.getImageData(0, 0, canvas.width, canvas.height);
        const found = image ? jsQR(image.data, image.width, image.height) : null;
        const code = found ? pickupCodeIn(found.data) : "";
        if (code) {
          onCode(code);
          setScanning(false);
          return;
        }
      }
      frame = requestAnimationFrame(look);
    };

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "environment" } })
      .then((media) => {
        if (cancelled) return media.getTracks().forEach((t) => t.stop());
        stream = media;
        video.srcObject = media;
        void video.play();
        look();
      })
      .catch(() => {
        setError("Camera access denied");
        setScanning(false);
      });
    if (!navigator.mediaDevices)
      queueMicrotask(() => (setError("Camera is not available"), setScanning(false)));

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [scanning, video, onCode]);

  return { attachVideo: setVideo, scanning, error, toggle, stop };
}
