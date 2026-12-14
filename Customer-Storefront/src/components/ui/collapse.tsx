'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Smoothly hides or shows its content: height slides and opacity fades
 * (~250 ms; instant when the user prefers reduced motion). Hidden content stays
 * mounted, so form values are kept, and is made inert so it can't be focused.
 */
export function Collapse({ open, className, children }: { open: boolean; className?: string; children: ReactNode }) {
  // The slide starts a frame after `open` changes: the toggle usually re-renders a whole
  // form, and starting during that work would skip most of the animation.
  const [shown, setShown] = useState(open);
  // Clip only while closed or moving, so focus rings aren't cut off once it's open.
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    if (open === shown) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        setMoving(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        setShown(open);
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, shown]);

  return (
    <div
      data-collapse={shown ? 'open' : 'closed'}
      inert={!open}
      aria-hidden={!open || undefined}
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget && event.propertyName === 'grid-template-rows') setMoving(false);
      }}
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-[250ms] ease-in-out motion-reduce:transition-none',
        shown ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        className,
      )}
    >
      <div className={cn('min-h-0', shown && !moving ? 'overflow-visible' : 'overflow-hidden')}>{children}</div>
    </div>
  );
}
