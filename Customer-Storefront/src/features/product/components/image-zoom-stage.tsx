'use client';

/* eslint-disable @next/next/no-img-element -- product photos keep their natural size, like the rest of the gallery */
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';

const MIN_SCALE = 1;
const MAX_SCALE = 4;
/** Click / double-tap zoom (Angular: scale(2.5)). */
const CLICK_SCALE = 2.5;
const SWIPE_DISTANCE = 50;

interface View {
  scale: number;
  x: number;
  y: number;
}

const RESET: View = { scale: 1, x: 0, y: 0 };
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * The image viewer's main photo, with zoom (Angular: click toggles 2.5× at the click point).
 * Added on top: wheel and pinch zoom toward the pointer (1×–4×), drag to pan when zoomed,
 * double-tap on touch, swipe to change image, and +/−/reset buttons. `onSwipe` changes image.
 * With a mouse, a zoomed photo follows the cursor (like Angular); on touch it is dragged.
 */
export function ImageZoomStage({
  src,
  alt,
  imageClassName,
  onSwipe,
  children,
}: {
  src: string;
  alt: string;
  imageClassName?: string;
  onSwipe: (direction: 'next' | 'previous') => void;
  /** Extra layers over the photo (e.g. the stock watermark). */
  children?: ReactNode;
}) {
  const t = useT();
  const frameRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [view, setView] = useState<View>(RESET);
  const [dragging, setDragging] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ startX: number; startY: number; view: View; moved: boolean; pinch?: number; lastTap?: number }>({
    startX: 0,
    startY: 0,
    view: RESET,
    moved: false,
  });

  // A new photo starts unzoomed.
  const [shownSrc, setShownSrc] = useState(src);
  if (shownSrc !== src) {
    setShownSrc(src);
    setView(RESET);
  }

  /** Keep the zoomed photo covering the frame (no panning into empty space). */
  const bounded = (next: View): View => {
    const frame = frameRef.current;
    const image = imageRef.current;
    if (!frame || !image || next.scale <= 1) return RESET;
    const maxX = Math.max(0, (image.offsetWidth * next.scale - frame.clientWidth) / 2);
    const maxY = Math.max(0, (image.offsetHeight * next.scale - frame.clientHeight) / 2);
    return { scale: next.scale, x: clamp(next.x, -maxX, maxX), y: clamp(next.y, -maxY, maxY) };
  };

  /** Zoom to `scale`, keeping the point under (clientX, clientY) in place. */
  const zoomAt = (scale: number, clientX?: number, clientY?: number, from: View = view) => {
    const frame = frameRef.current;
    const next = clamp(scale, MIN_SCALE, MAX_SCALE);
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    const cx = clientX === undefined ? 0 : clientX - (rect.left + rect.width / 2);
    const cy = clientY === undefined ? 0 : clientY - (rect.top + rect.height / 2);
    const ratio = next / from.scale;
    setView(bounded({ scale: next, x: cx - (cx - from.x) * ratio, y: cy - (cy - from.y) * ratio }));
  };

  // Wheel zoom needs a non-passive listener so the page doesn't scroll.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      setView((current) => {
        const next = clamp(current.scale * (event.deltaY < 0 ? 1.2 : 1 / 1.2), MIN_SCALE, MAX_SCALE);
        const rect = frame.getBoundingClientRect();
        const cx = event.clientX - (rect.left + rect.width / 2);
        const cy = event.clientY - (rect.top + rect.height / 2);
        const ratio = next / current.scale;
        return bounded({ scale: next, x: cx - (cx - current.x) * ratio, y: cy - (cy - current.y) * ratio });
      });
    };
    frame.addEventListener('wheel', onWheel, { passive: false });
    return () => frame.removeEventListener('wheel', onWheel);
  }, []);

  const distance = () => {
    const [a, b] = [...pointers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  /** Mouse over a zoomed photo: show the part under the cursor (Angular moved the zoom origin). */
  const followCursor = (event: ReactPointerEvent<HTMLDivElement>) => {
    const frame = frameRef.current;
    if (!frame || view.scale <= 1) return;
    const rect = frame.getBoundingClientRect();
    const cx = event.clientX - (rect.left + rect.width / 2);
    const cy = event.clientY - (rect.top + rect.height / 2);
    setView(bounded({ scale: view.scale, x: -cx * (view.scale - 1), y: -cy * (view.scale - 1) }));
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') {
      gesture.current = { ...gesture.current, startX: event.clientX, startY: event.clientY, moved: false };
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    gesture.current = {
      ...gesture.current,
      startX: event.clientX,
      startY: event.clientY,
      view,
      moved: false,
      pinch: pointers.current.size === 2 ? distance() : undefined,
    };
    if (view.scale > 1) setDragging(true);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') {
      followCursor(event);
      return;
    }
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const g = gesture.current;
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) g.moved = true;
    if (pointers.current.size === 2 && g.pinch) {
      // Pinch: scale by the change in finger distance, around the fingers' midpoint.
      const [a, b] = [...pointers.current.values()];
      zoomAt(g.view.scale * (distance() / g.pinch), (a.x + b.x) / 2, (a.y + b.y) / 2, g.view);
    } else if (view.scale > 1) {
      setView(bounded({ scale: g.view.scale, x: g.view.x + dx, y: g.view.y + dy }));
    }
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.delete(event.pointerId);
    setDragging(false);
    const g = gesture.current;
    if (pointers.current.size > 0 || g.pinch) {
      if (pointers.current.size === 0) g.pinch = undefined;
      return;
    }
    const dx = event.clientX - g.startX;
    // Swipe between photos when not zoomed.
    if (view.scale === 1 && event.pointerType !== 'mouse' && Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(event.clientY - g.startY)) {
      onSwipe(dx < 0 ? 'next' : 'previous');
      return;
    }
    if (event.pointerType === 'mouse') {
      // Angular: a click toggles 2.5× at the click point.
      if (view.scale > 1) setView(RESET);
      else zoomAt(CLICK_SCALE, event.clientX, event.clientY);
      return;
    }
    // Touch: double-tap toggles zoom.
    const now = Date.now();
    if (g.lastTap && now - g.lastTap < 300) {
      g.lastTap = undefined;
      if (view.scale > 1) setView(RESET);
      else zoomAt(CLICK_SCALE, event.clientX, event.clientY);
    } else if (!g.moved) {
      g.lastTap = now;
    }
  };

  const zoomed = view.scale > 1;
  const control =
    'grid size-8 cursor-pointer place-items-center rounded-full bg-white text-[#333] shadow-[0_1px_4px_rgba(0,0,0,0.25)] hover:bg-[#f5f5f5] disabled:cursor-default disabled:opacity-40';

  return (
    <div className="relative flex h-full min-w-0 flex-1 items-center justify-center overflow-hidden bg-white py-5">
      <div
        ref={frameRef}
        role="img"
        aria-label={alt}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={cn(
          'flex size-full touch-none items-center justify-center overflow-hidden select-none',
          zoomed ? (dragging ? 'cursor-grabbing' : 'cursor-zoom-out') : 'cursor-zoom-in',
        )}
      >
        <img
          ref={imageRef}
          src={src}
          alt=""
          draggable={false}
          className={cn(
            'pointer-events-none max-h-[calc(90vh-140px)] max-w-full object-contain',
            !dragging && 'transition-transform duration-150',
            imageClassName,
          )}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
        />
      </div>
      {children}
      {/* Zoom controls */}
      <div className="absolute bottom-3 left-1/2 z-[3] flex -translate-x-1/2 items-center gap-2 rounded-full bg-white/90 px-2 py-1 shadow-[0_1px_6px_rgba(0,0,0,0.15)]">
        <button type="button" onClick={() => zoomAt(view.scale / 1.5)} disabled={!zoomed} aria-label={t('Zoom out')} className={control}>
          <Minus className="size-4" aria-hidden />
        </button>
        <span className="min-w-10 text-center text-xs font-semibold text-[#333] tabular-nums" aria-live="polite">
          {Math.round(view.scale * 100)}%
        </span>
        <button type="button" onClick={() => zoomAt(view.scale * 1.5)} disabled={view.scale >= MAX_SCALE} aria-label={t('Zoom in')} className={control}>
          <Plus className="size-4" aria-hidden />
        </button>
        <button type="button" onClick={() => setView(RESET)} disabled={!zoomed} aria-label={t('Reset zoom')} className={control}>
          <RotateCcw className="size-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
