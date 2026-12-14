'use client';

/* eslint-disable @next/next/no-img-element -- images keep their natural size like Angular's gallery */
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { ImageOff } from 'lucide-react';
import { DialogShell } from '@/components/ui/dialog-shell';
import { ImageZoomStage } from './image-zoom-stage';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { HOVER_QUERY, useMediaQuery } from '@/lib/use-media-query';

export interface GalleryImage {
  src: string;
  alt: string;
}

/** Angular: .stock-watermark (and --sm on thumbnails). */
function Watermark({ text, small }: { text: string; small?: boolean }) {
  return (
    <span className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center overflow-hidden bg-white/45">
      <span
        className={cn(
          '-rotate-[25deg] font-extrabold whitespace-nowrap text-[rgba(177,39,4,0.8)] uppercase',
          small
            ? 'rounded-[3px] border border-[rgba(177,39,4,0.75)] px-1 py-px text-[8px]'
            : 'rounded-[6px] border-[3px] border-[rgba(177,39,4,0.75)] px-[18px] py-1.5 text-[28px] tracking-[2px]',
        )}
      >
        {text}
      </span>
    </span>
  );
}

function HeartButton({ active, onClick }: { active: boolean; onClick: () => void }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={t('Add to Lists')}
      className="absolute top-2 right-2 z-[5] inline-flex cursor-pointer border-0 bg-transparent p-0 leading-none"
    >
      <svg aria-hidden width="44" height="44" viewBox="0 0 20 16" className={active ? 'fill-[#ff4343]' : 'fill-black opacity-20'}>
        <path
          d="M8.695 16.682C4.06 12.382 1 9.536 1 6.065 1 3.219 3.178 1 5.95 1c1.566 0 3.069.746 4.05 1.915C10.981 1.745 12.484 1 14.05 1 16.822 1 19 3.22 19 6.065c0 3.471-3.06 6.316-7.695 10.617L10 17.897l-1.305-1.215z"
          stroke="#FFF"
          fillRule="evenodd"
          opacity=".9"
        />
      </svg>
    </button>
  );
}

/**
 * Main image with hover zoom, thumbnails, the list heart and an image viewer
 * (Angular: custom gallery + lightbox). `overlay` covers every image, e.g. an
 * "Out of stock" watermark.
 */
/** How much further than "just fills the panel" the side panel zooms (Angular: ZOOM_FACTOR). */
const ZOOM_FACTOR = 2;

interface HoverZoom {
  lens: { x: number; y: number; w: number; h: number };
  image: { x: number; y: number; w: number; h: number };
}

/**
 * Angular's lens + side panel: the lens covers exactly the part of the photo shown,
 * enlarged, in a fixed panel on the right, so every edge and corner can be reached.
 * Measured against the rendered photo, not the letterboxed frame.
 */
function hoverZoom(event: MouseEvent<HTMLElement>, panel: HTMLElement | null): HoverZoom | null {
  const frame = event.currentTarget;
  const img = frame.querySelector('img');
  if (!img || !img.naturalWidth) return null;
  const frameRect = frame.getBoundingClientRect();
  const imgRect = img.getBoundingClientRect();
  const mx = event.clientX - imgRect.left;
  const my = event.clientY - imgRect.top;
  // Over the empty space around the photo: nothing to zoom.
  if (mx < 0 || my < 0 || mx > imgRect.width || my > imgRect.height) return null;
  const panelW = panel?.clientWidth || 750;
  const panelH = panel?.clientHeight || 750;
  const factor = Math.max(1, panelW / imgRect.width, panelH / imgRect.height) * ZOOM_FACTOR;
  const lensW = Math.min(panelW / factor, imgRect.width);
  const lensH = Math.min(panelH / factor, imgRect.height);
  const lx = Math.max(0, Math.min(mx - lensW / 2, imgRect.width - lensW));
  const ly = Math.max(0, Math.min(my - lensH / 2, imgRect.height - lensH));
  return {
    lens: { x: imgRect.left - frameRect.left + lx, y: imgRect.top - frameRect.top + ly, w: lensW, h: lensH },
    image: { x: -lx * factor, y: -ly * factor, w: imgRect.width * factor, h: imgRect.height * factor },
  };
}

type Slide = '' | 'lb-slide-out-left' | 'lb-slide-out-right' | 'lb-slide-in-right' | 'lb-slide-in-left';

export function ProductGallery({
  images,
  title,
  storeName,
  overlay,
  listed,
  onHeart,
}: {
  images: GalleryImage[];
  title: string;
  storeName?: string;
  overlay?: string;
  listed: boolean;
  onHeart: () => void;
}) {
  const t = useT();
  const [index, setIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [zoom, setZoom] = useState<HoverZoom | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState<Slide>('');
  const current = images[Math.min(index, images.length - 1)];
  const count = images.length;
  /** Viewer: slide the current image out, swap, slide the next one in (Angular: animateLightbox). */
  const go = (next: number, dir?: 'left' | 'right') => {
    const target = (next + count) % count;
    if (slide || target === index) return;
    const direction = dir ?? (target > index ? 'left' : 'right');
    setSlide(direction === 'left' ? 'lb-slide-out-left' : 'lb-slide-out-right');
    window.setTimeout(() => {
      setIndex(target);
      setSlide(direction === 'left' ? 'lb-slide-in-right' : 'lb-slide-in-left');
      window.setTimeout(() => setSlide(''), 350);
    }, 200);
  };

  const canHover = useMediaQuery(HOVER_QUERY);

  // Viewer keyboard: ← / → change photo (Esc closes via the dialog).
  useEffect(() => {
    if (!viewerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') go(index + 1, 'left');
      if (event.key === 'ArrowLeft') go(index - 1, 'right');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const thumbClass = (active: boolean) =>
    cn(
      'relative flex cursor-pointer items-center justify-center overflow-hidden rounded-[4px] border-2 bg-white transition-colors hover:border-[#2874f0]',
      active ? 'border-[#2874f0]' : 'border-[#e2e2e2]',
    );

  return (
    <div className="relative w-full">
      <HeartButton active={listed} onClick={onHeart} />
      {current ? (
        <button
          type="button"
          onClick={() => {
            setZoom(null);
            setViewerOpen(true);
          }}
          onMouseMove={(event) => {
            if (!canHover) return;
            setZoom(hoverZoom(event, panelRef.current));
          }}
          onMouseLeave={() => setZoom(null)}
          aria-label={t('Open image viewer')}
          className="relative flex h-[420px] w-full cursor-crosshair items-center justify-center overflow-hidden rounded-[4px] border border-[#e2e2e2] bg-white max-lg:aspect-square max-lg:h-auto max-lg:p-4"
        >
          <img
            src={current.src}
            alt={current.alt}
            fetchPriority="high"
            className="pointer-events-none max-h-full max-w-full object-contain select-none max-lg:size-full"
          />
          {overlay && <Watermark text={overlay} />}
          {/* Angular: .zoom-lens (hidden on phones, where the panel shows alone). */}
          {zoom && (
            <span
              aria-hidden
              className="pointer-events-none absolute z-10 rounded-[2px] border-2 border-black/50 bg-white/15 max-[600px]:hidden"
              style={{ left: zoom.lens.x, top: zoom.lens.y, width: zoom.lens.w, height: zoom.lens.h }}
            />
          )}
        </button>
      ) : (
        <div className="relative flex h-[420px] items-center justify-center rounded-[4px] border border-[#e2e2e2] bg-white max-lg:aspect-square max-lg:h-auto">
          <ImageOff className="size-16 text-neutral-300" aria-hidden />
          {overlay && <Watermark text={overlay} />}
        </div>
      )}

      {/*
        Rendered on <body>: inside the gallery column it was stuck under the product-info
        column (that column is a higher layer with a white background), which cut the panel off.
        Only with a mouse, so it's never server-rendered.
      */}
      {current &&
        canHover &&
        createPortal(
          <div
            ref={panelRef}
            aria-hidden
            className={cn(
              // Angular: .zoom-panel — floating on the right, framed so it stands apart from the page.
              'pointer-events-none fixed top-1/2 right-5 z-[2147483647] size-[750px] -translate-y-1/2 overflow-hidden rounded-xl border-4 border-white bg-white ring-1 ring-black/30 shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-[opacity,visibility] duration-150',
              'max-[1400px]:size-[480px] max-[1200px]:right-2.5 max-[1200px]:size-[380px] max-[900px]:right-2 max-[900px]:size-[280px]',
              'max-[600px]:top-auto max-[600px]:right-1/2 max-[600px]:bottom-4 max-[600px]:size-[90vw] max-[600px]:translate-x-1/2 max-[600px]:translate-y-0',
              zoom ? 'visible opacity-100' : 'invisible opacity-0',
            )}
          >
            <img
              src={current.src}
              alt=""
              className="absolute max-h-none max-w-none"
              style={zoom ? { left: zoom.image.x, top: zoom.image.y, width: zoom.image.w, height: zoom.image.h } : undefined}
            />
          </div>,
          document.body,
        )}

      {current && <p className="mt-1.5 text-center text-xs text-[#878787]">{canHover ? t('Hover to zoom · Click to expand') : t('Tap to expand')}</p>}

      {count > 0 && (
        <ul
          className="mt-2.5 grid grid-cols-4 gap-2 max-lg:flex max-lg:overflow-x-auto max-lg:pb-1 max-lg:[&>li]:w-16 max-lg:[&>li]:shrink-0"
          aria-label={t('Product images')}
        >
          {images.map((image, i) => (
            <li key={`${image.src}-${i}`}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                onMouseEnter={() => setIndex(i)}
                aria-label={`${t('Show image')} ${i + 1}`}
                aria-current={i === index}
                className={cn(thumbClass(i === index), 'aspect-square w-full')}
              >
                <img src={image.src} alt="" className="pointer-events-none max-h-full max-w-full object-contain" />
                {overlay && <Watermark text={overlay} small />}
              </button>
            </li>
          ))}
        </ul>
      )}

      {viewerOpen && current && (
        <DialogShell
          open
          onClose={() => setViewerOpen(false)}
          label={title}
          className="top-1/2 left-1/2 flex max-h-[90vh] w-[90vw] max-w-[900px] -translate-x-1/2 -translate-y-1/2 flex-col rounded-[10px] shadow-[0_24px_80px_rgba(0,0,0,0.4)] backdrop:bg-black/70"
        >
          <div className="flex shrink-0 items-start justify-between border-b border-[#e2e2e2] px-5 py-3.5">
            <div className="flex min-w-0 flex-col gap-0.5">
              <h2 className="truncate text-[12px] font-bold text-[#111] min-[601px]:text-[15px]">{title}</h2>
              {storeName && (
                <span className="text-[12px] text-[#555]">
                  {t('By')} <span className="text-[15px] text-[#2874f0]">{storeName}</span>
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setViewerOpen(false)}
              aria-label={t('Close')}
              className="ml-3 shrink-0 cursor-pointer px-1 text-[20px] leading-none text-[#555] hover:text-black"
            >
              &#x2715;
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center overflow-hidden">
            <button
              type="button"
              onClick={() => go(index - 1, 'right')}
              aria-label={t('Previous image')}
              className="z-[2] shrink-0 cursor-pointer self-center px-1 text-[32px] leading-none text-[#aaa] transition-colors hover:text-[#333] min-[601px]:px-2.5 min-[601px]:text-[48px]"
            >
              &#8249;
            </button>
            <ImageZoomStage
              src={current.src}
              alt={current.alt}
              imageClassName={slide}
              onSwipe={(direction) => (direction === 'next' ? go(index + 1, 'left') : go(index - 1, 'right'))}
            >
              {overlay && <Watermark text={overlay} />}
            </ImageZoomStage>
            <button
              type="button"
              onClick={() => go(index + 1, 'left')}
              aria-label={t('Next image')}
              className="z-[2] shrink-0 cursor-pointer self-center px-1 text-[32px] leading-none text-[#aaa] transition-colors hover:text-[#333] min-[601px]:px-2.5 min-[601px]:text-[48px]"
            >
              &#8250;
            </button>
            <ul className="flex w-[70px] shrink-0 flex-col gap-2 self-stretch overflow-y-auto border-l border-[#e2e2e2] bg-[#fafafa] px-1 py-2 min-[601px]:w-[100px] min-[601px]:px-2 min-[601px]:py-3">
              {images.map((image, i) => (
                <li key={`${image.src}-${i}`}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-label={`${t('Show image')} ${i + 1}`}
                    aria-current={i === index}
                    className={cn(thumbClass(i === index), 'size-[58px] shrink-0 min-[601px]:size-20')}
                  >
                    <img src={image.src} alt="" className="max-h-full max-w-full object-contain" />
                    {overlay && <Watermark text={overlay} small />}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </DialogShell>
      )}
    </div>
  );
}
